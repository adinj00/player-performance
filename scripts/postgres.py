"""Owned local PostgreSQL operations. Python 3.12, Docker, and the existing .NET SDK only."""
import argparse
from contextlib import contextmanager
import getpass
import json
import os
from pathlib import Path
import re
import secrets
import socket
import subprocess
import sys
import tempfile
import uuid
import warnings
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
OWNER = "com.player-performance.owner"
PROJECT = "com.docker.compose.project"
SCRATCH = re.compile(r"player-performance-pgtest-[0-9a-f]{32}\Z")
API = ROOT / "backend/src/Api"
CHECK = ROOT / "backend/tools/PostgresCheck/bin/Debug/net10.0/PostgresCheck.dll"
CLIENT_FALLBACK = {
    "PGHOST", "PGHOSTADDR", "PGPORT", "PGDATABASE", "PGUSER", "PGPASSWORD", "PGPASSFILE",
    "PGSERVICE", "PGSERVICEFILE", "PGSYSCONFDIR", "PGOPTIONS", "PGSSLMODE", "PGSSLCERT", "PGSSLKEY",
    "PGSSLROOTCERT", "PGSSLPASSWORD", "PGGSSENCMODE", "PGKRBSRVNAME", "PGREQUIREAUTH",
    "PGTARGETSESSIONATTRS", "PGLOADBALANCEHOSTS", "PGCHANNELBINDING",
}


class WorkflowParser(argparse.ArgumentParser):
    def error(self, message):
        self.exit(2, "Invalid workflow arguments. Connection overrides are not permitted. Use --help.\n")


def fail(message):
    raise RuntimeError(message)


def private_write(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + "." + uuid.uuid4().hex + ".tmp")
    temporary.touch(exist_ok=False)
    # Restrict the empty staging file before writing any secret into it.
    if os.name == "nt":
        account = subprocess.run(["whoami"], capture_output=True, text=True, check=True).stdout.strip()
        subprocess.run(["icacls", str(temporary), "/inheritance:r", "/grant:r", f"{account}:F", "*S-1-5-18:F"],
                       capture_output=True, check=True)
    else:
        temporary.chmod(0o600)
    temporary.write_text(value, encoding="utf-8")
    temporary.replace(path)


def sanitized():
    return {key: value for key, value in os.environ.items()
            if not (key.upper().startswith(("COMPOSE_", "DOCKER_", "PP_POSTGRES_", "PG"))
                    or key.upper() == "POSTGRES_PASSWORD")}


def run(args, *, env=None, input=None, capture=True, cwd=ROOT):
    result = subprocess.run(args, env=env or sanitized(), input=None if input is None else input.encode("utf-8"),
                            capture_output=capture, cwd=cwd)
    if result.returncode:
        # Never echo resolved Compose configuration, connection strings, or SQL secrets.
        fail(f"{Path(args[0]).name} operation failed (exit {result.returncode}). Inspect private inputs and owned service status.")
    return result.stdout.decode("utf-8").replace("\r\n", "\n").strip() if capture else ""


def reject_inherited_settings():
    for name, value in os.environ.items():
        key = name.upper().replace("__", ":")
        if (key in CLIENT_FALLBACK or key.endswith("CONNECTIONSTRINGS:DEFAULTCONNECTION")
                or key.endswith("CONNSTR_DEFAULTCONNECTION") or key.endswith("PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE")
                or "BOOTSTRAP:FIRSTADMIN" in key
                or (key in ("DOTNET_ENVIRONMENT", "ASPNETCORE_ENVIRONMENT") and value.lower() != "development")):
            fail("Conflicting inherited local configuration.")


def local_environment():
    reject_inherited_settings()
    return dict(sanitized(), ASPNETCORE_ENVIRONMENT="Development", DOTNET_ENVIRONMENT="Development")


def native_helper(*args, input=None, env=None):
    return run(["dotnet", str(CHECK), *args], env=env or local_environment(), input=input, cwd=API)


def connection_text(port, password):
    return native_helper("connection", input=json.dumps(dict(Port=port, Password=password)))


def owner_password_from_profile():
    text = native_helper("read-user-connection")
    return json.loads(text) if text else ""


def prepare_user_secrets_directory():
    project = ET.parse(API / "PlayerPerformance.Api.csproj")
    secrets_id = project.findtext(".//UserSecretsId")
    profile = Path(os.environ["APPDATA"])
    if not secrets_id or not profile.is_absolute():
        fail("The API User Secrets profile could not be identified.")
    directory = profile / "Microsoft/UserSecrets" / secrets_id
    if not directory.exists():
        directory.mkdir(parents=True, exist_ok=False)
        account = run(["whoami"])
        run(["icacls", str(directory), "/inheritance:r", "/grant:r", f"{account}:(OI)(CI)F", "*S-1-5-18:(OI)(CI)F"])
    env = dict(sanitized(), PP_LOCAL_SECRETS_DIRECTORY=str(directory))
    run(["powershell.exe", "-NoProfile", "-Command", """
        $ErrorActionPreference = 'Stop'
        $currentSid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
        $allowed = @($currentSid, 'S-1-5-18', 'S-1-5-32-544')
        $paths = @($env:PP_LOCAL_SECRETS_DIRECTORY)
        $secretFile = Join-Path $paths[0] 'secrets.json'
        if (Test-Path -LiteralPath $secretFile) { $paths += $secretFile }
        foreach ($path in $paths) {
            if ([System.IO.Directory]::Exists($path)) {
                $acl = [System.IO.Directory]::GetAccessControl($path)
            } else {
                $acl = [System.IO.File]::GetAccessControl($path)
            }
            $rules = $acl.GetAccessRules($true, $true, [System.Security.Principal.SecurityIdentifier])
            foreach ($rule in $rules) {
                if ($rule.AccessControlType -eq 'Allow' -and $rule.IdentityReference.Value -notin $allowed) {
                    exit 1
                }
            }
        }
    """], env=env)


@contextmanager
def operation_lock(path):
    with path.open("a+b") as lock:
        lock.seek(0)
        if os.name == "nt":
            import msvcrt
            try:
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            except OSError:
                fail("Another command is using this PostgreSQL receipt.")
        else:
            import fcntl
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except OSError:
                fail("Another command is using this PostgreSQL receipt.")
        yield


class OwnedRun:
    def __init__(self, receipt):
        self.path = Path(receipt).resolve()
        if not self.path.is_file():
            fail("Ownership receipt missing. No resource operation is permitted.")
        self.data = json.loads(self.path.read_text(encoding="utf-8"))
        d = self.data
        if (d["repo"] != str(ROOT) or d["compose"] != str(ROOT / "compose.yaml")
                or not (d["project"] == "player-performance" or SCRATCH.fullmatch(d["project"]))
                or not re.fullmatch(r"[0-9a-f]{32}", d["owner"])):
            fail("Invalid receipt boundary.")
        if d.get("configuration") != 3:
            fail("The receipt belongs to the previous configuration. Preserve its inputs for cutover.")
        if self.path != (self.path.parent / "receipt.json" if self.scratch else ROOT / ".env.postgres-receipt"):
            fail("Unexpected receipt location.")
        if self.scratch and (self.path.parent.parent != Path(tempfile.gettempdir()).resolve()
                             or not self.path.parent.name.startswith(d["project"] + "-")):
            fail("Unexpected scratch receipt directory.")
        endpoint = json.loads(run(["docker", "context", "inspect", d["context"]]))[0]["Endpoints"]["docker"]["Host"]
        if not endpoint.startswith("npipe:////./pipe/") or self.docker("info", "--format", "{{.OSType}}") != "linux":
            fail("Select a local Windows Docker context running Linux containers.")
        if self.docker("info", "--format", "{{.ID}}") != d["engine"]:
            fail("Docker engine identity mismatch.")

    @property
    def scratch(self):
        return SCRATCH.fullmatch(self.data["project"]) is not None

    @property
    def admin_path(self):
        return self.path.parent / (".env.postgres-admin" if not self.scratch else "administrator-password")

    @property
    def scratch_password_path(self):
        return self.path.parent / "owner-password"

    def docker(self, *args, input=None):
        return run(["docker", "--context", self.data["context"], *args], input=input)

    def compose(self, *args, input=None):
        d = self.data
        env = dict(sanitized(), COMPOSE_DISABLE_ENV_FILE="true", PP_POSTGRES_OWNER_ID=d["owner"],
                   PP_POSTGRES_HOST_PORT="" if self.scratch else "5433", PP_POSTGRES_ADMIN_FILE=str(self.admin_path))
        return run(["docker", "--context", d["context"], "compose", "--project-directory", d["repo"],
                    "--file", d["compose"], "--project-name", d["project"], *args], env=env, input=input)

    def save(self):
        private_write(self.path, json.dumps(self.data, indent=2))

    def inspect(self, kind, identifier):
        return json.loads(self.docker(kind, "inspect", identifier))[0]

    def resources(self, kind):
        return self.docker(kind, "ls", *( ["-a"] if kind == "container" else []),
                           "--filter", f"label={PROJECT}={self.data['project']}", "--format", "{{.ID}}" if kind != "volume" else "{{.Name}}").splitlines()

    def verify(self, record=True):
        d = self.data
        expected = {"container": f"{d['project']}-db-1", "network": f"{d['project']}_default",
                    "volume": f"{d['project']}_postgres-data"}
        found = {}
        # Names without our project label must be detected too.
        for kind, name in expected.items():
            all_names = self.docker(kind, "ls", *(["-a"] if kind == "container" else []),
                                    "--format", "{{.Names}}" if kind == "container" else "{{.Name}}").splitlines()
            project_resources = self.resources(kind)
            objects = [self.inspect(kind, item) for item in project_resources]
            if name in all_names and not any((o.get("Name", "").lstrip("/") == name) for o in objects):
                fail(f"Foreign {kind} occupies the expected name.")
            if len(objects) > 1:
                fail(f"Unexpected resources in {kind} project boundary.")
            if not objects:
                continue
            obj = objects[0]
            labels = obj.get("Config", {}).get("Labels", {}) if kind == "container" else obj.get("Labels", {})
            identity = obj.get("Id", obj.get("ID", obj.get("Name")))
            if (obj.get("Name", "").lstrip("/") != name or labels.get(OWNER) != d["owner"]
                    or labels.get(PROJECT) != d["project"]
                    or labels.get({"container": "com.docker.compose.service", "network": "com.docker.compose.network", "volume": "com.docker.compose.volume"}[kind])
                    != {"container": "db", "network": "default", "volume": "postgres-data"}[kind]):
                fail(f"{kind} ownership mismatch.")
            if d.get(kind) and d[kind] != identity:
                fail(f"{kind} identity changed. Manual inspection is required.")
            found[kind] = obj
        container = found.get("container")
        cid = container["Id"] if container else None
        if container:
            mounts = container["Mounts"]
            mounted = {mount["Destination"]: mount for mount in mounts}
            data = mounted.get("/var/lib/postgresql", {})
            secret = mounted.get("/run/secrets/postgres_admin", {})
            source = secret.get("Source", "").replace("\\", "/")
            # Docker Desktop exposes Windows bind sources using its host mount prefix.
            windows_source = str(self.admin_path).replace("\\", "/")
            desktop_source = "/run/desktop/mnt/host/" + windows_source[0].lower() + windows_source[2:]
            if (len(mounts) != 2 or data.get("Type") != "volume" or data.get("Name") != expected["volume"]
                    or secret.get("Type") != "bind" or secret.get("RW") is not False
                    or source.casefold() not in (windows_source.casefold(), desktop_source.casefold())):
                fail("Unexpected container mount.")
            ports = container["HostConfig"].get("PortBindings") or {}
            mapping = ports.get("5432/tcp") or []
            if (set(ports) != {"5432/tcp"} or len(mapping) != 1 or mapping[0].get("HostIp") != "127.0.0.1"
                    or (not self.scratch and mapping[0].get("HostPort") != "5433")):
                fail("Unexpected container port binding.")
            if set(container["NetworkSettings"]["Networks"]) != {expected["network"]}:
                fail("Unexpected container network attachment.")
            if container["Config"]["Image"] != "postgres:18.7-trixie":
                fail("Unexpected database image.")
        network = found.get("network")
        if network and set(network.get("Containers", {})) - ({cid} if cid else set()):
            fail("Foreign network attachment. No deletion is permitted.")
        if network:
            attached = self.docker("container", "ls", "-a", "--filter", f"network={expected['network']}", "--format", "{{.ID}}").splitlines()
            if any(not cid or not cid.startswith(item) for item in attached):
                fail("Foreign network attachment. No deletion is permitted.")
        if "volume" in found:
            created_at = found["volume"].get("CreatedAt")
            if not created_at or d.get("volume_created_at", created_at) != created_at:
                fail("Volume creation identity changed.")
            attached = self.docker("container", "ls", "-a", "--filter", f"volume={expected['volume']}", "--format", "{{.ID}}").splitlines()
            if any(not cid or not cid.startswith(item) for item in attached):
                fail("Foreign volume attachment. No deletion is permitted.")
        if record:
            for kind, obj in found.items():
                d[kind] = obj.get("Id", obj.get("ID", obj.get("Name")))
            if "volume" in found:
                d["volume_created_at"] = found["volume"]["CreatedAt"]
            d["attachments"] = {"network": list(network.get("Containers", {})) if network else [],
                                "mounts": container["Mounts"] if container else []}
            self.save()
        return found

    def model(self):
        self.compose("config", "--quiet")
        model = json.loads(self.compose("config", "--format", "json"))
        if (set(model.get("services", {})) != {"db"} or set(model.get("networks", {})) != {"default"}
                or set(model.get("volumes", {})) != {"postgres-data"}
                or model["services"]["db"]["image"] != "postgres:18.7-trixie"):
            fail("Unexpected Compose model.")
        service = model["services"]["db"]
        ports = service.get("ports", [])
        expected_port = "5433" if self.data["project"] == "player-performance" else ""
        if (len(ports) != 1 or ports[0].get("host_ip") != "127.0.0.1" or ports[0].get("target") != 5432
                or str(ports[0].get("published", "")) != expected_port
                or set(service["environment"]) != {"POSTGRES_USER", "POSTGRES_DB", "POSTGRES_PASSWORD_FILE", "POSTGRES_HOST_AUTH_METHOD"}
                or service["environment"]["POSTGRES_USER"] != "pp_admin" or service["environment"]["POSTGRES_DB"] != "postgres"
                or service["environment"]["POSTGRES_PASSWORD_FILE"] != "/run/secrets/postgres_admin"
                or service["environment"]["POSTGRES_HOST_AUTH_METHOD"] != "scram-sha-256"):
            fail("Unexpected resolved database settings.")
        if (set(model.get("secrets", {})) != {"postgres_admin"}
                or Path(model["secrets"]["postgres_admin"]["file"]).resolve() != self.admin_path
                or service.get("secrets") != [{"source": "postgres_admin", "target": "/run/secrets/postgres_admin"}]
                or len(service.get("volumes", [])) != 1
                or service["volumes"][0].get("type") != "volume"
                or service["volumes"][0].get("source") != "postgres-data"
                or service["volumes"][0].get("target") != "/var/lib/postgresql"):
            fail("Unexpected resolved database mounts.")
        for labels in (service["labels"], model["networks"]["default"]["labels"], model["volumes"]["postgres-data"]["labels"]):
            if labels.get(OWNER) != self.data["owner"]:
                fail("Compose ownership differs from the receipt.")
        return model

    def require_free_port(self):
        if not self.scratch:
            with socket.socket() as listener:
                if os.name == "nt":
                    listener.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
                listener.bind(("127.0.0.1", 5433))

    def prepare_credentials(self, existing):
        d = self.data
        password = (self.scratch_password_path.read_text(encoding="utf-8") if self.scratch and self.scratch_password_path.is_file()
                    else "" if self.scratch else owner_password_from_profile())
        administrator = self.admin_path.read_text(encoding="utf-8") if self.admin_path.is_file() else ""
        if self.admin_path.exists() and (not administrator or any(c in administrator for c in "\r\n\0")):
            fail("The saved administrator credential is invalid.")
        if not d.get("credentials_prepared"):
            if existing or d.get("volume"):
                fail("Existing resources cannot be assigned new credentials.")
            self.require_free_port()
            if not d.get("preparing_credentials"):
                if password or self.admin_path.exists() or (self.scratch and self.scratch_password_path.exists()):
                    fail("Existing private credentials are not associated with this receipt.")
                d["preparing_credentials"] = True
                self.save()
            if not self.admin_path.exists():
                administrator = secrets.token_hex(32)
                private_write(self.admin_path, administrator)
            if not password:
                if self.scratch and self.scratch_password_path.exists():
                    fail("The recorded scratch owner password is empty.")
                password = secrets.token_hex(32)
                if self.scratch:
                    private_write(self.scratch_password_path, password)
                else:
                    prepare_user_secrets_directory()
                    connection = connection_text(5433, password)
                    run(["dotnet", "user-secrets", "set", "--project", str(API / "PlayerPerformance.Api.csproj")],
                        env=local_environment(), input=json.dumps({"ConnectionStrings:DefaultConnection": connection}))
                    if owner_password_from_profile() != password:
                        fail("Could not verify the saved User Secrets connection.")
            d["credentials_prepared"] = True
            self.save()
        if not administrator or not password or any(c in administrator + password for c in "\r\n\0"):
            fail("Missing or invalid saved PostgreSQL credentials.")
        if not self.scratch:
            prepare_user_secrets_directory()
        return administrator, password

    def start(self):
        reject_inherited_settings()
        existing = self.verify()
        if self.data.get("volume") and "volume" not in existing:
            fail("Recorded persistent volume is missing. Refusing to initialize a replacement.")
        if self.data.get("container") and "container" not in existing:
            fail("Recorded container is missing. Record an inspected replacement before startup.")
        if self.data.get("network") and "network" not in existing:
            fail("Recorded network is missing. Manual inspection is required.")
        if self.data.get("provisioned") and not Path(self.data.get("target", "")).is_file():
            fail("Persisted target identity is missing.")
        if self.data.get("provisioned") and "container" not in existing and not self.data.get("replacement"):
            fail("Container replacement requires a retained replacement receipt.")
        if not existing.get("container"):
            self.require_free_port()
        self.model()
        administrator, password = self.prepare_credentials(existing)
        self.compose("up", "--no-recreate", "--wait", "--wait-timeout", "60", "db")
        existing = self.verify()
        self.authenticate(existing, "pp_admin", "postgres", administrator)
        self.provision(existing, password)
        target = self.target()
        if self.scratch:
            private_write(self.path.parent / "connection", connection_text(target["Port"], password))
        self.data["provisioned"] = True
        self.save()
        return target

    def recreate(self):
        d = self.data
        if not d.get("replacement"):
            self.start()
            d["replacement"] = d["container"]
            self.save()
        objects = self.verify()
        if not {"network", "volume"} <= objects.keys():
            fail("Recorded replacement resources are incomplete.")
        self.model()
        self.prepare_credentials(objects)
        if d.get("container") == d["replacement"]:
            if "container" in objects:
                self.docker("container", "stop", d["container"])
                self.verify()
                self.docker("container", "rm", d["container"])
            d.pop("container")
            self.save()
        target = self.start()
        if d["container"] == d["replacement"]:
            fail("Expected a replacement container ID.")
        d.pop("replacement")
        self.save()
        return target

    def authenticate(self, objects, user, database, password):
        container = objects["container"]
        network = next(iter(container["NetworkSettings"]["Networks"].values()))
        address = network.get("IPAddress")
        if not address:
            fail("Missing inspected TCP endpoint for PostgreSQL authentication.")
        args = ["docker", "--context", self.data["context"], "exec", "-i", container["Id"], "sh", "-ec",
                'IFS= read -r PGPASSWORD; export PGPASSWORD; exec psql -Xw -h "$1" -U "$2" -d "$3" -Atc "SELECT session_user"',
                "postgres-auth", address, user, database]
        try:
            run(args, input=secrets.token_hex(32) + "\n")
        except RuntimeError:
            pass
        else:
            fail("PostgreSQL TCP unexpectedly accepted an invalid password.")
        if run(args, input=password + "\n") != user:
            fail("Unexpected PostgreSQL TCP authentication identity.")

    def admin(self, sql, database="postgres"):
        return self.docker("exec", "-i", self.data["container"],
                           "psql", "-X", "-v", "ON_ERROR_STOP=1", "-U", "pp_admin", "-d", database, "-At", input=sql)

    def provision(self, objects, password):
        state = self.admin("SELECT rolname || ':' || rolsuper || ':' || rolcreaterole || ':' || rolcreatedb || ':' || rolreplication || ':' || rolbypassrls || ':' || rolcanlogin FROM pg_roles WHERE rolname='app_user';")
        if state and state != "app_user:false:false:false:false:false:true":
            fail("Existing app_user privileges differ. Manual correction is required.")
        owner = self.admin("SELECT pg_get_userbyid(datdba) FROM pg_database WHERE datname='player_performance';")
        if owner and owner != "app_user":
            fail("Existing database owner differs. Manual correction is required.")
        if self.data.get("provisioned") and (not state or not owner):
            fail("Previously provisioned database or role is missing.")
        if not state:
            self.admin("BEGIN;\nCREATE ROLE app_user LOGIN NOSUPERUSER NOCREATEROLE NOCREATEDB NOREPLICATION NOBYPASSRLS;\n"
                       + "\\password app_user\n" + password + "\n" + password + "\nCOMMIT;\n")
        self.authenticate(objects, "app_user", "postgres", password)
        if not owner:
            self.admin("CREATE DATABASE player_performance OWNER app_user;")
        self.authenticate(objects, "app_user", "player_performance", password)
        if not self.data.get("provisioned"):
            self.admin("GRANT EXECUTE ON FUNCTION pg_catalog.pg_control_system() TO app_user;", "player_performance")

    def target(self):
        objects = self.verify()
        if set(objects) != {"container", "network", "volume"}:
            fail("The owned database resources are incomplete.")
        ports = objects["container"]["NetworkSettings"]["Ports"]
        mapping = ports.get("5432/tcp") or []
        if len(mapping) != 1 or mapping[0]["HostIp"] != "127.0.0.1" or set(ports) != {"5432/tcp"}:
            fail("Expected one loopback database mapping.")
        if not self.scratch and mapping[0]["HostPort"] != "5433":
            fail("The persistent database must use port 5433.")
        identity = self.admin("SELECT system_identifier::text || '|' || (SELECT oid::text FROM pg_database WHERE datname='player_performance') FROM pg_control_system();")
        system, oid = identity.split("|")
        d = self.data
        target = dict(Project=d["project"], EngineId=d["engine"], ContainerId=d["container"],
                      NetworkId=d["network"], Volume=d["volume"], Host="127.0.0.1", Port=int(mapping[0]["HostPort"]),
                      Database="player_performance", User="app_user", SystemIdentifier=system, DatabaseOid=int(oid))
        target_path = self.path.parent / (".env.postgres-target" if d["project"] == "player-performance" else "target.json")
        if target_path.exists():
            old = json.loads(target_path.read_text())
            if any(old[key] != target[key] for key in ("SystemIdentifier", "DatabaseOid", "Volume")):
                fail("Persisted database identity changed. Manual inspection is required.")
        private_write(target_path, json.dumps(target, indent=2))
        d["target"] = str(target_path)
        self.save()
        return target

    def child_environment(self):
        env = local_environment()
        target = self.path.parent / ("target.json" if self.scratch else ".env.postgres-target")
        if not self.data.get("provisioned") or self.data.get("target") != str(target) or not target.is_file():
            fail("The owned target must be provisioned and recorded before local database access.")
        if set(self.verify(record=False)) != {"container", "volume", "network"}:
            fail("The recorded PostgreSQL resources are incomplete.")
        env["PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE"] = str(target)
        if self.scratch:
            directory = self.path.parent
            connection = (directory / "connection").read_text(encoding="utf-8")
            if not connection:
                fail("Missing explicit scratch connection.")
            env.update({"FileStorage__LocalRootPath": str(directory / "storage"),
                        "Imports__TemporaryWorkingDirectory": str(directory / "imports"),
                        "DataProtection__KeysPath": str(directory / "keys"),
                        "DataProtection__ApplicationName": self.data["project"],
                        "APPDATA": str(directory / "profile"),
                        "ConnectionStrings__DefaultConnection": connection})
        return env

    def check(self, sql=""):
        return native_helper(input=sql, env=self.child_environment())

    def ef(self, operation, migration=None):
        env = self.child_environment()
        self.check()
        run(["dotnet", "tool", "restore", "--tool-manifest", str(ROOT / ".config/dotnet-tools.json")], env=env, cwd=ROOT)
        args = ["dotnet", "tool", "run", "dotnet-ef", "--", *( ["migrations", "list"] if operation == "list" else ["database", "update"])]
        if migration:
            if not re.fullmatch(r"[A-Za-z0-9_]+", migration):
                fail("Invalid migration identifier.")
            args.append(migration)
        args += ["--no-build", "--project", "src/Infrastructure/PlayerPerformance.Infrastructure.csproj", "--startup-project", "src/Api/PlayerPerformance.Api.csproj"]
        return run(args, env=env, cwd=ROOT / "backend")

    def api(self, bootstrap=False):
        env = self.child_environment()
        self.check()
        profile = json.loads((API / "Properties/launchSettings.json").read_text(encoding="utf-8"))["profiles"]["http"]
        command = ["dotnet", str(API / "bin/Debug/net10.0/PlayerPerformance.Api.dll"), "--urls", profile["applicationUrl"]]
        if not bootstrap:
            run(command, env=env, cwd=API, capture=False)
            return
        if not sys.stdin.isatty():
            fail("Bootstrap requires an interactive terminal with a masked password prompt.")
        try:
            email = input("First administrator email: ")
            name = input("First administrator name: ")
            with warnings.catch_warnings():
                warnings.simplefilter("error", getpass.GetPassWarning)
                password = getpass.getpass("Temporary password: ")
        except (KeyboardInterrupt, EOFError, getpass.GetPassWarning):
            fail("Bootstrap prompt cancelled or unavailable.")
        payload = json.dumps(dict(Enabled=True, Email=email, Name=name, TemporaryPassword=password))
        if len(payload) > 4096:
            fail("Bootstrap input exceeds the allowed size.")
        run(command + ["--local-bootstrap-stdin"], env=env, input=payload, cwd=API, capture=False)

    def cleanup(self):
        if not SCRATCH.fullmatch(self.data["project"]):
            fail("Cleanup is restricted to a scratch project. Development data is preserved.")
        objects = self.verify()
        if "container" in objects:
            self.docker("container", "stop", objects["container"]["Id"])
            self.verify()
            self.docker("container", "rm", objects["container"]["Id"])
        objects = self.verify()
        if "network" in objects:
            self.docker("network", "rm", objects["network"]["Id"])
        objects = self.verify()
        if "volume" in objects:
            self.docker("volume", "rm", objects["volume"]["Name"])
        if self.verify():
            fail("Resources remain. Retaining receipt.")
        # Remove only the files this launcher created. Retain arbitrary evidence and application directories.
        for path in (self.path.parent / "target.json", self.path.parent / "connection",
                     self.scratch_password_path, self.admin_path):
            if path.is_file():
                path.unlink()
        self.path.unlink()


def create(context, scratch):
    project = "player-performance-pgtest-" + uuid.uuid4().hex if scratch else "player-performance"
    directory = Path(tempfile.mkdtemp(prefix=project + "-")) if scratch else ROOT
    receipt = directory / ("receipt.json" if scratch else ".env.postgres-receipt")
    if receipt.exists():
        return OwnedRun(receipt)
    owner = uuid.uuid4().hex
    engine = run(["docker", "--context", context, "info", "--format", "{{.ID}}"])
    endpoint = json.loads(run(["docker", "context", "inspect", context]))[0]["Endpoints"]["docker"]["Host"]
    if not endpoint.startswith("npipe:////./pipe/") or run(["docker", "--context", context, "info", "--format", "{{.OSType}}"]) != "linux":
        fail("Select a local Windows Docker context running Linux containers.")
    if scratch:
        if os.name == "nt":
            account = run(["whoami"])
            run(["icacls", str(directory), "/inheritance:r", "/grant:r",
                 f"{account}:(OI)(CI)F", "*S-1-5-18:(OI)(CI)F"])
        else:
            directory.chmod(0o700)
    data = dict(repo=str(ROOT), compose=str(ROOT / "compose.yaml"), configuration=3,
                context=context, engine=engine, project=project, owner=owner)
    # Precreation receipt persists even if Compose creates only some resources.
    private_write(receipt, json.dumps(data, indent=2))
    return OwnedRun(receipt)


def main():
    parser = WorkflowParser(description=__doc__)
    parser.add_argument("action", choices=["start", "list", "migrate", "sql", "api", "test", "status", "logs", "stop", "restart", "recreate", "cleanup"])
    parser.add_argument("--context", default="desktop-linux")
    parser.add_argument("--scratch", action="store_true")
    parser.add_argument("--receipt", type=Path)
    parser.add_argument("--migration")
    parser.add_argument("--bootstrap", action="store_true")
    args = parser.parse_args()
    if ((args.bootstrap and args.action != "api") or (args.migration and args.action != "migrate")
            or (args.scratch and (args.action != "start" or args.receipt))):
        parser.error("Invalid action options.")
    reject_inherited_settings()
    if args.receipt and not args.receipt.is_file():
        fail("Ownership receipt missing. No resource operation is permitted.")
    if args.action in ("start", "stop", "restart", "recreate", "cleanup") and not args.scratch:
        lock = args.receipt.resolve().parent / ".env.postgres-lock" if args.receipt else ROOT / ".env.postgres-lock"
        with operation_lock(lock):
            execute(args)
    else:
        execute(args)


def execute(args):
    if args.action == "start" and not args.receipt:
        owned = create(args.context, args.scratch)
    else:
        owned = OwnedRun(args.receipt or ROOT / ".env.postgres-receipt")
    print(f"Receipt: {owned.path}", flush=True)
    if args.action == "start":
        print(json.dumps(owned.start()))
    elif args.action in ("list", "migrate"):
        print(owned.ef(args.action, args.migration))
    elif args.action == "sql":
        print(owned.check(sys.stdin.read()))
    elif args.action == "api":
        owned.api(args.bootstrap)
    elif args.action == "test":
        if not SCRATCH.fullmatch(owned.data["project"]):
            fail("Tests require a disposable project.")
        env = owned.child_environment()
        env["PLAYER_PERFORMANCE_POSTGRES_TEST"] = "1"
        env["DOTNET_ENVIRONMENT"] = "Testing"
        env["ASPNETCORE_ENVIRONMENT"] = "Testing"
        results = owned.path.parent / ("results-" + uuid.uuid4().hex)
        run(["dotnet", "test", "tests/IntegrationTests/PlayerPerformance.IntegrationTests.csproj", "--no-build", "--filter", "Category=PostgreSql",
             "--logger", "trx;LogFileName=postgres.trx", "--results-directory", str(results)], env=env, cwd=ROOT / "backend", capture=False)
        counters = ET.parse(results / "postgres.trx").find(".//{*}Counters")
        if counters is None or int(counters.attrib["executed"]) < 1 or int(counters.attrib["failed"]) or int(counters.attrib["passed"]) < 1:
            fail("Explicit PostgreSQL opt in requires an executed passing case.")
    elif args.action in ("status", "logs"):
        owned.verify()
        print(owned.compose("ps") if args.action == "status" else owned.compose("logs", "db"))
    elif args.action in ("stop", "restart"):
        owned.verify()
        print(owned.compose("stop", "db"))
        if args.action == "restart":
            print(json.dumps(owned.start()))
    elif args.action == "recreate":
        print(json.dumps(owned.recreate()))
    elif args.action == "cleanup":
        owned.cleanup()


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as error:
        print(f"PostgreSQL workflow refused: {error}", file=sys.stderr)
        sys.exit(1)
    except (OSError, ValueError, KeyError):
        print("PostgreSQL workflow refused: a local file, recorded setting or port is unavailable or invalid.", file=sys.stderr)
        sys.exit(1)
