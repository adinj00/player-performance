"""Focused upgrade tooling regressions, using only Python, Git, Node and Windows PowerShell."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import postgres_self_check

MIGRATIONS = ("migrate-dotnet8-to-dotnet9", "migrate-dotnet9-to-dotnet10")


def checked(*args, cwd=None):
    result = subprocess.run(args, cwd=cwd, capture_output=True, text=True, encoding="utf-8")
    if result.returncode:
        raise AssertionError(result.stderr or result.stdout)
    return result.stdout


def skill_checkout(destination):
    """Materialize a fresh Git index without making a commit or changing the source index."""
    destination = Path(destination).resolve()
    seed = destination.with_name(destination.name + "-seed")
    destination.mkdir()
    seed.mkdir()
    for name in (".gitattributes", "install-official-agent-skills.ps1", "skills-lock.json"):
        shutil.copyfile(ROOT / name, seed / name)
    for name in (*MIGRATIONS, "setup-local-sdk"):
        shutil.copytree(ROOT / ".agents/skills" / name, seed / ".agents/skills" / name)
    links = seed / ".claude/skills"
    links.mkdir(parents=True)
    for name in MIGRATIONS:
        os.symlink("../../.agents/skills/" + name, links / name, target_is_directory=True)
    checked("git", "init", "--quiet", str(destination))
    checked("git", "-C", str(destination), "config", "core.autocrlf", "true")
    checked("git", "-C", str(destination), "config", "core.symlinks", "true")
    checked("git", "--git-dir=" + str(destination / ".git"), "--work-tree=" + str(seed),
            "add", "--force", "--all")
    tree = checked("git", "-C", str(destination), "write-tree").strip()
    checked("git", "-C", str(destination), "checkout-index", "--all", "--force")
    return tree


@unittest.skipUnless(os.name == "nt", "Windows installer regression")
class MigrationSkillCheckoutTests(unittest.TestCase):
    def test_existing_skill_copies_survive_windows_checkout_and_pass_exact_hash_gate(self):
        with tempfile.TemporaryDirectory(prefix="pp-upgrade-checkout-") as temporary:
            self.assertEqual(Path(tempfile.gettempdir()).resolve(), Path(temporary).resolve().parent)
            checkout = Path(temporary) / "checkout"
            skill_checkout(checkout)
            for name in MIGRATIONS:
                expected = ROOT / ".agents/skills" / name
                actual = checkout / ".agents/skills" / name
                for source in expected.rglob("*"):
                    if source.is_file():
                        self.assertEqual(source.read_bytes(), (actual / source.relative_to(expected)).read_bytes(),
                                         f"Git changed upstream bytes: {name}/{source.name}")
                link = checkout / ".claude/skills" / name
                self.assertTrue(link.is_symlink())
                self.assertEqual((actual / "SKILL.md").read_bytes(), (link / "SKILL.md").read_bytes())
            wrapper = r'''
$tokens = $null; $errors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile((Join-Path (Get-Location) 'install-official-agent-skills.ps1'), [ref]$tokens, [ref]$errors)
if ($errors.Count) { throw 'Installer parse error' }
foreach ($function in $ast.FindAll({ param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] }, $false)) {
    . ([scriptblock]::Create($function.Extent.Text))
}
function Install-ProjectSkill { throw 'Upstream fetch reached' }
try { Install-MigrationSkills; throw 'Expected fetch boundary' }
catch { if ($_.Exception.Message -ne 'Upstream fetch reached') { throw } }
Write-Output 'Exact hash gate passed'
exit 0
'''
            self.assertIn("Exact hash gate passed", checked("powershell.exe", "-NoProfile", "-Command", wrapper, cwd=checkout))


@unittest.skipUnless(os.name == "nt", "Windows SDK installer regression")
class SdkReuseTests(unittest.TestCase):
    def test_sdk_listing_cardinality_and_command_failure(self):
        script = r'''
$tokens = $null; $errors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile($env:PP_SDK_SCRIPT, [ref]$tokens, [ref]$errors)
$branch = $ast.EndBlock.Statements | Where-Object { $_ -is [System.Management.Automation.Language.IfStatementAst] } | Select-Object -First 1
$version = $env:PP_SDK_VERSION; $installDirectory = 'fixture'; $dotnet = 'Fake-Dotnet'
function Test-Path { return $true }
function Fake-Dotnet {
    $global:LASTEXITCODE = [int]$env:PP_SDK_EXIT
    $env:PP_SDK_LINES | ConvertFrom-Json | ForEach-Object { Write-Output $_ }
}
try {
    $messages = @(& ([scriptblock]::Create($branch.Extent.Text)) 6>&1)
    $status = if (@($messages | Where-Object { $_ -like '*already installed*' }).Count) { 'reuse' } else { 'install' }
    @{ status=$status } | ConvertTo-Json -Compress
} catch { @{ status='error'; message=$_.Exception.Message } | ConvertTo-Json -Compress }
'''
        version = json.loads((ROOT / "global.json").read_text())["sdk"]["version"]
        matching = version + " [fixture]"
        older = "10.0.303 [fixture]"
        cases = [([older], 0, "install"), ([matching], 0, "reuse"),
                 ([older, matching], 0, "reuse"), ([older, "9.0.321 [fixture]"], 0, "install"),
                 ([], 0, "install"), ([matching], 1, "error")]
        for lines, exit_code, expected in cases:
            with self.subTest(lines=lines, exit_code=exit_code):
                env = dict(os.environ, PP_SDK_SCRIPT=str(ROOT / "scripts/install-dotnet.ps1"),
                           PP_SDK_VERSION=version, PP_SDK_LINES=json.dumps(lines), PP_SDK_EXIT=str(exit_code))
                result = subprocess.run(["powershell.exe", "-NoProfile", "-Command", script],
                                        env=env, capture_output=True, text=True, check=True)
                self.assertEqual(expected, json.loads(result.stdout)["status"])


class GuardedJsonTests(unittest.TestCase):
    def test_raw_helper_tuple_is_compared_without_normalization(self):
        check = getattr(postgres_self_check, "guarded_json_output", None)
        self.assertTrue(callable(check), "The self check must exercise the guarded JSON writer")
        expected = ["2026-07-01T00:00:00", "07:08:09", "2026-08-15T17:30:00Z", None]

        class Fixture:
            def __init__(self, row): self.row = row
            def check(self, sql): return json.dumps(self.row) + "\n"

        self.assertEqual([expected], check(Fixture(expected)))
        for index, replacement in [(0, "2026-07-01"), (1, "07:08"), (2, "2026-08-15T17:30:00+00:00"), (3, 0)]:
            changed = expected.copy()
            changed[index] = replacement
            with self.subTest(index=index), self.assertRaises(AssertionError):
                check(Fixture(changed))


if __name__ == "__main__":
    unittest.main()
