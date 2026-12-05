import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  findMany: vi.fn(),
  updateMany: vi.fn(),
  loadTenantCredentials: vi.fn(),
}));

vi.mock('../src/config/database.js', () => ({
  prisma: { business: { findUnique: mocks.findUnique, findMany: mocks.findMany, updateMany: mocks.updateMany } },
}));
vi.mock('../src/config/redis.js', () => ({ redis: {}, redisSubscriber: {}, rateLimitRedis: {} }));
vi.mock('../src/services/whatsapp/client.js', () => ({ loadTenantCredentials: mocks.loadTenantCredentials }));

const { syncCustomerTemplates, syncDueTemplates, MANAGED_TEMPLATES } = await import('../src/modules/whatsapp/whatsapp.templates.js');

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('syncCustomerTemplates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findUnique.mockResolvedValue({ waWabaId: '1234567890' });
    mocks.loadTenantCredentials.mockResolvedValue({ businessId: 'b1', phoneNumberId: 'p1', accessToken: 'shop-token', businessName: 'Adjoa Beauty' });
    mocks.updateMany.mockResolvedValue({ count: 1 });
  });

  it('submits only the missing templates, as English utility messages with examples, and records what Meta said', async () => {
    const posted: Array<Record<string, any>> = [];
    const fetchImpl = vi.fn(async (url: string | URL, init?: RequestInit) => {
      if (init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        posted.push(body);
        if (body.name === 'flowdesk_order_cancelled') return json(400, { error: { message: 'x', error_user_msg: 'Too many variables' } });
        return json(200, { id: '9', status: 'PENDING', category: 'UTILITY' });
      }
      expect(String(url)).toContain('/1234567890/message_templates');
      expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer shop-token');
      return json(200, {
        data: [
          { name: 'flowdesk_order_pending', language: 'en', status: 'APPROVED', category: 'UTILITY', rejected_reason: 'NONE' },
          { name: 'flowdesk_job_ready', language: 'en', status: 'REJECTED', category: 'UTILITY', rejected_reason: 'INVALID_FORMAT' },
          // Another language is a different template; ours is still missing.
          { name: 'flowdesk_payment_received', language: 'en_US', status: 'APPROVED', category: 'UTILITY' },
        ],
        // A next page that is not Meta's must never receive the shop's token.
        paging: { next: 'https://evil.example/steal' },
      });
    });

    const verdicts = await syncCustomerTemplates('b1', fetchImpl as unknown as typeof fetch);

    expect(fetchImpl.mock.calls.filter(([url]) => String(url).startsWith('https://evil'))).toHaveLength(0);
    expect(posted.map((p) => p.name).sort()).toEqual(MANAGED_TEMPLATES
      .map((t) => t.name).filter((n) => n !== 'flowdesk_order_pending' && n !== 'flowdesk_job_ready').sort());
    for (const body of posted) {
      const template = MANAGED_TEMPLATES.find((t) => t.name === body.name)!;
      expect(body).toMatchObject({ language: 'en', category: 'UTILITY' });
      expect(body.components[0].text).toBe(template.body);
    }
    expect(verdicts).toMatchObject({
      flowdesk_order_pending: { status: 'APPROVED', reason: null },
      flowdesk_job_ready: { status: 'REJECTED', reason: 'INVALID_FORMAT' },
      flowdesk_payment_received: { status: 'PENDING', reason: null },
      flowdesk_order_cancelled: { status: 'NOT_CREATED', reason: 'Too many variables' },
    });
    expect(mocks.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'b1', waWabaId: '1234567890' }, data: expect.objectContaining({ waTemplates: verdicts }),
    }));
  });

  it('does nothing for a shop connected without a WhatsApp account id', async () => {
    mocks.findUnique.mockResolvedValue({ waWabaId: null });
    const fetchImpl = vi.fn();
    expect(await syncCustomerTemplates('b1', fetchImpl as unknown as typeof fetch)).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});

describe('MANAGED_TEMPLATES', () => {
  it('covers the 8 customer updates and the 3 owner alerts, each with one example per placeholder', () => {
    expect(MANAGED_TEMPLATES).toHaveLength(11);
    for (const template of MANAGED_TEMPLATES) {
      const placeholders = template.body.match(/\{\{\d+\}\}/g) ?? [];
      expect(template.examples).toHaveLength(placeholders.length);
      expect(template.examples.every((example) => example.trim().length > 0)).toBe(true);
      // Meta refuses a body that starts or ends on a placeholder.
      expect(template.body).not.toMatch(/^\s*\{\{|\}\}\s*$/);
    }
  });
});

describe('syncDueTemplates', () => {
  beforeEach(() => vi.clearAllMocks());

  it('skips a shop another instance has already claimed', async () => {
    mocks.findMany.mockResolvedValue([{ id: 'b1', waTemplatesCheckedAt: null }]);
    mocks.updateMany.mockResolvedValue({ count: 0 });
    expect(await syncDueTemplates(new Date('2026-12-05T10:00:00Z'))).toBe(0);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });
});
