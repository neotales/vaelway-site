---
title: Embedding in Rust
description: Hand configuration and certificate ownership to an embedded Vaelway runtime.
---

Use `vaelway_runtime::VaelwayRuntime::start` when your application should own process startup and shutdown. If you only need the Admin API router, `vaelway_admin::build_router` exposes that boundary separately.

## Initialize TLS and logging

Install the rustls ring provider once in the host. Startup also attempts installation, so an already installed provider does not require a second installation.

```rust
let _ = rustls::crypto::ring::default_provider().install_default();
```

The workspace uses `rustls-no-provider` for `reqwest` and a single ring provider. Leave `init_global_logging` at its default `false` when the host owns the tracing subscriber.

## Prepare RuntimeOptions

| Field | Host responsibility |
| --- | --- |
| `initial_config` | Supply the starting configuration, including a writable state location. |
| `extra_providers` | Add configuration providers alongside the built-in sources. |
| `cert_store` | Inject a certificate store, for example an in-memory store for a temporary runtime. |

Pass the options to `VaelwayRuntime::start` and retain the returned runtime. It coordinates provider merging, certificates and listeners. On a configuration update, the proxy publishes the compiled router, snapshot and health state together. A failed compilation leaves the previous generation active.

## Shut down explicitly

Request shutdown on the returned runtime to drain listeners before the host exits. Keep the state directory available until shutdown finishes. Even with an in-memory certificate store, runtime state, the deployment ledger and audit log need filesystem storage.

The [benchmark harness](/guides/benchmarks/) uses this combination for HTTPS: an injected development certificate in memory and a temporary directory under `target/` for state.
