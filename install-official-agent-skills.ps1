param([switch]$UiUxOnly, [switch]$MigrationOnly)

$ErrorActionPreference = "Stop"
if ($UiUxOnly -and $MigrationOnly) {
    throw '-MigrationOnly cannot be combined with -UiUxOnly.'
}

# Project-local skills installer for Windows PowerShell.
# Run from anywhere inside the repository.

$repoRoot = (& git rev-parse --show-toplevel).Trim()
if (-not $repoRoot) {
    throw "Nije pronađen Git repository root."
}

Set-Location $repoRoot
$env:DISABLE_TELEMETRY = "1"

Write-Host "Repository root: $repoRoot"
Write-Host "Branch: $((& git branch --show-current).Trim())"

$status = & git status --porcelain
if ($status) {
    Write-Warning "Working tree nije čist. Pregledaj git status prije commita."
}

New-Item -ItemType Directory -Force -Path ".agents\skills" | Out-Null

# This release writes the repository's version 1 skills lockfile.
$skillsCli = "skills@1.7.0"

function Install-ProjectSkill {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Source,

        [string[]]$SkillNames
    )

    Write-Host ""
    Write-Host "Installing project skill source: $Source"

    $arguments = @(
        "--yes",
        "--ignore-scripts",
        $skillsCli,
        "add",
        $Source
    )

    foreach ($skillName in $SkillNames) {
        $arguments += @("--skill", $skillName)
    }

    $arguments += @(
        "--agent", "codex",
        "--copy",
        "--yes"
    )

    & npx @arguments

    if ($LASTEXITCODE -ne 0) {
        throw "Instalacija nije uspjela za: $Source"
    }
}

function Install-UiUxProMax {
    $link = ".claude/skills/ui-ux-pro-max"
    $target = "../../.agents/skills/ui-ux-pro-max"
    $existingLink = Get-Item -LiteralPath $link -Force -ErrorAction SilentlyContinue
    if ($existingLink -and ($existingLink.LinkType -ne "SymbolicLink" -or
            ($existingLink.Target -replace '\\', '/') -ne $target)) {
        throw "Expected $link to be a relative symbolic link to $target. Inspect it before running the installer again."
    }

    $revision = "968fb3156775cd86f2b2be8652fa25971b9ecacd"
    Write-Host "Installing community-maintained UI UX Pro Max."
    # The skills CLI hashes checkout bytes, so fetch this skill with upstream line endings.
    $previousGitParameters = $env:GIT_CONFIG_PARAMETERS
    try {
        $env:GIT_CONFIG_PARAMETERS = "$previousGitParameters 'core.autocrlf'='false'".Trim()
        Install-ProjectSkill `
            -Source "https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/$revision/.claude/skills/ui-ux-pro-max" `
            -SkillNames @("ui-ux-pro-max")
    }
    finally {
        $env:GIT_CONFIG_PARAMETERS = $previousGitParameters
    }

    if (-not $existingLink) {
        New-Item -ItemType Directory -Force -Path ".claude/skills" | Out-Null
        & python -c "import os, sys; os.symlink(os.path.normpath(sys.argv[1]), sys.argv[2], target_is_directory=True)" $target $link
        if ($LASTEXITCODE -ne 0) {
            throw "Could not create $link. Windows requires Developer Mode or permission to create symbolic links."
        }
    }
    if (-not (Test-Path -LiteralPath "$link/SKILL.md" -PathType Leaf)) {
        throw "Claude Code skill link does not resolve: $link"
    }
}

function Get-MigrationSkillHash([string]$Directory) {
    # Match the directory hash used by skills@1.7.0, including relative filenames.
    $script = @'
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = process.argv[1], files = [];
function collect(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['.git', 'node_modules'].includes(entry.name)) collect(full);
    } else if (entry.isFile()) files.push({ relative: path.relative(root, full).split(path.sep).join('/'), full });
  }
}
collect(root);
files.sort((a, b) => a.relative.localeCompare(b.relative));
const hash = crypto.createHash('sha256');
for (const file of files) { hash.update(file.relative); hash.update(fs.readFileSync(file.full)); }
console.log(hash.digest('hex'));
'@
    $hash = & node -e $script $Directory
    if ($LASTEXITCODE -ne 0) { throw "Cannot hash migration skill: $Directory" }
    return $hash.Trim()
}

function Install-MigrationSkills {
    $revision = '11b7f5ffa8d773555ec100c3a615a33aed62af3c'
    $names = @('migrate-dotnet8-to-dotnet9', 'migrate-dotnet9-to-dotnet10')
    $lock = Get-Content -LiteralPath 'skills-lock.json' -Raw | ConvertFrom-Json
    foreach ($name in $names) {
        $entry = $lock.skills.PSObject.Properties[$name].Value
        if (-not $entry -or $entry.source -ne 'dotnet/skills' -or $entry.sourceType -ne 'github' -or
            $entry.ref -ne $revision -or $entry.skillPath -ne "plugins/dotnet-upgrade/skills/$name/SKILL.md" -or
            $entry.computedHash -notmatch '^[0-9a-f]{64}$') {
            throw "Missing or mismatched pinned migration skill entry: $name"
        }
        $link = ".claude/skills/$name"
        $target = "../../.agents/skills/$name"
        $existing = Get-Item -LiteralPath $link -Force -ErrorAction SilentlyContinue
        if ($existing -and ($existing.LinkType -ne 'SymbolicLink' -or ($existing.Target -replace '\\', '/') -ne $target)) {
            throw "Expected $link to be a relative symbolic link to $target."
        }
        if (Test-Path -LiteralPath ".agents/skills/$name") {
            if ((Get-MigrationSkillHash ".agents/skills/$name") -ne $entry.computedHash) {
                throw "Migration skill directory hash mismatch: $name"
            }
        }
    }
    $previousGitParameters = $env:GIT_CONFIG_PARAMETERS
    try {
        $env:GIT_CONFIG_PARAMETERS = "$previousGitParameters 'core.autocrlf'='false'".Trim()
        foreach ($name in $names) {
            Install-ProjectSkill -Source "https://github.com/dotnet/skills/tree/$revision/plugins/dotnet-upgrade/skills/$name" -SkillNames @($name)
            $expected = $lock.skills.PSObject.Properties[$name].Value
            $installedLock = Get-Content -LiteralPath 'skills-lock.json' -Raw | ConvertFrom-Json
            $actual = $installedLock.skills.PSObject.Properties[$name].Value
            if (($actual | ConvertTo-Json -Compress) -ne ($expected | ConvertTo-Json -Compress) -or
                (Get-MigrationSkillHash ".agents/skills/$name") -ne $expected.computedHash) {
                throw "Pinned migration skill revision or hash mismatch: $name"
            }
            if (-not (Test-Path -LiteralPath ".agents/skills/$name/references" -PathType Container)) {
                throw "Migration references missing: $name"
            }
            $skillText = Get-Content -LiteralPath ".agents/skills/$name/SKILL.md" -Raw
            foreach ($reference in [regex]::Matches($skillText, 'references/[a-z0-9-]+\.md')) {
                if (-not (Test-Path -LiteralPath ".agents/skills/$name/$($reference.Value)" -PathType Leaf)) {
                    throw "Migration reference missing: $name/$($reference.Value)"
                }
            }
            $link = ".claude/skills/$name"
            $target = "../../.agents/skills/$name"
            if (-not (Get-Item -LiteralPath $link -Force -ErrorAction SilentlyContinue)) {
                New-Item -ItemType Directory -Force -Path '.claude/skills' | Out-Null
                & python -c "import os,sys; os.symlink(os.path.normpath(sys.argv[1]),sys.argv[2],target_is_directory=True)" $target $link
                if ($LASTEXITCODE -ne 0) { throw "Cannot create migration skill link: $link" }
            }
            if (-not (Test-Path -LiteralPath "$link/SKILL.md" -PathType Leaf)) { throw "Migration skill link does not resolve: $link" }
        }
        $after = Get-Content -LiteralPath 'skills-lock.json' -Raw | ConvertFrom-Json
        foreach ($property in $lock.skills.PSObject.Properties) {
            if ($property.Name -notin $names -and
                ($property.Value | ConvertTo-Json -Compress) -ne ($after.skills.PSObject.Properties[$property.Name].Value | ConvertTo-Json -Compress)) {
                throw "Unrelated skill lock entry changed: $($property.Name)"
            }
        }
    }
    finally { $env:GIT_CONFIG_PARAMETERS = $previousGitParameters }
}

if ($UiUxOnly) {
    Install-UiUxProMax
    return
}

if ($MigrationOnly) {
    Install-MigrationSkills
    return
}

$dotnetSkillSources = @(
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet/skills/setup-local-sdk",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-aspnetcore/skills/configuring-opentelemetry-dotnet",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-aspnetcore/skills/convert-blazor-server-to-webapp",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-aspnetcore/skills/dotnet-webapi",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-aspnetcore/skills/minimal-api-file-upload",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-data/skills/optimizing-ef-core-queries",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-nuget/skills/convert-to-cpm",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/assertion-quality",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/code-testing-agent",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/code-testing-extensions",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/coverage-analysis",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/crap-score",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/detect-static-dependencies",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/filter-syntax",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/find-untested-sources",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/generate-testability-wrappers",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/grade-tests",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/migrate-static-to-wrapper",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/mtp-hot-reload",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/platform-detection",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/run-tests",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/test-analysis-extensions",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/test-anti-patterns",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/test-gap-analysis",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/test-smell-detection",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/test-tagging",
    "https://github.com/dotnet/skills/tree/main/plugins/dotnet-test/skills/writing-mstest-tests"
)

foreach ($source in $dotnetSkillSources) {
    Install-ProjectSkill -Source $source
}

Install-MigrationSkills

Install-ProjectSkill `
    -Source "https://github.com/shadcn/ui" `
    -SkillNames @("shadcn")

Install-ProjectSkill `
    -Source "https://github.com/vercel-labs/agent-skills" `
    -SkillNames @(
        "vercel-react-best-practices",
        "vercel-composition-patterns",
        "web-design-guidelines"
    )

Install-ProjectSkill `
    -Source "https://github.com/anthropics/skills" `
    -SkillNames @("frontend-design")

Install-UiUxProMax

Write-Host ""
Write-Host "Installed project skills:"
& npx --yes --ignore-scripts $skillsCli list --agent codex

Write-Host ""
Write-Host "Detected SKILL.md files:"
Get-ChildItem -Path ".agents\skills" -Filter "SKILL.md" -Recurse -File |
    Sort-Object FullName |
    ForEach-Object {
        Resolve-Path -Relative $_.FullName
    }

Write-Host ""
Write-Host "Git ignore check for shadcn skill:"
& git check-ignore -v ".agents/skills/shadcn/SKILL.md"
if ($LASTEXITCODE -ne 0) {
    Write-Host "Nije ignorisan ili fajl još nije pronađen kroz git check-ignore."
}

Write-Host ""
Write-Host "Current frontend-local skill files:"
if (Test-Path "frontend\.agents") {
    Get-ChildItem -Path "frontend\.agents" -Recurse -File |
        Sort-Object FullName |
        ForEach-Object {
            Resolve-Path -Relative $_.FullName
        }
}
else {
    Write-Host "frontend\.agents ne postoji."
}

Write-Host ""
Write-Host "Instalacija završena."
Write-Host "Nemoj još brisati frontend\.agents."
Write-Host "Prvo uporedi stari shadcn skill sa .agents\skills\shadcn."
