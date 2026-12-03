// Runs one command against a throwaway local PostgreSQL cluster and Redis-compatible server.
// Usage: node apps/api/scripts/disposable-services.mjs [--keep] -- <command...>
// Requires PG_BIN (directory with initdb/pg_ctl) and REDIS_SERVER (redis-server or memurai executable).
// Extra databases for upgrade fixtures: FIXTURE_EXTRA_DBS=upgrade,history (each becomes flowdesk_g1_<name>).
// The suites expect the primary database to be named flowdesk_g1_empty.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const args = process.argv.slice(2);
const keep = args.includes('--keep');
const command = args.slice(args.indexOf('--') + 1);
if (!args.includes('--') || command.length === 0) throw new Error('Pass the command after --');
const pgBin = process.env.PG_BIN;
const redisServer = process.env.REDIS_SERVER;
if (!pgBin || !redisServer) throw new Error('Set PG_BIN and REDIS_SERVER');

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer().once('error', reject).listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});
const run = (file, argv, options = {}) => {
  const result = spawnSync(file, argv, { stdio: 'inherit', windowsHide: true, ...options });
  if (result.status !== 0) throw new Error(`${file} ${argv.join(' ')} exited ${result.status}`);
};

const root = mkdtempSync(join(tmpdir(), 'flowdesk-fixture-'));
const pgPort = await freePort();
const redisPort = await freePort();
const tool = (name) => join(pgBin, name);
let redis;
let pgStarted = false;
let exitCode = 1;
try {
  run(tool('initdb'), ['-D', join(root, 'pg'), '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--no-sync'], { stdio: 'ignore' });
  run(tool('pg_ctl'), ['-D', join(root, 'pg'), '-l', join(root, 'pg.log'), '-w', '-o',
    `-p ${pgPort} -c listen_addresses=127.0.0.1 -c max_connections=200 -c fsync=off`, 'start'], { stdio: 'ignore' });
  pgStarted = true;
  const url = (name) => `postgresql://postgres@127.0.0.1:${pgPort}/flowdesk_g1_${name}`;
  const extra = (process.env.FIXTURE_EXTRA_DBS ?? '').split(',').filter(Boolean);
  for (const name of ['empty', ...extra]) run(tool('createdb'), ['-h', '127.0.0.1', '-p', String(pgPort), '-U', 'postgres', `flowdesk_g1_${name}`]);
  redis = spawn(redisServer, ['--port', String(redisPort), '--bind', '127.0.0.1', '--save', '', '--appendonly', 'no'],
    { stdio: 'ignore', windowsHide: true });
  await delay(1_000);
  const redisUrl = `redis://127.0.0.1:${redisPort}`;
  const env = {
    ...process.env,
    NODE_ENV: process.env.NODE_ENV ?? 'development', LOG_LEVEL: process.env.LOG_LEVEL ?? 'warn', HAIKU_FALLBACK_ENABLED: 'false',
    JWT_SECRET: 'flowdesk-fixture-synthetic-access-key-000', JWT_REFRESH_SECRET: 'flowdesk-fixture-synthetic-refresh-key-000',
    ENCRYPTION_KEY: '0'.repeat(64), META_WEBHOOK_SECRET: 'flowdesk-fixture-synthetic-webhook-key-000',
    FRONTEND_URL: 'http://127.0.0.1:5173',
    DATABASE_URL: url('empty'), DIRECT_URL: url('empty'), REDIS_URL: redisUrl,
    FIXTURE_PG_PORT: String(pgPort), FIXTURE_ROOT: root, G1_TEST_REDIS_BINARY: redisServer,
  };
  // Every historical suite reads its own variable names; all point at the same disposable pair.
  for (const suite of ['G1', 'G1_BATCH', 'G1_02', 'G1_03', 'G1_04', 'G1_05', 'G1_06']) {
    env[`${suite}_TEST_DATABASE_URL`] = url('empty');
    env[`${suite}_TEST_REDIS_URL`] = redisUrl;
  }
  env.G1_BATCH_DATABASE_URL = url('empty');
  env.G1_BATCH_REDIS_URL = redisUrl;
  for (const name of extra) env[`FIXTURE_DB_${name.toUpperCase()}`] = url(name);
  if (extra.includes('upgrade')) {
    for (const name of ['G1_03_UPGRADE', 'G1_04_UPGRADE', 'G1_06_UPGRADE']) env[`${name}_DATABASE_URL`] = url('upgrade');
  }
  if (extra.includes('history')) env.G1_B3_UPGRADE_DATABASE_URL = url('history');
  run(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['db:migrate'], { env, shell: process.platform === 'win32', stdio: 'ignore' });
  console.log(`[fixture] postgres 127.0.0.1:${pgPort} redis 127.0.0.1:${redisPort} root ${root}`);
  exitCode = spawnSync(command[0], command.slice(1), { stdio: 'inherit', env, shell: process.platform === 'win32', windowsHide: true }).status ?? 1;
} finally {
  redis?.kill();
  if (pgStarted) spawnSync(tool('pg_ctl'), ['-D', join(root, 'pg'), '-m', 'immediate', 'stop'], { stdio: 'ignore', windowsHide: true });
  if (!keep) {
    await delay(500);
    rmSync(root, { recursive: true, force: true, maxRetries: 5 });
  }
}
console.log(`[fixture] exit=${exitCode}`);
process.exit(exitCode);
