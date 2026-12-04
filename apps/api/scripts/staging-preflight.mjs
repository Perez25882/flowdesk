/**
 * Staging preflight. Runs before every staging deploy (render.staging.yaml,
 * preDeployCommand) and exits non-zero to stop the deploy.
 *
 *   1. Staging-only rules: production mode, Paystack TEST keys, an https
 *      frontend, an S3 endpoint (Supabase Storage), a key for the chosen AI.
 *   2. The API's own settings check (dist/config/env.js), the same one the
 *      server runs at boot, so a deploy fails here and not on start.
 *
 * Prints setting NAMES only, never values.
 *
 * Run after the API is built:  node apps/api/scripts/staging-preflight.mjs
 */
import { pathToFileURL } from 'node:url';

const set = (value) => typeof value === 'string' && value.trim() !== '';

export function stagingProblems(env) {
  const problems = [];

  if (env.NODE_ENV !== 'production') {
    problems.push('NODE_ENV must be production, so staging fails the way production would');
  }
  if (!set(env.FRONTEND_URL) || !env.FRONTEND_URL.split(',').every((origin) => origin.trim().startsWith('https://'))) {
    problems.push('FRONTEND_URL must be set to the https:// web address');
  }
  for (const [name, prefix] of [['PAYSTACK_SECRET_KEY', 'sk_test_'], ['PAYSTACK_PUBLIC_KEY', 'pk_test_']]) {
    if (!set(env[name]) || !env[name].startsWith(prefix)) {
      problems.push(`${name} must be a Paystack TEST key (${prefix}…); live keys are refused on staging`);
    }
  }
  if (!set(env.S3_ENDPOINT)) {
    problems.push('S3_ENDPOINT must point at the staging Supabase Storage S3 address');
  }
  const provider = set(env.AI_PROVIDER) ? env.AI_PROVIDER : 'anthropic';
  const aiKey = { anthropic: 'ANTHROPIC_API_KEY', nvidia: 'NVIDIA_API_KEY', groq: 'GROQ_API_KEY' }[provider];
  if (!aiKey) {
    problems.push('AI_PROVIDER must be anthropic, nvidia or groq');
  } else if (!set(env[aiKey])) {
    problems.push(`${aiKey} must be set for AI_PROVIDER=${provider}, or the assistant stays off`);
  }

  return problems;
}

async function main() {
  const problems = stagingProblems(process.env);

  try {
    await import('../dist/config/env.js');
  } catch (error) {
    // The API's own messages name the setting and the rule, not the value.
    problems.push(error instanceof Error ? error.message : 'the API settings check failed');
  }

  if (problems.length > 0) {
    console.error('Staging preflight FAILED. Fix these in the Render dashboard:');
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log('Staging preflight passed.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
