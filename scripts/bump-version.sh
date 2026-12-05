#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
node --input-type=module <<'NODE'
import { readFileSync, writeFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync("package.json", "utf8"));
const readme = readFileSync("README.md", "utf8");
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const version = typeof manifest.version === "string" && semver.exec(manifest.version);
if (!version) throw new Error("package.json must contain a major.minor.patch version.");

const versionLine = /^\*\*Version:\*\*[^\r\n]*/gm;
const markers = readme.match(versionLine) ?? [];
const [marker] = markers;
if (markers.length !== 1 || !marker.startsWith("**Version:** ") ||
    !semver.test(marker.slice("**Version:** ".length))) {
  throw new Error("README.md must contain exactly one valid **Version:** line.");
}

const [, major, minor, patch] = version;
manifest.version = `${major}.${minor}.${BigInt(patch) + 1n}`;
const updatedReadme = readme.replace(versionLine, `**Version:** ${manifest.version}`);
const updatedManifest = JSON.stringify(manifest, null, 2) + "\n";

writeFileSync("package.json", updatedManifest);
writeFileSync("README.md", updatedReadme);
console.log(manifest.version);
NODE
