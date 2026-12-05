import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  features: { push: true, email: true },
  businessFindUnique: vi.fn(),
  devices: vi.fn(),
  deleteDevices: vi.fn(),
  sendNotification: vi.fn(),
  setVapidDetails: vi.fn(),
  redisSet: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock('../src/config/database.js', () => ({
  prisma: {
    business: { findUnique: mocks.businessFindUnique },
    pushSubscription: { findMany: mocks.devices, deleteMany: mocks.deleteDevices },
  },
}));
vi.mock('../src/config/env.js', () => ({
  env: { VAPID_SUBJECT: 'mailto:alerts@flowdesk.test', VAPID_PUBLIC_KEY: 'public', VAPID_PRIVATE_KEY: 'private' },
  features: mocks.features,
}));
vi.mock('../src/config/logger.js', () => ({ logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('../src/config/redis.js', () => ({ redis: { set: mocks.redisSet } }));
vi.mock('../src/services/email/transactional.js', () => ({ sendOwnerAlertEmail: mocks.sendEmail }));
vi.mock('web-push', () => ({ default: { sendNotification: mocks.sendNotification, setVapidDetails: mocks.setVapidDetails } }));

const { deliverOwnerAlert } = await import('../src/modules/alerts/alerts.deliver.js');
const { bookingTime, wantsAlert } = await import('../src/modules/alerts/alerts.render.js');

const allOn = { notifyOnNewOrder: true, notifyOnBooking: true, notifyOnNeedsYou: true, notifyOnPayment: true, notifyOnLowStock: true };
const business = { id: 'b1', name: 'Adjoa Beauty', email: 'owner@flowdesk.test', alertByEmail: true, ...allOn };
const device = (id: string) => ({ id, endpoint: `https://push.example/${id}`, p256dh: 'k', auth: 'a' });

describe('owner alerts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.businessFindUnique.mockResolvedValue(business);
    mocks.devices.mockResolvedValue([device('phone'), device('old-laptop')]);
    mocks.redisSet.mockResolvedValue('OK');
    mocks.sendEmail.mockResolvedValue(true);
  });

  it('follows the owner switches per kind, and always sends a test', () => {
    expect(wantsAlert({ ...allOn, notifyOnNeedsYou: false }, 'needs_you')).toBe(false);
    expect(wantsAlert({ ...allOn, notifyOnBooking: false }, 'new_order')).toBe(true);
    expect(wantsAlert({ ...allOn, notifyOnNewOrder: false, notifyOnBooking: false, notifyOnNeedsYou: false,
      notifyOnPayment: false, notifyOnLowStock: false }, 'test')).toBe(true);
  });

  it('writes booking times in Accra time', () => {
    expect(bookingTime(new Date('2026-12-12T10:00:00Z'))).toBe('Sat 12 Dec, 10:00');
  });

  it('pushes to every phone, forgets one the push service says is gone, and emails', async () => {
    mocks.sendNotification.mockImplementation(async (sub: { endpoint: string }) => {
      if (sub.endpoint.endsWith('old-laptop')) throw Object.assign(new Error('Gone'), { statusCode: 410 });
    });
    expect(await deliverOwnerAlert({ businessId: 'b1', kind: 'test', refId: 'r1' })).toEqual({ pushed: 1, emailed: true });
    expect(mocks.deleteDevices).toHaveBeenCalledWith({ where: { id: 'old-laptop' } });
    expect(JSON.parse(mocks.sendNotification.mock.calls[0]![1] as string)).toMatchObject({ title: 'Alerts are on', link: '/settings' });
    expect(mocks.sendEmail).toHaveBeenCalledWith('owner@flowdesk.test', 'Adjoa Beauty', expect.objectContaining({ title: 'Alerts are on' }));
  });

  it('keeps a phone it could not reach this time', async () => {
    mocks.sendNotification.mockRejectedValue(Object.assign(new Error('Busy'), { statusCode: 503 }));
    expect(await deliverOwnerAlert({ businessId: 'b1', kind: 'test', refId: 'r2' })).toEqual({ pushed: 0, emailed: true });
    expect(mocks.deleteDevices).not.toHaveBeenCalled();
  });

  it('sends no email unless the owner turned it on', async () => {
    mocks.businessFindUnique.mockResolvedValueOnce({ ...business, alertByEmail: false });
    expect(await deliverOwnerAlert({ businessId: 'b1', kind: 'test', refId: 'r3' })).toMatchObject({ emailed: false });
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it('sends nothing for a kind the owner switched off', async () => {
    mocks.businessFindUnique.mockResolvedValueOnce({ ...business, notifyOnNewOrder: false });
    expect(await deliverOwnerAlert({ businessId: 'b1', kind: 'new_order', refId: 'o1' })).toBeNull();
    expect(mocks.sendNotification).not.toHaveBeenCalled();
  });
});
