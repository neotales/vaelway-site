---
title: ACME & certificates
description: Choose an ACME challenge, configure DNS providers and protect private keys.
---

Set `acme.challenge` to `http-01` for HTTP validation, `tls-alpn-01` for validation during TLS negotiation, or `dns-01` for DNS TXT validation. The example HTTP listener serves HTTP-01 before redirecting to HTTPS.

## Request a wildcard certificate

Replace both domains and the contact address, supply `CF_API_TOKEN` in the server environment and review the CA terms before enabling this UCL block.

```text
acme {
  enabled = true
  directory_url = "https://acme-v02.api.letsencrypt.org/directory"
  email = "ops@example.com"
  agree_tos = true
  challenge = "dns-01"
  domains = ["*.example.com", "example.com"]
  renew_before_days = 30
  check_interval = 6h
  dns {
    provider = cloudflare
    api_token = "${CF_API_TOKEN}"
    propagation_delay = 5s
    ttl = 60
  }
}
```

`propagation_delay` and `ttl` sit alongside the provider fields. Their defaults are five seconds and 60 seconds respectively. `vaelway doctor` checks the DNS configuration shape and service-account file readability. It does not test provider permissions.

## DNS-01 provider fields

Use one `acme.dns` block. When switching providers, send new credentials: a redacted value can only restore a secret from the same provider type.

| Provider tag | Required fields | Selection notes |
| --- | --- | --- |
| `cloudflare` | `api_token` | Optional `zone_id`; otherwise discovers a parent zone. |
| `porkbun` | `api_key`, `secret_api_key` | Defaults to the last two labels. Set `zone` for suffixes like `co.uk`. Minimum TTL is 600 seconds. |
| `route53` | `access_key_id`, `secret_access_key` | Optional `session_token`, `hosted_zone_id`, `region` (default `us-east-1`). |
| `azure_dns` | `subscription_id`, `resource_group`, `zone_name` and either `access_token` or all of `tenant_id`, `client_id`, `client_secret` | Alias `azure`. |
| `google_cloud_dns` | `project`, `managed_zone` and one of `access_token`, `service_account_json`, `service_account_file` | Aliases `gcp`, `google_dns`, `gcp_dns`. |

Azure and Google static bearer tokens do not refresh. Client credentials and service accounts use cached tokens with an expiry margin. Issuance waits for cleanup even on cancellation, but an abrupt process kill can leave `_acme-challenge` TXT records.

For ZeroSSL, Google Trust Services or Sectigo, supply `acme.eab_kid` and a base64url HMAC key in `acme.eab_hmac_key` for external account binding. Let's Encrypt does not require EAB.

## Local development and storage

`vaelway init --with-dev-ca` creates a local development CA under `state_dir/certs`. Limit its trust to the development machine. For persistent storage, the filesystem store writes private keys atomically with mode `0600`. To enable age encryption, adapt this fragment with your recipient and identity file:

```text
tls {
  store {
    type = file
    dir = "/var/lib/vaelway/certs"
    age_encrypt = true
    age_recipient = "age1..."
    age_identity_file = "/var/lib/vaelway/age-identity.txt"
  }
}
```

The alpha supports `file` and `memory` stores. `VaelguardStore` is a stub. Changing the store backend requires a restart; TLS material and ACME settings can reload.
