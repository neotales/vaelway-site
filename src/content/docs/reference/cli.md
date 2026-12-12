---
title: CLI reference
description: Vaelway 0.0.0-alpha.0 commands, machine-readable output and exit codes.
---

Use `vaelway <command> --help` for command-specific options. `--json` works on every command, including errors. Check the exit code before consuming a result: `0` means success, `1` operational failure and `2` invalid arguments or configuration.

## Installer options

The [quickstart](/getting-started/quickstart/#install) shows the Bash and PowerShell one-liners hosted at `https://vaelway.com/install.sh` and `https://vaelway.com/install.ps1`.
These options belong to the installer scripts, not the `vaelway` binary. Options override environment variables; environment overrides defaults.

| Environment | Bash | PowerShell | Default |
| --- | --- | --- | --- |
| `VAELWAY_VERSION` | `-v`, `--version` | `-Version` | `latest.txt` at vaelway.com, then GitHub `dev` |
| `VAELWAY_INSTALL_DIR` (fallback `VAEL_INSTALL_DIR`) | `-d`, `--install-dir` | `-InstallDir` | `~/.vael` |
| `VAELWAY_NO_MODIFY_PATH` | `--no-modify-path` | `-NoModifyPath` | false |
| `VAELWAY_RELEASE_BASE` | `--release-base` | `-ReleaseBase` | `https://github.com/neotales/vaelway/releases/download` |
| `VAELWAY_LATEST_URL` | `--latest-url` | `-LatestUrl` | overrides the default pointer URLs |
| `VAELWAY_TARGET` | `--target` | `-Target` | detected release triple |
| `VAELWAY_QUIET` | `-q`, `--quiet` | `-Quiet` | false |
| — | `-h`, `--help` | `-Help` | show usage |

Boolean environment values accept `1`, `true`, or `yes`. The installers place only `bin/vaelway` (`vaelway.exe` on Windows) and `share/vaelway/LICENSE.md` under the prefix, preserving sibling tools.
Unix profiles are never edited; a PATH hint is printed unless suppressed. PowerShell updates Windows user Path unless `-NoModifyPath` is set.
Downloads require HTTPS/TLS 1.2+, verify `SHA256SUMS` before extraction, and reject unsafe archive entries and expansion over 256 MiB. Checksums are not independent release signatures.
For local mock tests only, `VAELWAY_ALLOW_INSECURE_LOCALHOST=1` permits HTTP with the exact `127.0.0.1` or `localhost` authority.

## Files and startup

| Command | Purpose |
| --- | --- |
| `init --format ucl -o vaelway.ucl` | Generate a starter file. Formats: `ucl`, `toml`, `yaml`, `json`. Add `--with-dev-ca` for local certificates. |
| `validate --config FILE` | Load, merge, interpolate and validate. |
| `explain --config FILE --host localhost --path / --method GET` | Dry-run route and slot selection. |
| `doctor` | Diagnose configuration and prerequisites, including DNS-01 shape. |
| `schema --kind config` | Emit JSON Schema 2020-12. |
| `schema --kind openapi` | Emit the Admin API OpenAPI 3.1 document. |
| `serve --config FILE` | Start listeners and drain on SIGINT or SIGTERM. |
| `help COMMAND` | Show usage. Use `--version` for the binary version. |

See [configuration lookup](/guides/configuration/#find-the-file) when omitting `--config`.

## Offline account management

```sh
vaelway auth set-user alice --config vaelway.ucl
vaelway auth add-user automation --password-file /secure/password --roles admin
vaelway auth list-users --json
vaelway auth remove-user automation --if-exists
vaelway auth hash-password --password-stdin
```

`add-user` aliases `set-user`. Use `--generate` for a password displayed once. `hash-password` is the only command that prints a PHC hash. UCL and TOML edits preserve unrelated comments and formatting. JSON and YAML are reserialized. [Restart after credential changes](/guides/admin-dashboard-auth/).

## Inspect a running server

Set `--admin-url` or `VAELWAY_ADMIN_URL` (default `http://127.0.0.1:9090`). Supply `--token` or `VAELWAY_ADMIN_TOKEN`. The client ignores ambient proxies, does not follow redirects and does not retry mutations.

| Command | Purpose |
| --- | --- |
| `status` | Inspect server status. |
| `route list` | List routes. |
| `audit --limit 50` | Inspect the audit chain. `chain_valid: false` causes exit `1`. |
| `config show` | Read the redacted configuration. |
| `config reload` | Ask the Admin API to reload. |
| `config rollback REVISION_ID --reason "restore config"` | Restore a whole revision. |

## Deployments

```sh
vaelway deploy list --json
vaelway deploy stage api --slot green --upstream api-green:8080 --reason "stage"
vaelway deploy shift api --weight blue=90 --weight green=10 --reason "canary"
vaelway deploy promote api --slot green --reason "promote"
vaelway deploy history --service api
vaelway deploy rollback api --reason "restore previous deployment"
```

Choose promotion or rollback based on the [canary results](/guides/blue-green-deployments/). Shift weights must total 100.

## Certificates

| Command | Purpose |
| --- | --- |
| `cert list` | List certificates. |
| `cert issue DOMAIN...` | Request issuance for the specified domains. |
| `cert renew` | Request renewal; accepts `--force`. |
| `cert self-signed DOMAIN...` | Generate a self-signed certificate. `--days` defaults to 90. For local generation use `--local --state-dir DIR`. |
