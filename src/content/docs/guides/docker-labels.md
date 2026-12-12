---
title: Docker labels
description: Discover container routes and TCP services from live Docker events.
---

Enable discovery in the proxy configuration. This UCL fragment uses the local Docker socket and requires each container to opt in.

```text
docker {
  enabled = true
  endpoint = "unix:///var/run/docker.sock"
  label_prefix = "vaelway"
  exposed_by_default = false
  poll_fallback_interval = 30s
}
```

An absent daemon degrades discovery while the proxy keeps running. Vaelway skips invalid containers. Restart after changing the Docker connection.

## HTTP routes and slots

Add these Compose labels to an application container:

```yaml
labels:
  vaelway.enable: "true"
  vaelway.service: api
  vaelway.slot: blue
  vaelway.weight: "100"
  vaelway.port: "8080"
  vaelway.protocol: http1
  vaelway.host: api.example.com
  vaelway.path: "/api/{*rest}"
  vaelway.strip_prefix: /api
  vaelway.healthcheck.path: /healthz
  vaelway.healthcheck.interval: 10s
```

The default service name is the container name; the default slot is `default`. Slot weights range from 0 to 100. `vaelway.network` selects the network used to find the container IP.

| Suffix after `vaelway.` | Values or use |
| --- | --- |
| `protocol` | `http1`, `h2c`, `grpc`, `https` |
| `lb` | `round_robin`, `weighted`, `least_conn`, `ip_hash` |
| `host`, `hosts` | Exact name, `*` or `*.example.com` |
| `path`, `paths`, `methods` | Paths start with `/`; restrict HTTP methods as needed |
| `priority`, `http.<route>.<field>` | Higher priority wins; add another named route |
| `tls`, `acme`, `websocket` | TLS hint, add hosts to ACME domains, allow upgrade |
| `ratelimit.per_second`, `max_body` | Also `per_minute`, `per_hour`, `per_day`; body sizes such as `64kib` |

:::note[Replacement changes policy]
File entries have priority 100, Docker 200 and admin 300. A Docker entry replaces the entire named route, service or TCP service. A same-name file service loses its breaker, pinning and automatic rollback settings. Deployment weights still apply after discovery.
:::

## TCP and databases

Create the TCP listener in the proxy first. A TCP-only container does not create an HTTP service. This example connects the `postgres` listener to a database container and verifies the upstream with a CA file readable by Vaelway.

```yaml
labels:
  vaelway.enable: "true"
  vaelway.tcp.listener: postgres
  vaelway.tcp.mode: postgres
  vaelway.tcp.port: "5432"
  vaelway.tcp.require_tls: "true"
  vaelway.tcp.upstream_tls: "true"
  vaelway.tcp.upstream_tls.server_name: db.example.com
  vaelway.tcp.upstream_tls.ca_pem: /etc/vaelway/db-ca.pem
```

Use `tcp` for plain TCP, `mysql` for MySQL STARTTLS, or `redis` for Redis/Valkey TLS. Only `raw_tls`, `redis` and `sni_passthrough` accept `vaelway.tcp.sni` patterns. Use `vaelway.tcp.<name>.<field>` for several named services on one container.

`vaelway.tcp.upstream_tls.postgres_direct` selects direct PostgreSQL TLS on the backend leg. `vaelway.tcp.upstream_tls.insecure_skip_verify` disables certificate verification; leave it off for verified connections. Unknown upstream TLS fields are rejected. Review [channel binding](/guides/database-tls/) before enabling re-encryption.
