#!/usr/bin/env node
'use strict';
/* Aether Online patch tool.
   generate  Build patch-manifest.json from a directory of game files.
   diff      Show exactly what a patch downloads (added+changed only).
   validate  Check a manifest's shape/hashes/URLs.
   notes     Print a patch-notes skeleton from two manifests.
   Exit codes: 0 ok / no changes · 1 error or invalid · 2 diff has changes
   (diff only, so scripts/CI can detect "a patch is needed"). */
const fs = require('fs');
const path = require('path');
const {
  generateManifest, validateManifest, diffManifests,
  formatBytes, patchNotesSkeleton, DEFAULT_BASE_URL,
} = require('../lib/manifest.cjs');

const HELP = `Aether Online patch tool — patch-only downloads, never re-download unchanged files.

Usage:
  aether-patch generate --dir <gameDir> --version 1.0.1 [options]
  aether-patch diff <old-manifest.json> <new-manifest.json> [--json]
  aether-patch validate <manifest.json>
  aether-patch notes <old-manifest.json> <new-manifest.json> [--out file.md]

generate options:
  --dir <path>        Directory containing the files players download (required)
  --version <x.y.z>   Game version (required)
  --build <build>     Build stamp, e.g. 2026.12.19 (default: today, YYYY.MM.DD)
  --name <name>       Build/patch display name, e.g. "Golden Tree"
  --base-url <url>    Public base URL files are served from
                      (default ${DEFAULT_BASE_URL})
  --channel <name>    live | test | ptr (default live)
  --notes <path|url>  Patch-notes location recorded in the manifest
  --file <relPath>    Include only this file (repeatable; overrides walking)
  --include <glob>    Include glob, e.g. "**/*.data" (repeatable)
  --exclude <glob>    Exclude glob, e.g. "screenshots/**" (repeatable)
  --out <path>        Write manifest here (default: stdout)
`;

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const val = (i + 1 < argv.length && !argv[i + 1].startsWith('--')) ? argv[++i] : true;
      if (['file', 'include', 'exclude'].includes(key)) (args[key] ||= []).push(val);
      else args[key] = val;
    } else args._.push(a);
  }
  return args;
}
function readManifest(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch (e) { throw new Error(`Cannot read manifest ${p}: ${e.message}`); }
}
function todayBuild() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const args = parseArgs(rest);
  if (!cmd || cmd === '--help' || cmd === '-h' || args.help) { console.log(HELP); return 0; }

  if (cmd === 'generate') {
    if (!args.dir || !args.version) { console.error('generate needs --dir and --version\n\n' + HELP); return 1; }
    const manifest = await generateManifest({
      dir: args.dir, version: args.version,
      build: args.build || todayBuild(), name: args.name || null,
      baseUrl: args['base-url'] || DEFAULT_BASE_URL,
      channel: args.channel || 'live', notes: args.notes || null,
      include: args.include || [], exclude: args.exclude || [],
      files: args.file && args.file.length ? args.file : null,
    });
    const json = JSON.stringify(manifest, null, 2) + '\n';
    if (args.out) {
      fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
      fs.writeFileSync(args.out, json);
      console.error(`Wrote ${args.out}: v${manifest.version} build ${manifest.build}, ` +
        `${manifest.files.length} files, ${formatBytes(manifest.totalSize)} total.`);
    } else process.stdout.write(json);
    return 0;
  }

  if (cmd === 'validate') {
    if (!args._[0]) { console.error('validate needs a manifest path'); return 1; }
    const m = readManifest(args._[0]);
    const { ok, errors, warnings } = validateManifest(m);
    warnings.forEach((w) => console.log(`warning: ${w}`));
    errors.forEach((e) => console.log(`error:   ${e}`));
    console.log(ok
      ? `OK: v${m.version} build ${m.build || '?'} — ${(m.files || []).length} files, ${formatBytes((m.files || []).reduce((a, f) => a + (f.size || 0), 0))}.`
      : `INVALID: ${errors.length} error(s).`);
    return ok ? 0 : 1;
  }

  if (cmd === 'diff' || cmd === 'notes') {
    if (!args._[0] || !args._[1]) { console.error(`${cmd} needs <old> <new> manifest paths`); return 1; }
    const diff = diffManifests(readManifest(args._[0]), readManifest(args._[1]));
    if (cmd === 'notes') {
      const md = patchNotesSkeleton(diff);
      if (args.out) { fs.writeFileSync(args.out, md); console.error(`Wrote ${args.out}`); }
      else process.stdout.write(md);
      return 0;
    }
    if (args.json) { console.log(JSON.stringify(diff, null, 2)); }
    else {
      console.log(`Patch ${diff.fromVersion || '(none)'} (${diff.fromBuild || '?'}) -> ` +
        `${diff.toVersion} (${diff.toBuild || '?'})${diff.name ? ` "${diff.name}"` : ''}`);
      const show = (label, list, sign) => list.forEach((f) =>
        console.log(`  ${sign} ${label.padEnd(9)} ${f.path} (${formatBytes(f.size)})`));
      show('added', diff.added, '+');
      show('changed', diff.changed, '~');
      show('removed', diff.removed, '-');
      console.log(`  = unchanged ${diff.unchanged.length} file(s) — NOT re-downloaded`);
      console.log(diff.hasChanges
        ? `Download: ${formatBytes(diff.downloadBytes)} in ${diff.download.length} file(s).`
        : 'No changes — players download nothing.');
    }
    return diff.hasChanges ? 2 : 0;
  }

  console.error(`Unknown command: ${cmd}\n\n` + HELP);
  return 1;
}

main().then((code) => { process.exitCode = code; })
  .catch((e) => { console.error('Error: ' + e.message); process.exitCode = 1; });
