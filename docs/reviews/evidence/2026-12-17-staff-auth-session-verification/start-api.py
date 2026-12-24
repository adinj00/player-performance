"""Start the API on the owned scratch target, bootstrapping one admin through private stdin."""
import json, secrets, subprocess, sys
from pathlib import Path

root, receipt, secret_file = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
sys.path.insert(0, str(root / "scripts"))
import postgres as pg

owned = pg.OwnedRun(receipt)
env = owned.child_environment()
owned.check()
# Verification needs many sign ins inside one minute. Lockout settings are untouched.
env.update({"RateLimits__AuthSensitivePermitLimit": "500", "RateLimits__TokenSetupPermitLimit": "500"})

password = lambda: "Vp!" + secrets.token_urlsafe(12) + "9a"
values = {key: password() for key in ("adminTemp", "adminNew", "medical", "viewer", "lockTarget")}
values["adminEmail"] = "admin@verify.test"
secret_file.write_text(json.dumps(values), encoding="utf-8")
payload = json.dumps(dict(Enabled=True, Email=values["adminEmail"], Name="Verify Admin", TemporaryPassword=values["adminTemp"]))

dll = pg.API / "bin/Debug/net10.0/PlayerPerformance.Api.dll"
process = subprocess.Popen(["dotnet", str(dll), "--urls", "http://localhost:5051", "--local-bootstrap-stdin"],
                           env=env, cwd=pg.API, stdin=subprocess.PIPE)
process.stdin.write(payload.encode())
process.stdin.close()
sys.exit(process.wait())
