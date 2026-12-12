---
title: Quickstart
description: Install Vaelway, check a route offline, and start the proxy.
---

Start with a local file. You can check which route and slot a request would use before opening a socket.

## Install

Linux, macOS, or Windows Git Bash/MSYS2/Cygwin (Bash 3.2+):

```sh
curl -fsSL https://vaelway.com/install.sh | bash
curl -fsSL https://vaelway.com/install.sh | VAELWAY_VERSION=v0.0.0-alpha.0 bash
curl -fsSL https://vaelway.com/install.sh | bash -s -- --version v0.0.0-alpha.0 --install-dir "$HOME/.vael"
```

Set environment variables on **Bash**, not only on curl: the left side of a pipeline does not configure the installer on the right.

Windows PowerShell 5.1+, or PowerShell 7+ on Windows/Linux/macOS:

```powershell
irm https://vaelway.com/install.ps1 | iex
$env:VAELWAY_VERSION="v0.0.0-alpha.0"; irm https://vaelway.com/install.ps1 | iex
& ([scriptblock]::Create((irm https://vaelway.com/install.ps1))) -Version v0.0.0-alpha.0 -InstallDir "$HOME/.vael"
```

A downloaded local copy also accepts parameters: `./install.ps1 -Version v0.0.0-alpha.0 -InstallDir "$HOME/.vael"`.
See the [installer options and environment variables](/reference/cli/#installer-options) for all overrides.

The installers use `~/.vael` by default. Add its `bin` directory to your PATH when prompted; Unix profiles are never edited. PowerShell updates Windows user Path unless disabled.
Downloads verify `SHA256SUMS` before extraction; checksums detect corruption, not independently signed releases. Installation requires published release assets.

Release targets: `x86_64-unknown-linux-gnu`, `aarch64-unknown-linux-gnu`, `aarch64-apple-darwin`, and `x86_64-pc-windows-msvc`.
Bash requires curl, tar, standard Unix utilities, and sha256sum or shasum; Windows Bash shells also require unzip with zipinfo support.

## Build from source

From the [Vaelway workspace](https://github.com/neotales/vaelway), use Rust 1.100 with the locked dependencies already cached. The examples below use a Unix shell.

```sh
cargo build --release --offline --locked --bin vaelway
install -Dm755 target/release/vaelway "$HOME/.local/bin/vaelway"
export PATH="$HOME/.local/bin:$PATH"
```

To work directly from the checkout, substitute `cargo run --offline --locked --bin vaelway --` for `vaelway` below.

## Check the first request

In a new directory, generate the starter file and inspect its listeners, upstreams and credentials.

```sh
vaelway init --format ucl -o vaelway.ucl
vaelway validate --config vaelway.ucl --json
vaelway explain --config vaelway.ucl --host localhost --path / --method GET --json
```

`validate` checks the merged configuration. Exit code `2` means the configuration or command line is invalid. `explain` tests selection without contacting the backend. Repeat it with the host and path your clients will send.

## Start the proxy

```sh
vaelway serve --config vaelway.ucl
```

Point the configured upstream at a running application before testing live traffic. When enabled, the Admin API defaults to `http://127.0.0.1:9090`; the embedded dashboard lives at `/ui`. Set up [authentication](/guides/admin-dashboard-auth/) before exposing it.

:::tip[Local HTTPS]
Add `--with-dev-ca` to `init` to create a development CA in `state_dir/certs`. Keep trust in this CA on the development machine.
:::

## Run with Docker

For a containerized proxy, use an image containing your built binary. This example assumes `/usr/local/bin/vaelway`, a config using `/var/lib/vaelway` for state, and an HTTP listener on container port 80. Substitute your own image name.

```sh
docker run --rm -p 127.0.0.1:8080:80 \
  -v "$PWD/vaelway.ucl:/etc/vaelway/vaelway.ucl:ro" \
  -v vaelway-state:/var/lib/vaelway \
  --entrypoint /usr/local/bin/vaelway "$IMAGE" \
  serve --config /etc/vaelway/vaelway.ucl
```

Running in Docker and [discovering containers by label](/guides/docker-labels/) are independent. Discovery needs a reachable Docker endpoint and network access to the selected upstreams.

## Run under systemd

For a system installation, put the binary at `/usr/local/bin/vaelway` and the validated file at `/etc/vaelway/vaelway.ucl`. Give the service account read access to the configuration and write access to the state and log directories. For example, with unprivileged listener ports and an existing `vaelway` user, save this as `/etc/systemd/system/vaelway.service`:

```ini
[Unit]
Description=Vaelway reverse proxy
After=network.target

[Service]
User=vaelway
StateDirectory=vaelway
WorkingDirectory=/var/lib/vaelway
ExecStart=/usr/local/bin/vaelway serve --config /etc/vaelway/vaelway.ucl
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

Supply any required environment variables to the service, then run `sudo systemctl daemon-reload` and `sudo systemctl enable --now vaelway`. Use `journalctl -u vaelway` to inspect startup. See [which settings require a restart](/guides/configuration/#reload-or-restart).
