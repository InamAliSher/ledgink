# Release process

Ledgink has not published a release yet. When the maintainer cuts
the first one, the process is:

1. Update [CHANGELOG.md](../CHANGELOG.md): move Unreleased entries
   under the new version with the release date.
2. Bump `version` in `package.json` to match.
3. Run the full check suite (`npm run verify:ci`, screens, keyboard).
4. Create a signed, annotated tag (`git tag -s vX.Y.Z`) and push it.
5. Publish a GitHub Release from the tag with the changelog section
   as the notes.
6. Attach to the release: a source archive checksum file
   (`SHA256SUMS`), and an SBOM generated at release time from the
   lockfile (Syft or CycloneDX tooling), not a stale committed copy.
7. Build provenance is attested in the release workflow with
   GitHub artifact attestations where available.

Releases are maintainer-published; there is no automatic release on
merge. Security fixes are described in the release notes.
