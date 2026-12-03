// Builds the historical upgrade database used by the G1 through Batch 5 upgrade assertions.
// Each step deploys the Prisma schema archived at an approved revision, then loads its synthetic seed.
// Run inside disposable-services.mjs with FIXTURE_EXTRA_DBS=upgrade; it finishes with the current migrations.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const target = process.env.FIXTURE_DB_UPGRADE;
if (!target || new URL(target).hostname !== '127.0.0.1' || !target.endsWith('/flowdesk_g1_upgrade')) {
  throw new Error('Run inside disposable-services.mjs with FIXTURE_EXTRA_DBS=upgrade');
}
const fixtures = 'apps/api/tests/fixtures/';
const chain = [
  ['3881366', 'g1-04-upgrade.sql'], ['8648d31', 'g1-03-upgrade.sql'], ['b86b939'], ['65a6410', 'g1-06-upgrade.sql'],
  ['e4a4021'], ['0f792ae', 'batch3-preupgrade.sql'], ['4081a34', 'batch3-completion-preupgrade.sql'],
  ['c95d50a', 'batch4-preupgrade.sql'], ['98f0022', 'batch5-inbox-preupgrade.sql'],
];
const env = { ...process.env, DATABASE_URL: target, DIRECT_URL: target };
const run = (file, args, shell = process.platform === 'win32') => {
  const result = spawnSync(file, args, { stdio: 'ignore', env, shell, windowsHide: true });
  if (result.status !== 0) throw new Error(`${file} ${args.join(' ')} exited ${result.status}`);
};
const root = mkdtempSync(join(tmpdir(), 'flowdesk-history-'));
try {
  for (const [revision, seed] of chain) {
    const dir = join(root, revision);
    mkdirSync(dir);
    run('git', ['archive', '--output', join(dir, 'prisma.tar'), revision, 'prisma'], false);
    run(process.platform === 'win32' ? join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar', ['-xf', join(dir, 'prisma.tar'), '-C', dir], false);
    run('pnpm', ['exec', 'prisma', 'migrate', 'deploy', '--schema', join(dir, 'prisma', 'schema.prisma')]);
    if (seed) run(join(process.env.PG_BIN, 'psql'), ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', target, '-f', fixtures + seed], false);
    console.log(`[history] ${revision}${seed ? ' + ' + seed : ''}`);
  }
  run('pnpm', ['db:migrate']);
  console.log('[history] current migrations applied to flowdesk_g1_upgrade');
} finally {
  rmSync(root, { recursive: true, force: true });
}
