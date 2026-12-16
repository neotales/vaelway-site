---
title: Configuration
description: Find the active file, override settings and reload routes.
---

A listener accepts connections. An HTTP route matches a request and points to a service. The service supplies upstream addresses, optionally grouped into deployment slots.

## Find the file

File commands check these locations in order:

1. An explicit `--config` path.
2. `VAELWAY_CONFIG`.
3. An existing `./vaelway.ucl`.
4. An existing `/etc/vaelway/vaelway.ucl` on Unix or `%ProgramData%\vaelway\etc\vaelway.ucl` on Windows. The Windows fallback for `ProgramData` is `C:\ProgramData`.

With no default file, `auth set-user` creates only the local file. Pass an explicit path when managing a machine installation.

## Define a route

Set `version = 1`. UCL supports named blocks and `.include` for splitting a file. The loader also accepts `conf.d/` fragments, TOML, YAML and JSON. In TOML, quote durations and byte sizes such as `"5s"` and `"1mb"`.

```text
version = 1
listeners "http" {
  bind = 127.0.0.1:8080
  protocol = http
}
services "api" {
  upstreams = [{ address = "127.0.0.1:3000" }]
}
routes "api" {
  hosts = ["api.example.com"]
  paths = ["/api/{*rest}"]
  service = api
  rewrite { strip_prefix = "/api" }
}
```

Save as `api.ucl` and run `vaelway explain --config api.ucl --host api.example.com --path /api/orders --method GET --json`. Look for `"matched_route":"api"` and `"rewritten_path":"/orders"`: the route strips `/api` before forwarding. Compare the production-style [UCL](https://github.com/vaelworks/vaelway/blob/dev/examples/vaelway.ucl) and [TOML](https://github.com/vaelworks/vaelway/blob/dev/examples/vaelway.toml) examples for the same five listeners.

## Environment and secrets

`VAELWAY_` overrides use `__` between levels. For example, `VAELWAY_ADMIN__BIND=127.0.0.1:9090` sets `admin.bind`. For file interpolation, the process environment wins over `.env`.

| Secret reference | Behavior |
| --- | --- |
| `${CF_API_TOKEN}` | Require a value when the feature is enabled. |
| `${VAR:-default}` or `${VAR:default}` | Supply a fallback. |
| `${VAELWAY_ADMIN_TOKEN:?export the admin token}` | Require a value even for a disabled feature. |

Expansion runs once. Literal `$foo` survives; use `$$` to escape a dollar in a string containing `${`. `PUT /api/v1/config` expands only secret fields using the server process environment. `GET` masks credentials as `[REDACTED]`. The marker can preserve a live secret on update or rollback but cannot serve as a new credential.

## Reload or restart

Run `vaelway validate --config vaelway.ucl` before `vaelway config reload`. The latter calls `POST /api/v1/config/reload` on the running server. There is no SIGHUP handler.

| Reload | Restart the process |
| --- | --- |
| Routes, upstreams, TLS material, ACME settings | Listener binds, admin and dashboard settings, authentication, Docker connection, `state_dir`, observability sinks, certificate-store backend |

Vaelway compiles a new router before publishing it with its snapshot and health state. A rejected reload leaves the previous generation serving traffic.
