"""Implementation checks for the application foundation using disposable PostgreSQL."""
import json
import http.cookiejar
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

from postgres import ROOT, OwnedRun, WorkflowParser, create, private_write, run
from postgres_legacy import history, legacy, rows

BACKEND = ROOT / "backend"
API = BACKEND / "src/Api/bin/Debug/net10.0/PlayerPerformance.Api.dll"
EF = ["dotnet", "tool", "run", "dotnet-ef", "--", "database", "update", "--no-build", "--project", "src/Infrastructure/PlayerPerformance.Infrastructure.csproj", "--startup-project", "src/Api/PlayerPerformance.Api.csproj"]
TEST = ["dotnet", "test", "tests/IntegrationTests/PlayerPerformance.IntegrationTests.csproj", "--no-build", "--filter", "Category=PostgreSql"]


def guarded_json_output(owned):
    sql = "SELECT DATE '2026-07-01', TIME '07:08:09', TIMESTAMPTZ '2026-08-15 17:30:00+00', NULL::integer;"
    observed = [json.loads(line) for line in owned.check(sql).splitlines()]
    expected = [["2026-07-01T00:00:00", "07:08:09", "2026-08-15T17:30:00Z", None]]
    assert observed == expected, "Guarded helper JSON differs from the .NET 8 date, time, UTC and null tuple."
    return observed


def status(route):
    try:
        with urllib.request.urlopen("http://localhost:5051" + route, timeout=3) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code
    except OSError:
        return None


def wait_ready(expected, process=None):
    deadline = time.monotonic() + 60
    while time.monotonic() < deadline:
        if status("/health/ready") == expected:
            return
        if process and process.poll() is not None:
            raise RuntimeError("Native API stopped before readiness. Inspect its private log.")
        time.sleep(0.5)
    raise RuntimeError(f"Readiness did not reach {expected}.")


def browser_pause(directory, process):
    if sys.stdin.isatty():
        try:
            input("Press Enter after the separate browser observation to finish cleanup.\n")
        except EOFError:
            pass
        else:
            if process.poll() is not None:
                raise RuntimeError("Native API stopped during browser observation.")
            return
    marker = directory / "browser-complete"
    print(f"After the separate browser observation, create this file to finish: {marker}", flush=True)
    while process.poll() is None:
        if marker.is_file():
            return
        time.sleep(1)
    raise RuntimeError("Native API stopped during browser observation.")


def command(args, env, cwd=BACKEND):
    result = subprocess.run(args, env=env, cwd=cwd, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=90)
    return result.returncode, result.stdout + result.stderr


def snapshot(owned):
    catalog = rows(owned, "SELECT c.relname,c.relkind::text,coalesce((SELECT count(*) FROM pg_attribute a WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),0) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' ORDER BY c.relname;")
    tables = [row[0] for row in catalog if row[1] in ("r", "p")]
    if tables:
        sql = "".join('SELECT count(*) FROM public."' + name.replace('"', '""') + '";' for name in tables)
        catalog += [["rows", name, count[0]] for name, count in zip(tables, rows(owned, sql), strict=True)]
    return catalog


def negative_targets(owned, other, evidence):
    baseline = [snapshot(owned), snapshot(other)]
    catalog_sql = "SELECT datname, oid FROM pg_database ORDER BY datname;"
    databases = [owned.admin(catalog_sql), other.admin(catalog_sql)]
    env = owned.child_environment()
    original = env["ConnectionStrings__DefaultConnection"]
    target = json.loads(Path(owned.data["target"]).read_text())
    wrong_identity = dict(target, SystemIdentifier=other.target()["SystemIdentifier"])
    wrong_file = owned.path.parent / "wrong-target.json"
    private_write(wrong_file, json.dumps(wrong_identity))
    wrong_oid = owned.path.parent / "wrong-oid.json"
    private_write(wrong_oid, json.dumps(dict(target, DatabaseOid=target["DatabaseOid"] + 1)))
    cases = {
        "missing metadata": {"PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE": ""},
        "wrong host": {"ConnectionStrings__DefaultConnection": original.replace("Host=127.0.0.1", "Host=localhost")},
        "wrong port": {"ConnectionStrings__DefaultConnection": original.replace(f"Port={target['Port']};", f"Port={other.target()['Port']};")},
        "wrong database": {"ConnectionStrings__DefaultConnection": original.replace("Database=player_performance", "Database=postgres")},
        "wrong user": {"ConnectionStrings__DefaultConnection": original.replace("Username=app_user", "Username=pp_admin")},
        "duplicate alias": {"ConnectionStrings__DefaultConnection": original + ";Server=127.0.0.1"},
        "multiple hosts": {"ConnectionStrings__DefaultConnection": original.replace("Host=127.0.0.1", "Host=127.0.0.1,localhost")},
        "wrong cluster identity": {"PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE": str(wrong_file)},
        "wrong database OID": {"PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE": str(wrong_oid)},
        "client fallback": {"PGHOST": "127.0.0.1"},
    }
    evidence["target_rejections"] = {}
    for name, updates in cases.items():
        changed = dict(env, **updates)
        test_env = dict(changed, PLAYER_PERFORMANCE_POSTGRES_TEST="1",
                        DOTNET_ENVIRONMENT="Testing", ASPNETCORE_ENVIRONMENT="Testing")
        results = {}
        for consumer, args, current, cwd in (
            ("ef", EF, changed, BACKEND),
            ("api", ["dotnet", str(API)], changed, BACKEND / "src/Api"),
            ("test", TEST, test_env, BACKEND),
        ):
            code, output = command(args, current, cwd)
            assert code != 0, f"{consumer} accepted {name}"
            assert "PostgreSQL" in output, f"{consumer} failed outside the target guard for {name}"
            results[consumer] = code
        evidence["target_rejections"][name] = results
        print(f"Rejected by EF, API, test: {name}", flush=True)
    other_port = other.target()["Port"]
    override = f"Host=127.0.0.1;Port={other_port};Database=player_performance;Username=app_user"
    code, _ = command(EF + ["--connection", override], env)
    assert code != 0, "Raw EF connection override accepted"
    evidence["raw_ef_override_rejected"] = True
    assert [snapshot(owned), snapshot(other)] == baseline
    assert [owned.admin(catalog_sql), other.admin(catalog_sql)] == databases
    evidence["negative_trials_schemas_unchanged"] = True
    for name, value in (("ConnectionStrings__DefaultConnection", "unrelated"), ("ASPNETCORE_ConnectionStrings__DefaultConnection", "unrelated"),
                        ("PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE", str(wrong_file))):
        old = os.environ.get(name)
        os.environ[name] = value
        try:
            try:
                owned.child_environment()
            except RuntimeError:
                pass
            else:
                raise AssertionError("Inherited override accepted")
        finally:
            if old is None:
                del os.environ[name]
            else:
                os.environ[name] = old
    evidence["inherited_settings_rejected"] = True


def reject_bootstrap_providers(owned, command_line, env):
    marker = secrets.token_hex(16)
    config = json.dumps({"Bootstrap": {"FirstAdmin": {"Enabled": False, "TemporaryPassword": marker}}})
    content = owned.path.parent / "rejected-bootstrap-json"
    private_write(content / "appsettings.Development.json", config)
    secrets_id = "PlayerPerformance.Api.Local"
    profile_secrets = Path(env["APPDATA"]) / "Microsoft/UserSecrets" / secrets_id / "secrets.json"
    assert not profile_secrets.exists()

    commands = [
        (command_line + ["--local-bootstrap-stdin"], env, False),
        (command_line + [f"--Bootstrap:FirstAdmin:TemporaryPassword={marker}"], env, True),
        (command_line, dict(env, Bootstrap__FirstAdmin__TemporaryPassword=marker), True),
        (command_line + ["--contentRoot", str(content)], env, True),
    ]
    for args, settings, reserved in commands:
        code, output = command(args, settings, BACKEND / "src/Api")
        assert code != 0 and marker not in output
        if reserved:
            assert "reserved for the local bootstrap pipe" in output
    try:
        private_write(profile_secrets, config)
        code, output = command(command_line, env, BACKEND / "src/Api")
        assert code != 0 and marker not in output and "reserved for the local bootstrap pipe" in output
    finally:
        profile_secrets.unlink(missing_ok=True)
        (content / "appsettings.Development.json").unlink(missing_ok=True)
    assert rows(owned, "SELECT count(*) FROM staff_users; SELECT count(*) FROM staff_access_profiles;") == [[0], [0]]


def exercise_staff_session(payload):
    client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def request(path, body=None, headers=None):
        request = urllib.request.Request("http://localhost:5051" + path, data=body, headers=headers or {})
        try:
            response = client.open(request, timeout=8)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            return response.status, json.load(response)

    auth = json.dumps({"email": payload["Email"], "password": payload["TemporaryPassword"]}).encode()
    headers = {"Content-Type": "application/json", "Accept": "application/json, application/problem+json"}
    assert request("/api/auth/login", auth, headers)[0] == 400
    code, csrf = request("/api/auth/csrf")
    assert code == 200
    headers[csrf["csrfTokenHeaderName"]] = csrf["requestToken"]
    code, malformed = request("/api/auth/login", b"{", headers)
    assert code == 400 and malformed["status"] == 400
    code, login = request("/api/auth/login", auth, headers)
    assert code == 200 and login["isAuthenticated"] and login["user"]["mustChangePassword"]
    code, problem = request("/api/settings/venues")
    assert code == 403 and problem["code"] == "password_change_required"


def exercise_credential_recovery(owned, evidence):
    initial = owned.target()
    old_history = history(owned)
    objects = owned.verify()
    administrator = owned.admin_path.read_text()
    password = owned.scratch_password_path.read_text()

    def refuses(operation):
        try:
            operation()
        except RuntimeError:
            return
        raise AssertionError("An invalid PostgreSQL operation succeeded")

    # A missing private input and a bad saved password must preserve the same database and login.
    try:
        owned.admin_path.unlink()
        refuses(owned.start)
    finally:
        private_write(owned.admin_path, administrator)
    try:
        private_write(owned.scratch_password_path, secrets.token_hex(32))
        refuses(owned.start)
    finally:
        private_write(owned.scratch_password_path, password)
    assert owned.target() == initial and history(owned) == old_history

    for user, database, old_password, path in (
        ("app_user", "player_performance", password, owned.scratch_password_path),
        ("pp_admin", "postgres", administrator, owned.admin_path),
    ):
        new_password = secrets.token_hex(32)
        owned.admin(f"\\password {user}\n{new_password}\n{new_password}\n")
        refuses(lambda: owned.authenticate(objects, user, database, old_password))
        owned.authenticate(objects, user, database, new_password)
        private_write(path, new_password)
    assert owned.start() == initial and history(owned) == old_history
    evidence["credentials"] = "Missing and bad inputs refused; both passwords rotated; original logins rejected"

    # Reopen after the inspected removal phase, with the old ephemeral port reserved.
    old_id = objects["container"]["Id"]
    owned.data["replacement"] = old_id
    owned.save()
    owned.docker("container", "stop", old_id)
    owned.verify()
    owned.docker("container", "rm", old_id)
    resumed = OwnedRun(owned.path)
    with socket.socket() as reservation:
        if os.name == "nt":
            reservation.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        reservation.bind(("127.0.0.1", initial["Port"]))
        reservation.listen()
        replacement = resumed.recreate()
    assert replacement["Port"] != initial["Port"] and replacement["ContainerId"] != old_id
    assert all(replacement[key] == initial[key] for key in ("Volume", "SystemIdentifier", "DatabaseOid"))
    assert history(resumed) == old_history
    evidence["replacement"] = "Recovered interrupted replacement; new port and container; original database and history"


def isolation_failures(owned, evidence):
    original = owned.path.read_text()
    # Losing the receipt must never provide a deletion fallback.
    missing = owned.path.parent / "missing-receipt.json"
    try:
        OwnedRun(missing).cleanup()
        raise AssertionError("Cleanup without a receipt succeeded")
    except RuntimeError:
        pass
    altered = json.loads(original)
    altered["owner"] = "0" * 32
    private_write(owned.path, json.dumps(altered))
    try:
        try:
            OwnedRun(owned.path).cleanup()
        except RuntimeError:
            pass
        else:
            raise AssertionError("Cleanup with a foreign owner succeeded")
    finally:
        private_write(owned.path, original)
    foreign = "pp-foreign-attachment-" + secrets.token_hex(8)
    cid = owned.docker("container", "create", "--name", foreign, "--network", "none",
                       "--mount", f"type=volume,src={owned.data['volume']},dst=/var/lib/postgresql", "postgres:18.7-trixie", "sleep", "300")
    try:
        try:
            owned.cleanup()
        except RuntimeError:
            pass
        else:
            raise AssertionError("Cleanup with a foreign attachment succeeded")
    finally:
        owned.docker("container", "rm", cid)
    cid = owned.docker("container", "create", "--name", foreign + "-network", "--network", f"{owned.data['project']}_default",
                       "--mount", "type=tmpfs,dst=/var/lib/postgresql", "postgres:18.7-trixie", "sleep", "300")
    try:
        for running in (False, True):
            if running:
                owned.docker("container", "start", cid)
            try:
                owned.cleanup()
            except RuntimeError as error:
                assert "network attachment" in str(error)
            else:
                raise AssertionError("Cleanup with a foreign network attachment succeeded")
    finally:
        owned.docker("container", "stop", cid)
        owned.docker("container", "rm", cid)
    owned.verify()
    evidence["cleanup_refusals"] = ["missing receipt", "ownership mismatch", "foreign volume attachment", "stopped and running foreign network attachments"]


def main():
    parser = WorkflowParser(description=__doc__)
    parser.add_argument("--context", default="desktop-linux")
    parser.add_argument("--browser-session", action="store_true")
    args = parser.parse_args()
    directory = Path(tempfile.mkdtemp(prefix="pp-postgres-evidence-"))
    report = directory / "evidence.json"
    evidence = {}
    owned_runs = []
    api = None

    def create_run():
        owned = create(args.context, True)
        owned_runs.append(owned)
        print(f"Scratch receipt: {owned.path}", flush=True)
        return owned

    try:
        a, b = create_run(), create_run()
        # Leave only the saved administrator input and preparation receipt, then resume.
        a.data["preparing_credentials"] = True
        a.save()
        administrator = secrets.token_hex(32)
        private_write(a.admin_path, administrator)
        evidence["overlap"] = [a.start(), b.start()]
        assert a.admin_path.read_text() == administrator
        assert a.data["volume"] != b.data["volume"]
        assert evidence["overlap"][0]["Port"] != evidence["overlap"][1]["Port"]
        evidence["resumed_private_preparation"] = True
        evidence["guarded_sql_json"] = guarded_json_output(a)

        code, output = command(["dotnet", str(API)], a.child_environment(), BACKEND / "src/Api")
        assert code != 0 and "Apply explicit PostgreSQL migrations" in output
        assert snapshot(a) == []
        evidence["empty_startup_failed_without_schema_writes"] = True

        negative_targets(a, b, evidence)
        a.ef("migrate")
        assert any(row[0].endswith("_AddStaffSessions") for row in history(a))
        assert "No migrations were applied" in a.ef("migrate")
        run(["python", str(ROOT / "scripts/postgres.py"), "test", "--receipt", str(a.path)])
        evidence["clean_history"] = history(a)
        evidence["provider_test"] = "Passed"
        evidence["legacy"] = legacy(b)
        isolation_failures(b, evidence)
        print("Clean and legacy migrations, Npgsql and cleanup checks passed.", flush=True)

        env = a.child_environment()
        env["ConnectionStrings__DefaultConnection"] += ";Timeout=2;Command Timeout=2;Cancellation Timeout=-1"
        email = "synthetic-admin@example.test"
        payload = dict(Enabled=True, Name="Synthetic administrator", Email=email,
                       TemporaryPassword="Synthetic!" + secrets.token_hex(20))
        command_line = ["dotnet", str(API), "--urls", "http://localhost:5051"]
        reject_bootstrap_providers(a, command_line, env)
        evidence["bootstrap_provider_rejections"] = ["arguments", "process environment", "JSON", "User Secrets", "missing pipe"]

        with (directory / "native-api.log").open("wb") as log:
            api = subprocess.Popen(command_line + ["--local-bootstrap-stdin"], env=env,
                                   cwd=BACKEND / "src/Api", stdin=subprocess.PIPE, stdout=log, stderr=subprocess.STDOUT)
        api.stdin.write(json.dumps(payload).encode("utf-8"))
        api.stdin.close()
        wait_ready(200, api)
        assert rows(a, 'SELECT "AccountStatus", "RequiresPasswordChange" FROM staff_users; SELECT "PrimaryRole" FROM staff_access_profiles;') == [["ACTIVE", True], ["ADMIN"]]
        exercise_staff_session(payload)
        evidence["bootstrap"] = "One user created through the pipe"
        evidence["bootstrap_access"] = "CSRF enforced, valid login, password change gate, ADMIN profile"
        assert status("/health/live") == 200

        a.compose("pause", "db")
        try:
            wait_ready(503, api)
            assert status("/health/live") == 200
        finally:
            a.compose("unpause", "db")
        wait_ready(200, api)
        evidence["health"] = {"healthy": [200, 200], "outage": [200, 503], "recovered": [200, 200]}
        print("Native API healthy at http://localhost:5051.", flush=True)
        if args.browser_session:
            browser_pause(directory, api)
            evidence["browser_observation_acknowledged"] = True
        api.terminate()
        api.wait(timeout=10)
        with (directory / "native-api-relaunch.log").open("wb") as log:
            api = subprocess.Popen(command_line, env=env, cwd=BACKEND / "src/Api",
                                   stdout=log, stderr=subprocess.STDOUT)
        wait_ready(200, api)
        exercise_staff_session(payload)
        assert rows(a, "SELECT count(*) FROM staff_users; SELECT count(*) FROM staff_access_profiles;") == [[1], [1]]
        evidence["ordinary_relaunch"] = "Same administrator authenticated without bootstrap input"
        api.terminate()
        api.wait(timeout=10)
        exercise_credential_recovery(a, evidence)
    finally:
        if api and api.poll() is None:
            api.terminate()
            api.wait(timeout=10)
        cleanup_errors = []
        for owned in owned_runs:
            if owned.path.exists():
                try:
                    OwnedRun(owned.path).cleanup()
                except (RuntimeError, OSError):
                    cleanup_errors.append(str(owned.path))
        evidence["cleanup_pending"] = cleanup_errors
        private_write(report, json.dumps(evidence, indent=2))
        print(f"Evidence saved: {report}", flush=True)
    assert not cleanup_errors, "Some scratch receipts require cleanup."


if __name__ == "__main__":
    main()
