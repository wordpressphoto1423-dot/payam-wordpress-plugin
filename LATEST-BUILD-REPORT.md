# Latest installable development snapshot

Package: `releases/nashrino-0.2.0-dev-latest.zip`.
Version **0.2.0-dev**; `latest` is the snapshot label, not a new semantic plugin version.
Size **830,288 bytes**, **63 files**. SHA256:
`9c2979b4f55c82ebe28f0c89b3106c8a5773c699d43e3d11192221502d117d5e`.

Built from current source, NOT the old ZIP. All current includes/assets/languages/bootstrap verified byte-for-byte, including credential changes, adapter fixes, connection/delivery diagnostics and queue receipts. ZIP excludes tests, browser images/logs/JSON fixtures, Git, local configs/credentials/caches and tooling. It includes local fonts, translations, all runtime modules and Persian/English installation/configuration guides plus the GAS deployment script. No external vendor/runtime installation step exists beyond the documented WordPress/PHP/database requirements.

## Verification against this exact archive

-29plugin/test PHP files syntax-checked; production includes/bootstrap/uninstall all included in lint run. JS runtime and GAS script syntax passed.159isolated tests/runtime on PHP8.1/8.5 and10offlineGAS cases passed before packaging.
- `unzip -t` and Python ZIP CRC/path/header checks passed. Single root `nashrino/`, bootstrap `nashrino/nashrino.php`, declaredPHP8.1+/WP6.5+, version0.2.0-dev.
- **Real WordPress Plugin_Upgrader installed this exact ZIP** into a real extracted directory in a marked disposable WP6.9 installation. Plugin activated; repeated migration retained all seven table snapshots and proxy/schema values. Comparison confirmed every installed file equals the archive bytes.
-69distinct actualWP/SQLite scenarios/runtime PHP8.1/8.5 passed against the installed ZIP. Additive schema1→2 preservation is tested at the schema boundary, not an old-ZIP installer upgrade.
- Actual Chromium opened all13admin pages from the installed package: HTTP200, main page headings, localCSS/JS/WOFF2 requests200, font readiness/check, no pageerror. All font files are also present in byte comparison; the browser did not load every font weight.
- Actual Chromium recipient edit/reopen/removal workflow (9checks) passed against the installed ZIP using dummy offline tokens. Ciphertext behavior also covered by isolated/actualWP tests. Token-format validation is not proof of provider authentication. No platform is predeclared connected.

## Harness failures and limits

The first installer attempt loaded symlinked source and then extracted package in one PHP process, causing duplicate-class declarations. The harness was corrected to deactivate/snapshot in one process and install in a fresh process; plugin code was not changed. A schema-option PHP type comparison was corrected to compare schema version numerically. The first post-page browser credential run timed out due to redirect interception and WASM server degradation; after fixing the harness to retain redirects and restarting the disposable server, the credential workflow passed. These were not silently counted as successful attempts.

The exact ZIP was installed through WordPress's installer API, not the browser Upload Plugin form. Its structure/header are suitable for that form. All browser requests used serialized local HTTP due to known PHP-WASM server instability; this is not a production server/load test. Native MySQL/MariaDB worker behavior, realWooCommerce/HPOS and actual provider/proxy/GAS service delivery remain unverified. Eitaayar/Rubika media, productCSV and attribution, exact-supplied Jalali picker and prior parity gaps remain incomplete. Font redistribution rights still require confirmation. **Development/staging only; NOT final/production-ready.**

Installation: back up database/files/WordPress salts; WordPress → Plugins → Add Plugin → Upload Plugin → choose `nashrino-0.2.0-dev-latest.zip` → Install Now → Activate. For existing installation, use replace/update after backup; preserve salts for encrypted credentials. Read `nashrino/docs/INSTALL-LATEST-DEVELOPMENT.md` and `nashrino/KNOWN-LIMITATIONS.md` inside the package before use. Configure actual authorized credentials securely and run separate connection/test-message actions.
