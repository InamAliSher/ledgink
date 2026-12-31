// SPDX-License-Identifier: Apache-2.0
// Release readiness dry-run: builds SBOM, checksums and an unsigned
// provenance statement into release-dry-run/ (gitignored). It never
// tags, publishes or uploads anything.
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const out = "release-dry-run";
mkdirSync(out, { recursive: true });
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
const commit = execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();

const components = Object.entries(lock.packages ?? {})
  .filter(([path]) => path.startsWith("node_modules/"))
  .map(([path, meta]) => ({
    type: "library",
    name: path.replace("node_modules/", ""),
    version: meta.version ?? "unknown",
    ...(meta.license ? { licenses: [{ license: { id: meta.license } }] } : {}),
    ...(meta.integrity ? { hashes: [{ alg: "SHA-512", content: meta.integrity }] } : {}),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));
const sbom = {
  bomFormat: "CycloneDX", specVersion: "1.5", version: 1,
  metadata: {
    component: { type: "application", name: pkg.name, version: pkg.version },
    properties: [{ name: "ledgink:commit", value: commit }],
  },
  components,
};
writeFileSync(join(out, "sbom.cdx.json"), JSON.stringify(sbom, null, 2) + "\n");

const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});
let files = [];
try { files = walk("dist"); } catch { /* dist not built yet */ }
const sums = files.sort().map((path) => {
  const hash = createHash("sha256").update(readFileSync(path)).digest("hex");
  return `${hash}  ${relative(".", path)}`;
});
writeFileSync(join(out, "SHA256SUMS"), sums.join("\n") + (sums.length ? "\n" : ""));

const provenance = {
  _type: "https://in-toto.io/Statement/v1",
  subject: files.map((path) => ({
    name: relative(".", path),
    digest: { sha256: createHash("sha256").update(readFileSync(path)).digest("hex") },
  })),
  predicateType: "https://slsa.dev/provenance/v1",
  predicate: {
    buildDefinition: {
      buildType: "ledgink/release-dry-run",
      externalParameters: { commit, version: pkg.version, dryRun: true },
    },
    runDetails: { builder: { id: "local-dry-run-unsigned" } },
  },
};
writeFileSync(join(out, "provenance.unsigned.json"), JSON.stringify(provenance, null, 2) + "\n");
console.log(`dry-run: ${components.length} SBOM components, ${files.length} dist files checksummed, commit ${commit.slice(0, 7)}`);
console.log("Nothing tagged or published. Review release-dry-run/ before any release.");
