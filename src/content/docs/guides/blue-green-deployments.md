---
title: Blue/green deployments
description: Stage an upstream, test a canary and roll back a deployment or configuration.
---

Start with a service named `api` and a `blue` slot receiving all traffic. Set `VAELWAY_ADMIN_URL` and supply `VAELWAY_ADMIN_TOKEN` for the running server.

## Stage and test green

```sh
vaelway deploy stage api --slot green --upstream api-green:8080 --reason "stage green"
```

New slots on a managed service start at weight zero. To test green before increasing its weight, configure `slot_pinning { header = "X-Vaelway-Slot" cookie = "vaelway_slot" }` on the service, then send `X-Vaelway-Slot: green` or the cookie `vaelway_slot=green`.

## Shift a canary

```sh
vaelway deploy shift api --weight blue=90 --weight green=10 --reason "canary 10%"
```

<div class="weights">
  <label>Blue · 90% <meter min="0" max="100" value="90">90%</meter></label>
  <label>Green · 10% <meter min="0" max="100" value="10">10%</meter></label>
</div>

File weights may total **at most 100**. A live shift must total **exactly 100**. The deployment manager applies its weights after provider discovery, so a container event cannot undo a promotion. When discovery removes an active slot, its last endpoints remain until you move traffic.

:::note[Health gate]
Every increase, including promotion, checks the receiving slot. HTTP `409` with `error.code = health_gate` means the slot is unhealthy, has no healthy upstreams or has an open circuit breaker. Inspect upstream health before retrying. `--force` or JSON `"force": true` bypasses this check.
:::

## Promote and monitor

After checking the canary, run `vaelway deploy promote api --slot green --reason "promote green"`. For automatic rollback, add this block inside the file service:

```text
auto_rollback {
  enabled = true
  watch_window = 60s
  eval_interval = 5s
  error_rate_threshold = 0.05
  min_requests = 20
  consecutive_failures = 5
}
```

After a shift or promotion this policy watches the gaining slot for one minute. Five consecutive failures trigger rollback independently of volume. The 5% error-rate check applies once at least 20 requests have arrived. Look for `deploy.auto_rollback` in the audit log.

## Restore a revision

Inspect `vaelway deploy history --service api`. Use `vaelway deploy rollback api --reason "restore blue"` to reverse a deployment. To restore **the whole configuration**, use `vaelway config rollback <revision_id> --reason "restore previous config"` instead. The immutable ledger lives in `<state_dir>/ledger/`.
