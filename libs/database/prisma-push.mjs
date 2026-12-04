import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const packageDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(packageDir, '..', '..');

// `prisma db push` runs inside `libs/database` and would not otherwise see the
// repository-level `.env`. Load it first (without overriding real env vars),
// then any package-local `.env`.
dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config({ path: path.join(packageDir, '.env') });

const require = createRequire(import.meta.url);
const prismaCli = require.resolve('prisma/build/index.js');

execFileSync(
  process.execPath,
  [
    prismaCli,
    'db',
    'push',
    '--schema',
    path.join(packageDir, 'prisma', 'schema.prisma'),
    '--skip-generate',
  ],
  { stdio: 'inherit', env: process.env },
);
