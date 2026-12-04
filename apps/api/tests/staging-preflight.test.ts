import { describe, expect, it } from 'vitest';
import { stagingProblems } from '../scripts/staging-preflight.mjs';

const ready = {
  NODE_ENV: 'production',
  FRONTEND_URL: 'https://flowdesk-web-staging.onrender.com',
  PAYSTACK_SECRET_KEY: 'sk_test_synthetic',
  PAYSTACK_PUBLIC_KEY: 'pk_test_synthetic',
  S3_ENDPOINT: 'https://example-ref.supabase.co/storage/v1/s3',
  AI_PROVIDER: 'anthropic',
  ANTHROPIC_API_KEY: 'synthetic',
};

describe('staging preflight', () => {
  it('passes a complete staging environment', () => {
    expect(stagingProblems(ready)).toEqual([]);
  });

  it('refuses live Paystack keys and never echoes them', () => {
    const live = 'sk_live_must_not_appear';
    const problems = stagingProblems({ ...ready, PAYSTACK_SECRET_KEY: live, PAYSTACK_PUBLIC_KEY: 'pk_live_x' });
    expect(problems).toHaveLength(2);
    expect(problems.join(' ')).toContain('PAYSTACK_SECRET_KEY');
    expect(problems.join(' ')).not.toContain(live);
  });

  it('reports each missing staging setting by name', () => {
    const problems = stagingProblems({ AI_PROVIDER: 'nvidia', ANTHROPIC_API_KEY: 'set-but-unused' });
    const text = problems.join(' ');
    for (const name of ['NODE_ENV', 'FRONTEND_URL', 'PAYSTACK_SECRET_KEY', 'PAYSTACK_PUBLIC_KEY', 'S3_ENDPOINT', 'NVIDIA_API_KEY']) {
      expect(text).toContain(name);
    }
  });

  it('defaults the provider to anthropic and treats blank as missing', () => {
    const { AI_PROVIDER: _unused, ...rest } = ready;
    expect(stagingProblems({ ...rest, ANTHROPIC_API_KEY: '  ' }).join(' ')).toContain('ANTHROPIC_API_KEY');
  });

  it('refuses a plain-http frontend', () => {
    expect(stagingProblems({ ...ready, FRONTEND_URL: 'http://flowdesk.test' }).join(' ')).toContain('FRONTEND_URL');
  });
});
