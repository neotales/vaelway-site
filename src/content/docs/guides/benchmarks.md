---
title: Benchmarks
description: Reproduce loopback measurements and compare release builds with vaelway-bench.
---

`vaelway-bench` runs on demand from the Vaelway workspace root. Performance workloads are outside the default CI run. Use release builds and compare on the same idle machine with matching compiler, build flags, concurrency and duration.

## Micro and loopback tests

```sh
cargo run --release --offline --locked -p vaelway-bench -- micro \
  --iterations 5000 --warmup 100 --output target/micro.json --markdown
cargo run --release --offline --locked -p vaelway-bench -- load \
  --scenario all --concurrency 32 --duration 5 --warmup 1 --markdown
```

`micro` times parsing, normalization, host matching, router compilation and lookup, and Prometheus rendering. Warmup counts iterations here and seconds for load tests.

Select `l7-http1` for direct and proxied requests, `l7-h2` for multiplexed HTTPS, `l7-stream` for a 4 MiB upload and 16 MiB download, or `l7-reload` for snapshot changes every 50 ms. `l4-tcp` and `l4-tls` measure bidirectional echo. `l4-pg` measures fresh TLS handshakes plus a mock-backend round trip.

## External targets

Only measure a service you own or have explicit permission to test.

```sh
cargo run --release --offline --locked -p vaelway-bench -- external \
  --url https://your-authorized-host.example/health \
  --host your-route.example --concurrency 4 --duration 10
```

`external` uses HTTP/1.1 and requires successful responses. `--host` changes HTTP Host, while TLS SNI and verification use the URL hostname. It ignores ambient proxies and does not follow redirects.

## Compare reports

```sh
cargo run --release --offline --locked -p vaelway-bench -- all \
  --duration 3 --concurrency 32 --output target/current.json --markdown
cargo run --release --offline --locked -p vaelway-bench -- compare \
  --baseline benchmarks/baseline.json --current target/current.json \
  --max-regression-pct 15
```

A throughput drop or p99 increase **greater than** 15% fails this comparison. Missing baseline scenarios, empty runs and failed load samples also fail. New scenarios are allowed.

## Perf Pass #1

`TCP_NODELAY` and reuse of upstream pools and TLS acceptors per generation accompanied these loopback results:

| Scenario | Before (ops/s) | After (ops/s) |
| --- | ---: | ---: |
| HTTP/1 proxy | 769.31 | 55,424.07 |
| HTTPS HTTP/2 proxy | 1,825.10 | 49,310.69 |
| PostgreSQL TLS | 736.34 | 3,988.31 |

The roughly 72× HTTP/1 change belongs to this workload. The [recorded baseline](https://github.com/vaelworks/vaelway/blob/dev/benchmarks/BASELINE.md) used eight logical CPUs on Linux x86-64, concurrency 32, one second of warmup and three measured seconds on a non-isolated machine. L4 TLS and path normalization both exceeded the 15% p99 regression threshold.

Latencies include scheduling and full body transfer. The closed-loop tester does not correct coordinated omission. MiB/s counts application payload; Linux peak RSS covers the whole process lifetime. Repeat longer runs before drawing conclusions.
