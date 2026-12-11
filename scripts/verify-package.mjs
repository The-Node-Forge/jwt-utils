/* eslint-disable no-console */
// Unit tests run against src/ and cannot catch a broken dist/, so check what consumers load.

import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const require = createRequire(path.join(root, 'package.json'));

const expected = {
  '.': [
    'generateTokens',
    'verifyToken',
    'verifyRefreshToken',
    'expressAuth',
    'rbacAuth',
  ],
  './middleware/express': ['authenticateToken', 'authenticateRefreshToken'],
  './middleware/fastify': ['authenticateToken', 'authenticateRefreshToken'],
  './middleware/koa': ['authenticateToken', 'authenticateRefreshToken'],
  './middleware/hapi': ['authenticateToken', 'authenticateRefreshToken'],
  './middleware/next': ['authenticateToken'],
  './middleware/nest': ['AuthenticateToken'],
  './middleware/rbac': ['authorizeRoles'],
};

const failures = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
};

check(
  JSON.stringify(Object.keys(pkg.exports).sort()) ===
    JSON.stringify(Object.keys(expected).sort()),
  `exports entries ${Object.keys(pkg.exports)} do not match expected ${Object.keys(expected)}`,
);

for (const field of ['main', 'types']) {
  check(
    pkg[field] && existsSync(path.join(root, pkg[field])),
    `package.json "${field}" points to a missing file: ${pkg[field]}`,
  );
}

for (const [subpath, names] of Object.entries(expected)) {
  const entry = pkg.exports[subpath] ?? {};
  check(
    typeof entry.types === 'string' && existsSync(path.join(root, entry.types)),
    `${subpath}: "types" condition missing or points to a missing file (${entry.types})`,
  );

  const specifier = path.posix.join(pkg.name, subpath);

  let esm;
  try {
    esm = await import(specifier);
  } catch (err) {
    check(false, `${subpath}: import() failed: ${err.message.split('\n')[0]}`);
  }

  let cjs;
  try {
    cjs = require(specifier);
  } catch (err) {
    check(false, `${subpath}: require() failed: ${err.message.split('\n')[0]}`);
  }

  for (const name of names) {
    if (esm)
      check(
        typeof esm[name] === 'function',
        `${subpath}: ESM export "${name}" missing`,
      );
    if (cjs)
      check(
        typeof cjs[name] === 'function',
        `${subpath}: CJS export "${name}" missing`,
      );
  }
}

try {
  const esm = await import(pkg.name);
  const { accessToken } = esm.generateTokens(
    { id: '1', role: 'admin' },
    'a-secret',
    'r-secret',
  );
  check(
    esm.verifyToken(accessToken, 'a-secret')?.id === '1',
    'ESM: token round-trip failed',
  );
  check(
    typeof esm.default?.generateTokens === 'function',
    'ESM: default export has no generateTokens',
  );
  check(
    typeof esm.expressAuth()('a-secret') === 'function',
    'ESM: expressAuth() did not return middleware',
  );
} catch (err) {
  check(false, `ESM end-to-end failed: ${err.message.split('\n')[0]}`);
}

if (failures.length) {
  console.error(`✖ package verification failed (${failures.length}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(
  `✔ package verification passed (${Object.keys(expected).length} entry points)`,
);
