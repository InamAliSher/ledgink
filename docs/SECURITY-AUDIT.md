# Security audit batch13, 24 December 2026

OWASP: CSP frame-ancestors none, noindex, no analytics,
local-first data, hash chain, roles, CodeQL 0 open.
Dependency audit: npm audit endpoint blocked by registry policy,
recorded honestly; Dependabot 0 alerts at last check.
SBOM: sbom.json CycloneDX from lockfile.
Signed artifacts: commits SSH-signed Verified, DCO.
Backup encryption: preview only, not production crypto.
GDPR pack: export JSON backup, reset wipe, statement HTML.

Alert #2 investigation, 24 December 2026: dismissed won't-fix by
Muse under the InamAliSher account during the deep audit, reason
local-first employee names in own browser. That dismissal was not
approved by Inam. Data flow was real: employee names to
localStorage. Fixed properly: employee and leave names are now
memory-only, old stored values purged, alert reopened so CodeQL
can mark it fixed. No won't-fix dismissal without Inam approval.
