// Builds the historical upgrade databases used by the G1 through Batch 5 upgrade assertions.
// Each step deploys the Prisma schema archived at an approved revision, then loads its synthetic seed.
// Run inside disposable-services.mjs with FIXTURE_EXTRA_DBS=upgrade,history; each finishes with the current migrations.
//   flowdesk_g1_upgrade  G1 seeds through the Batch 2 schema (G1-03, G1-04, G1-06 assertions expect no later history)
//   flowdesk_g1_history  the full chain through the Batch 4 schema (Batch 3 completion, Batch 4 and Batch 5 seeds)
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const loopback = (url, name) => url && new URL(url).hostname === '127.0.0.1' && url.endsWith('/flowdesk_g1_' + name);
const targets = { upgrade: process.env.FIXTURE_DB_UPGRADE, history: process.env.FIXTURE_DB_HISTORY };
for (const [name, url] of Object.entries(targets)) {
  if (!loopback(url, name)) throw new Error('Run inside disposable-services.mjs with FIXTURE_EXTRA_DBS=upgrade,history');
}
const fixtures = 'apps/api/tests/fixtures/';
const batch2 = [
  ['3881366', 'g1-04-upgrade.sql'], ['8648d31', 'g1-03-upgrade.sql'], ['b86b939'], ['65a6410', 'g1-06-upgrade.sql'],
  ['e4a4021'], ['0f792ae', 'batch3-preupgrade.sql'],
];
const later = [['4081a34', 'batch3-completion-preupgrade.sql'], ['c95d50a', 'batch4-preupgrade.sql'], ['98f0022', 'batch5-inbox-preupgrade.sql']];
const run = (file, args, env, shell = process.platform === 'win32') => {
  const result = spawnSync(file, args, { stdio: 'ignore', env, shell, windowsHide: true });
  if (result.status !== 0) throw new Error(`${file} ${args.join(' ')} exited ${result.status}`);
};
const tar = process.platform === 'win32' ? join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
const psql = join(process.env.PG_BIN, 'psql');
const root = mkdtempSync(join(tmpdir(), 'flowdesk-history-'));
const schemaAt = (revision) => {
  const dir = join(root, revision);
  mkdirSync(dir, { recursive: true });
  run('git', ['archive', '--output', join(dir, 'prisma.tar'), revision, 'prisma'], process.env, false);
  run(tar, ['-xf', join(dir, 'prisma.tar'), '-C', dir], process.env, false);
  return join(dir, 'prisma', 'schema.prisma');
};
const build = (name, chain) => {
  const target = targets[name];
  const env = { ...process.env, DATABASE_URL: target, DIRECT_URL: target };
  for (const [revision, seed] of chain) {
    run('pnpm', ['exec', 'prisma', 'migrate', 'deploy', '--schema', schemaAt(revision)], env);
    if (seed) run(psql, ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', target, '-f', fixtures + seed], env, false);
    console.log(`[history] ${name}: ${revision}${seed ? ' + ' + seed : ''}`);
  }
  run('pnpm', ['db:migrate'], env);
  console.log(`[history] ${name}: current migrations applied`);
};
try {
  build('upgrade', batch2);
  build('history', [...batch2, ...later]);
} finally {
  rmSync(root, { recursive: true, force: true });
}
