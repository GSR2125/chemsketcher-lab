import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nodeModulesDir = path.join(root, 'node_modules');

// Licences disallowed outright (AGPL, incompatible copyleft, non-commercial, source-available).
const FORBIDDEN_PATTERNS = [
  /\bAGPL\b/i,
  /\bSSPL\b/i,
  /\bBUSL\b/i,
  /\bBSL-1\.1\b/i,
  /\bCC-BY-NC\b/i,
  /\bCC-BY-ND\b/i,
  /\bCPL-1\.0\b/i,
  /\bGPL-2\.0-only\b/i,
  /\bProprietary\b/i,
  /\bUNLICENSED\b/i,
];

// Weak copyleft / notice-heavy licences that require explicit manual review.
const REVIEW_PATTERNS = [
  /\bMPL-1\.0\b/i,
  /\bMPL-2\.0\b/i,
  /\bLGPL\b/i,
  /\bGPL-3\.0\b/i,
  /\bEPL\b/i,
  /\bCDDL\b/i,
  /\bUNKNOWN\b/i,
];

function extractLicense(pkgJson) {
  if (typeof pkgJson.license === 'string' && pkgJson.license.trim()) {
    return pkgJson.license.trim();
  }
  if (pkgJson.license && typeof pkgJson.license.type === 'string') {
    return pkgJson.license.type.trim();
  }
  if (Array.isArray(pkgJson.licenses) && pkgJson.licenses.length > 0) {
    return pkgJson.licenses
      .map((l) => (typeof l === 'string' ? l : l.type))
      .filter(Boolean)
      .join(' OR ');
  }
  return 'UNKNOWN';
}

function collectPackages(dir, seen = new Map()) {
  if (!fs.existsSync(dir)) return seen;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.name.startsWith('@') && entry.isDirectory()) {
      for (const scoped of fs.readdirSync(full, { withFileTypes: true })) {
        if (!scoped.isDirectory()) continue;
        visitPackage(path.join(full, scoped.name), seen);
      }
    } else if (entry.isDirectory()) {
      visitPackage(full, seen);
    }
  }
  return seen;
}

function visitPackage(pkgDir, seen) {
  const pkgJsonPath = path.join(pkgDir, 'package.json');
  if (!fs.existsSync(pkgJsonPath)) return;
  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
  } catch {
    return;
  }
  if (!pkg.name || !pkg.version) return;
  const key = `${pkg.name}@${pkg.version}`;
  if (!seen.has(key)) {
    seen.set(key, {
      name: pkg.name,
      version: pkg.version,
      license: extractLicense(pkg),
      homepage: pkg.homepage || '',
      repository:
        typeof pkg.repository === 'string'
          ? pkg.repository
          : pkg.repository?.url || '',
    });
  }
  const nested = path.join(pkgDir, 'node_modules');
  if (fs.existsSync(nested)) {
    collectPackages(nested, seen);
  }
}

// Compute production-reachable packages from root package.json dependencies
const rootPkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const allPackages = collectPackages(nodeModulesDir);

// Simple BFS over dependency graph for production classification
const prodSet = new Set();
const byName = new Map();
for (const info of allPackages.values()) {
  if (!byName.has(info.name)) byName.set(info.name, []);
  byName.get(info.name).push(info);
}

function resolvePkgJson(name, fromDir) {
  let cur = fromDir;
  while (cur.startsWith(root)) {
    const candidate = path.join(cur, 'node_modules', name, 'package.json');
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return null;
}

const queue = Object.keys(rootPkg.dependencies || {}).map((name) => ({ name, fromDir: root }));
const visitedPaths = new Set();
while (queue.length > 0) {
  const { name, fromDir } = queue.shift();
  const pjPath = resolvePkgJson(name, fromDir);
  if (!pjPath || visitedPaths.has(pjPath)) continue;
  visitedPaths.add(pjPath);
  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(pjPath, 'utf8'));
  } catch {
    continue;
  }
  prodSet.add(`${pkg.name}@${pkg.version}`);
  const pkgDir = path.dirname(pjPath);
  for (const dep of Object.keys(pkg.dependencies || {})) {
    queue.push({ name: dep, fromDir: pkgDir });
  }
}

const counts = {};
const forbidden = [];
const review = [];

for (const [key, info] of allPackages.entries()) {
  const isProd = prodSet.has(key);
  const entry = { ...info, production: isProd };
  counts[info.license] = (counts[info.license] || 0) + 1;

  // Allow first-party self-entry if linked
  if (info.name === 'chemsketcher-lab') continue;

  const isDualWithPermissive =
    /\bOR\b/i.test(info.license) &&
    /\b(MIT|BSD-2-Clause|BSD-3-Clause|ISC|Apache-2\.0|0BSD|CC0-1\.0|Unlicense)\b/i.test(
      info.license,
    );

  if (
    !isDualWithPermissive &&
    FORBIDDEN_PATTERNS.some((re) => re.test(info.license))
  ) {
    forbidden.push(entry);
  } else if (
    !isDualWithPermissive &&
    REVIEW_PATTERNS.some((re) => re.test(info.license))
  ) {
    review.push(entry);
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  totalPackages: allPackages.size,
  productionPackages: prodSet.size,
  licenseCounts: Object.fromEntries(
    Object.entries(counts).sort((a, b) => b[1] - a[1]),
  ),
  forbidden,
  review,
};

fs.writeFileSync(
  path.join(root, 'license-audit-report.json'),
  JSON.stringify(report, null, 2),
);

console.log(`Scanned ${allPackages.size} installed packages (${prodSet.size} production).`);
console.log('Top licences:', Object.entries(report.licenseCounts).slice(0, 12));

if (review.length > 0) {
  console.log(`\nPackages requiring licence review (${review.length}):`);
  for (const r of review) {
    console.log(`  [${r.production ? 'PROD' : 'DEV'}] ${r.name}@${r.version} -> ${r.license}`);
  }
}

if (forbidden.length > 0) {
  console.error(`\nFORBIDDEN LICENCES DETECTED (${forbidden.length}):`);
  for (const f of forbidden) {
    console.error(`  [${f.production ? 'PROD' : 'DEV'}] ${f.name}@${f.version} -> ${f.license}`);
  }
  process.exit(1);
}

console.log('\nLicence audit passed: no forbidden licences detected.');
