# Security policy

Ledgink is local-first: books live in your browser (localStorage and
IndexedDB) and in backup files you export. There is no
Ledgink-operated server holding your data; the optional self-host
server stores books only on infrastructure you run.

## Reporting a vulnerability

Please report privately through GitHub Security Advisories on this
repository (Security tab, "Report a vulnerability"). Do not open a
public issue for a security problem, and never include real books,
credentials or personal data in a report.

## Supported versions

The latest `main` is supported. Fixes land there first.

## Threat model

In scope: the browser app, the optional self-host server, encrypted
backup/relay formats, and import parsers (bank statements, journal
CSV, backups). Posted entries are append-only and hash-chained;
tampering with stored entries should be detectable on verification.

Out of scope: a compromised device or browser profile (books stored
locally are readable by anyone with that profile), exported backup
files you choose to share, and third-party services you point the
relay at. The public demo holds synthetic data only; never enter
real books there.
