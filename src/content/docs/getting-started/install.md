---
title: Installation
description: Install Vaelway with Bash or PowerShell, configure installer environment variables, or use containers, release archives and source builds.
---

## Install with one command

Bash 3.2+ on Linux, macOS, or Windows Git Bash/MSYS2/Cygwin:

```sh
curl -fsSL https://vaelway.com/install.sh | bash
```

Windows PowerShell 5.1+, or PowerShell 7+ on Windows/Linux/macOS:

```powershell
irm https://vaelway.com/install.ps1 | iex
```

Installation requires published release assets and write access to the installation directory. Bash needs curl, tar, standard Unix utilities, and `sha256sum` or `shasum`; Windows Bash shells also need unzip with zipinfo support. PowerShell uses .NET for downloads and ZIP extraction; on Unix it also needs `uname`, tar, chmod and mv.

The default prefix is `~/.vael`. After installation, follow any PATH instructions, run `vaelway --version`, and continue with the [quickstart](/getting-started/quickstart/).

## Environment Variables

**CLI flags / PowerShell parameters override environment variables; environment variables override defaults.** These options belong to the installer, not the `vaelway` binary.

| Environment variable               | Bash flag             | PowerShell parameter | Default                                                 | Notes                                                                                                                                                                  |
|------------------------------------|-----------------------|----------------------|---------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `VAELWAY_VERSION`                  | `-v`, `--version`     | `-Version`           | Resolve remote `latest.txt`                             | Pin a release tag such as `v0.0.0-alpha.1`; skips pointer lookup.                                                                                                      |
| `VAELWAY_INSTALL_DIR`              | `-d`, `--install-dir` | `-InstallDir`        | `VAEL_INSTALL_DIR`, then `~/.vael`                      | Installation prefix, not the `bin` directory.                                                                                                                          |
| `VAEL_INSTALL_DIR`                 | `-d`, `--install-dir` | `-InstallDir`        | `~/.vael`                                               | Fallback only when `VAELWAY_INSTALL_DIR` is unset.                                                                                                                     |
| `VAELWAY_NO_MODIFY_PATH`           | `--no-modify-path`    | `-NoModifyPath`      | false                                                   | Suppresses the Unix PATH hint; in PowerShell on Windows, disables user Path updates.                                                                                   |
| `VAELWAY_RELEASE_BASE`             | `--release-base`      | `-ReleaseBase`       | `https://github.com/vaelworks/vaelway/releases/download` | Base URL; the installer appends `/TAG/SHA256SUMS` and `/TAG/ARCHIVE`.                                                                                                  |
| `VAELWAY_LATEST_URL`               | `--latest-url`        | `-LatestUrl`         | Unset: use the two default pointer URLs below           | A nonempty override replaces both URLs, with no default fallback.                                                                                                      |
| `VAELWAY_TARGET`                   | `--target`            | `-Target`            | Detected release target                                 | Accepts the ten normalized slugs below and their Rust target triple aliases. The installed binary is executed for verification, so it must run on the host.            |
| `VAELWAY_LIBC`                     | `--libc`              | `-Libc`              | Detected Linux libc                                     | `gnu` or `musl`; Linux only, with automatic Alpine/musl detection. An explicit target takes precedence.                                                                |
| `VAELWAY_QUIET`                    | `-q`, `--quiet`       | `-Quiet`             | false                                                   | Suppresses installer logs and Unix PATH hints, not failures or Windows Path updates.                                                                                   |
| `VAELWAY_ALLOW_INSECURE_LOCALHOST` | —                     | —                    | Disabled                                                | **Local mock tests only:** exactly `1` permits HTTP URLs with the exact `localhost` or `127.0.0.1` authority, optionally with a port. Never use for release downloads. |

The boolean environment variables `VAELWAY_NO_MODIFY_PATH` and `VAELWAY_QUIET` accept exactly `1`, `true`, or `yes` (case-sensitive); other values are false. Bash flags only enable these switches. PowerShell can explicitly override a true environment value with `-Quiet:$false` or `-NoModifyPath:$false`.

Leave unused overrides unset rather than empty: Bash rejects empty install directories and release bases, while PowerShell restores their defaults. An empty version triggers pointer lookup in both scripts; an empty target triggers detection.

Use Bash `-h` / `--help` or PowerShell `-Help` to show installer usage.

### Environment variable examples

Put variables on the **Bash side of the pipe**, not on curl. This prefix requires appropriate write permissions:

```sh
curl -fsSL https://vaelway.com/install.sh | VAELWAY_VERSION=v0.0.0-alpha.1 VAELWAY_INSTALL_DIR=/opt/vael bash
```

In PowerShell, set process environment variables before invoking the installer:

```powershell
$env:VAELWAY_VERSION="v0.0.0-alpha.1"; $env:VAELWAY_INSTALL_DIR="C:\tools\vael"; irm https://vaelway.com/install.ps1 | iex
```

The Windows path above is for Windows; on Linux/macOS use a Unix path such as `"$HOME/.vael"`. PowerShell environment assignments remain set for the session until removed or changed.

### CLI flag and parameter examples

Pass Bash flags after `bash -s --`:

```sh
curl -fsSL https://vaelway.com/install.sh | bash -s -- \
  --version v0.0.0-alpha.1 --install-dir "$HOME/.vael" --no-modify-path
```

Use a script block to pass PowerShell parameters to the downloaded script:

```powershell
& ([scriptblock]::Create((irm https://vaelway.com/install.ps1))) -Version v0.0.0-alpha.1 -InstallDir "$HOME/.vael" -NoModifyPath
```

A downloaded local copy accepts the same options: `bash ./install.sh --version v0.0.0-alpha.1` or `./install.ps1 -Version v0.0.0-alpha.1`.

## Supported release targets

| Platform                                          | Target             | Archive   |
|---------------------------------------------------|--------------------|-----------|
| Linux x86-64 (GNU libc)                           | `linux-amd64`      | `.tar.gz` |
| Linux ARM64 (GNU libc)                            | `linux-arm64`      | `.tar.gz` |
| Linux ARM32 / ARMv7 hard-float (GNU libc)         | `linux-arm32`      | `.tar.gz` |
| Linux x86-64 (musl)                               | `linux-amd64-musl` | `.tar.gz` |
| Linux ARM64 (musl)                                | `linux-arm64-musl` | `.tar.gz` |
| Linux ARM32 / ARMv7 hard-float (musl, static-PIE) | `linux-arm32-musl` | `.tar.gz` |
| macOS Intel                                       | `macos-amd64`      | `.tar.gz` |
| macOS Apple Silicon                               | `macos-arm64`      | `.tar.gz` |
| Windows x86-64                                    | `windows-amd64`    | `.zip`    |
| Windows ARM64                                     | `windows-arm64`    | `.zip`    |

Both scripts detect the OS and architecture and recognize Apple Silicon running under Rosetta. On Linux, they select musl when `/etc/alpine-release` exists or `ldd --version` reports musl; otherwise they select GNU libc. Override detection with `VAELWAY_LIBC=gnu` or `VAELWAY_LIBC=musl` (`--libc` / `-Libc`).

`linux-arm32` and `linux-arm32-musl` target ARMv7 hard-float (`armv7l`), including Raspberry Pi 2/3/4/5 running 32-bit Linux and Docker `linux/arm/v7`, not ARMv6 Pi Zero/Pi 1. Both `install.sh` and `install.ps1` auto-detect `armv7l` / 32-bit Raspberry Pi OS and accept normalized slugs and Rust triple aliases.

`VAELWAY_TARGET` also accepts Rust triple aliases: `x86_64-unknown-linux-gnu`, `aarch64-unknown-linux-gnu`, `armv7-unknown-linux-gnueabihf`, `x86_64-unknown-linux-musl`, `aarch64-unknown-linux-musl`, `armv7-unknown-linux-musleabihf`, `x86_64-apple-darwin`, `aarch64-apple-darwin`, `x86_64-pc-windows-msvc`, and `aarch64-pc-windows-msvc`. These are normalized to the corresponding slugs above before downloading; an explicit target overrides libc detection and selection.

## Version lookup and downloads

Without a pinned version, the installer reads [https://vaelway.com/latest.txt](https://vaelway.com/latest.txt), then falls back to [GitHub raw on `dev`](https://raw.githubusercontent.com/vaelworks/vaelway/dev/latest.txt) if the pointer is unavailable or invalid. Bash aborts on a NUL-containing pointer rather than falling back. A pointer is limited to 128 bytes and must contain a valid `v`-prefixed release tag, at most 80 characters, such as `v0.0.0-alpha.1`; build metadata (`+...`) is not accepted.

`VAELWAY_LATEST_URL` replaces that lookup list. `VAELWAY_VERSION` bypasses lookup entirely. Changing the pointer URL does not change the release base URL.

Archives are named `vaelway-TAG-TARGET.tar.gz` (Unix) or `vaelway-TAG-TARGET.zip` (Windows), using normalized target slugs. For example:

```text
https://github.com/vaelworks/vaelway/releases/download/v0.0.0-alpha.1/vaelway-v0.0.0-alpha.1-linux-amd64.tar.gz
https://github.com/vaelworks/vaelway/releases/download/v0.0.0-alpha.1/vaelway-v0.0.0-alpha.1-linux-amd64-musl.tar.gz
https://github.com/vaelworks/vaelway/releases/download/v0.0.0-alpha.1/vaelway-v0.0.0-alpha.1-windows-arm64.zip
```

### Checksum and archive verification

- Downloads require HTTPS with TLS 1.2 or newer, allow at most five redirects without HTTPS downgrade, and use a 300-second request timeout. The loopback HTTP exception is only for local tests; Bash follows no HTTP redirects, while PowerShell permits only same-authority HTTP redirects.
- The installer downloads `SHA256SUMS` (at most 1 MiB) and the archive (at most 256 MiB). It requires exactly one matching SHA-256 entry and verifies the archive **before extraction**.
- Archive validation accepts only the expected bundle directory, binary, `LICENSE.md`, and optional `README.md`, `CHANGELOG.md`, `examples/`, `examples/vaelway.ucl`, and `examples/vaelway.toml`. It rejects unexpected paths, duplicate entries, links, special file types, inconsistent listings/types, more than eight entries, and expanded content over 256 MiB.
- Install paths cannot traverse symlinks (or PowerShell reparse points), and the filesystem root cannot be the prefix. Files are replaced individually using temporary files; this is not a transactional update of the entire installation.
- The installer runs the installed binary's `--version` and checks it matches the selected release. Temporary downloads are cleaned up on exit.

Checksums detect corruption; they are **not independent release signatures**, because the archive and checksum file come from the same release source.

## Installed files and PATH

Only these files are installed or replaced; sibling tools under the shared prefix are preserved:

```text
~/.vael/
  bin/vaelway
  share/vaelway/LICENSE.md
```

On Windows, the binary is `bin/vaelway.exe`. Archive documentation and examples are not installed. Unix binary and license modes are `0755` and `0644`, respectively.

- **Unix (either script):** never edits shell profiles or updates the current PATH. If needed, prints a PATH command unless quiet or no-modify-path is enabled. For the default prefix, run `export PATH="$HOME/.vael/bin:$PATH"` in Bash; persist it in your own shell configuration if desired.
- **Windows PowerShell:** adds the bin directory to **HKCU `Environment\Path`** and the current PowerShell process PATH unless `-NoModifyPath` or its environment equivalent is enabled. Preserves existing user Path entries and registry string type, avoids an equivalent user entry, and attempts to notify other applications. Quiet mode does not disable this.
- **Windows Bash (Git Bash/MSYS2/Cygwin):** never changes the registry or shell profiles; prints a Bash PATH hint under the same conditions as Unix.

## Alternative installation methods

### Container image

The `v0.0.0-alpha.1` image supports all three architectures: `linux/amd64`, `linux/arm64`, and `linux/arm/v7`:

```sh
docker pull ghcr.io/neotales/vaelway:v0.0.0-alpha.1
```

Note that `v0.0.0-alpha.1` was published under `ghcr.io/neotales/vaelway` before the `vaelworks` organization transfer, while future releases (`v0.1.0+`) publish to `ghcr.io/vaelworks/vaelway`.

Mount your configuration and writable state when running the proxy. See the [Docker quickstart](/getting-started/quickstart/#run-with-docker) for the configuration and volume pattern.

### Manual archive download

Download your target's archive and `SHA256SUMS` from the [release](https://github.com/vaelworks/vaelway/releases/tag/v0.0.0-alpha.1). For Linux x86-64, in an empty working directory:

```sh
version=v0.0.0-alpha.1
target=linux-amd64
bundle="vaelway-$version-$target"
asset="$bundle.tar.gz"
base="https://github.com/vaelworks/vaelway/releases/download/$version"
curl -fsSL "$base/$asset" -o "$asset"
curl -fsSL "$base/SHA256SUMS" -o SHA256SUMS
awk -v name="$asset" '$2 == name { print }' SHA256SUMS > selected.sha256
test "$(wc -l < selected.sha256)" -eq 1 &&
  sha256sum -c selected.sha256 &&
  tar -xzf "$asset" &&
  install -Dm755 "$bundle/vaelway" "$HOME/.vael/bin/vaelway" &&
  install -Dm644 "$bundle/LICENSE.md" "$HOME/.vael/share/vaelway/LICENSE.md"
```

For Linux musl, use `target=linux-amd64-musl` (or `linux-arm64-musl` for ARM64, `linux-arm32-musl` for ARMv7 hard-float). For ARMv7 GNU libc, use `linux-arm32`. On macOS use `macos-amd64` for Intel or `macos-arm64` for Apple Silicon, `shasum -a 256 -c selected.sha256` instead of `sha256sum`, and `mkdir -p` plus `install` without `-D`. On Windows download the matching `.zip` (for example, `vaelway-v0.0.0-alpha.1-windows-arm64.zip`), compare `(Get-FileHash .\ARCHIVE.zip -Algorithm SHA256).Hash` with its exact entry in `SHA256SUMS`, then extract and copy `vaelway.exe` and `LICENSE.md` into the layout above. Configure PATH yourself.

Manual extraction does not perform the installers' archive allowlist checks; inspect the archive paths and types before extracting, or use an installer for those checks.

### Build from source

Use Rust **1.100** and the [Vaelway workspace](https://github.com/vaelworks/vaelway):

```sh
git clone --branch v0.0.0-alpha.1 https://github.com/vaelworks/vaelway.git
cd vaelway
cargo build --release --locked --bin vaelway
install -Dm755 target/release/vaelway "$HOME/.local/bin/vaelway"
export PATH="$HOME/.local/bin:$PATH"
```

The copy/PATH commands above use a Linux shell; adjust them for macOS or Windows (`target/release/vaelway.exe`). Add `--offline` to Cargo only when the locked dependencies are already cached. To run directly from the checkout, use `cargo run --locked --bin vaelway --` in place of `vaelway` in the [quickstart](/getting-started/quickstart/).
