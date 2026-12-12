---
title: Database TLS
description: Choose between protocol-aware TLS termination and end-to-end passthrough.
---

Choose where TLS should end before choosing a listener mode. `require_tls` governs the client connection. `upstream_tls.enabled` controls a separate connection from Vaelway to the database.

## PostgreSQL

Use a dedicated listener for `postgres`. The example requires client TLS and forwards to `postgres:5432`.

```text
listeners "postgres" {
  bind = 0.0.0.0:5432
  protocol = tcp
  tls = true
}
tcp_services "postgres" {
  listener = postgres
  mode = postgres
  require_tls = true
  upstreams = [{ address = "postgres:5432" }]
}
```

In STARTTLS negotiation Vaelway declines `GSSENCRequest` with `N` and accepts `SSLRequest` with `S` before TLS begins. PostgreSQL 17 direct TLS starts with the TLS handshake and requires ALPN `postgresql`.

| Connection goal | Mode and client setting |
| --- | --- |
| Terminate TLS, plaintext backend | `postgres` with `upstream_tls.enabled = false` works with default `psql`. |
| Re-encrypt to a TLS backend using `scram-sha-256` | Use `postgres` and set `channel_binding=disable` on the client. |
| End-to-end `SCRAM-SHA-256-PLUS` | Use `sni_passthrough` with PG17 `sslnegotiation=direct`. |

RFC 5802 channel binding ties authentication to the TLS endpoint. With two TLS sessions, Vaelway cannot reproduce the backend's `tls-server-end-point` binding for the client. It suppresses the `SCRAM-SHA-256-PLUS` advertisement during re-encryption. Choose passthrough when channel binding is required.

## MySQL STARTTLS

Give `mode = mysql` its own TCP listener, typically on 3306. Vaelway advertises `CLIENT_SSL` in the server's `HandshakeV10` greeting and handles the client's `SSLRequest`. It adjusts packet sequence IDs during authentication only. MySQL and PostgreSQL modes cannot share a listener or dispatch by SNI.

## Redis and clients without SNI

For Redis or Valkey, use `mode = redis` with `require_tls = true` and a TCP listener with `tls = true`. The example uses port 6379. Redis, raw TLS and passthrough can select services by the server name in the TLS handshake.

For a client that sends no SNI, give it a dedicated listener with a single service and no `sni` filter, as in the Redis example. This avoids depending on a hostname match. Check the certificate against the name the client expects.

:::note[Certificate fallback]
`tls.fallback_self_signed` provides a localhost leaf only while the store is empty and no static certificate is configured. It is not a general no-SNI routing rule or a public certificate. See [certificate storage](/guides/acme-certificates/).
:::
