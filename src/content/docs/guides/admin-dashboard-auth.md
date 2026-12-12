---
title: Dashboard & Admin API
description: Manage local accounts, configure Vaelspire forwarding and handle conditional updates.
---

The dashboard at `/ui` ships in the proxy binary. Keep the Admin API on loopback where possible and serve the dashboard over HTTPS in production. A non-loopback bind needs authentication unless explicitly configured for insecure access.

## Create a local account

Run these commands against the server's file. The server does not need to be running.

```sh
vaelway auth set-user alice --config vaelway.ucl
vaelway auth list-users --config vaelway.ucl
```

`set-user` prompts twice on a Unix terminal. For automation choose one of `--password-file PATH`, `--password-env VAR`, `--password-stdin` or `--generate`. A generated 24-character password appears once. There is no plaintext `--password` flag.

`admin.users` stores `username`, Argon2id PHC `password_hash` and optional `roles` without a database. Names are case-insensitively unique: 1–128 printable ASCII characters excluding whitespace and colons. Use `vaelway auth hash-password --password-stdin` to produce a PHC value for a secret manager. Other account commands never print hashes.

:::note[Restart after edits]
Accounts, sessions and proxy trust are startup-only. Restart to apply changes. A new user defaults to `admin`; omitting `--roles` preserves existing roles. Roles are session metadata and do not limit Admin API permissions.
:::

## Sessions and CSRF

`GET /api/v1/auth/me` reports the actor and enabled methods. `POST /api/v1/auth/login` accepts JSON fields `username` and `password`, sets `vaelway_session` and returns the actor and expiry. Ten attempts per direct peer in 60 seconds count, including successes. Further attempts return `429`.

Stateless HMAC-SHA256 signatures bind the session to current credentials. Changing a password invalidates old sessions once applied. `admin.session_ttl` defaults to `8h` and accepts `60s` through `30d`. Set a persistent random `admin.session_secret` of at least 16 bytes to retain unexpired sessions across restarts. Otherwise startup generates a new key.

Cookies use `HttpOnly`, `SameSite=Strict` and `Path=/`. HTTPS or trusted HTTPS forwarding sets `Secure`. `POST /api/v1/auth/logout` clears the cookie and records a process-local revocation. Revocations do not replicate or survive restart. A full table of 4,096 active revocations makes logout return `503`.

Cookie and trusted-proxy mutations (`POST`, `PUT`, `PATCH`, `DELETE`), including logout, require a nonempty `X-Vaelway-Requested-With` header. The dashboard sends `dashboard`. If present, `Sec-Fetch-Site` must be `same-origin` or `none`.

## Forward identity from Vaelspire

1. Enable `admin.trusted_proxy.enabled`. List direct peer networks in `trusted_cidrs`; `/0` is forbidden. Forwarded client IPs never establish trust.
2. Have the proxy strip incoming identity headers and set its own `user_header` (default `X-Forwarded-User`).
3. Optionally configure `groups_header` and `required_groups`. At least one required group must match. Pair `shared_secret_header` with `shared_secret` if using a shared secret.

Bearer/API key credentials take precedence over cookies, then trusted identity, then permitted anonymous access. An invalid higher-priority credential fails the request. Local accounts or enabled proxy auth close anonymous API and metrics access even on loopback.

## Conditional resource updates

Use `vaelway schema --kind openapi` for the OpenAPI 3.1 contract. The API supports per-resource CRUD for routes, services and TCP services. To update one route without overwriting a concurrent edit:

1. Read `GET /api/v1/routes/api`. Keep the response's `ETag` and edit the route locally.
2. Send the edited route to `PUT /api/v1/routes/api` with the original tag in `If-Match`, including its quotes.
3. On `412 Precondition Failed`, read the resource again and reconcile changes before submitting a new update.

`GET /api/v1/config` redacts secrets. A redacted PUT or rollback preserves live account hashes by case-insensitive username. Login and logout events enter the audit chain without passwords or tokens.
