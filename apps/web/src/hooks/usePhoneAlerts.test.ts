import { describe, expect, it } from 'vitest';
import { keyBytes, phoneSupport } from './usePhoneAlerts';

const nav = (userAgent: string, extra: object = {}) => ({ userAgent, ...extra }) as unknown as Navigator;
const win = (extra: object = {}, standalone = false) =>
  ({ matchMedia: () => ({ matches: standalone }), ...extra }) as unknown as Window;
const pushReady = { PushManager: {}, Notification: {} };

describe('phoneSupport', () => {
  it('is ready where the browser has push', () => {
    expect(phoneSupport(nav('Android Chrome', { serviceWorker: {} }), win(pushReady))).toBe('ok');
  });

  it('asks an iPhone to add Flowdesk to the Home Screen first', () => {
    expect(phoneSupport(nav('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4)', { serviceWorker: {} }), win())).toBe('install-first');
  });

  it('says plainly when a browser cannot do it at all', () => {
    expect(phoneSupport(nav('Old browser'), win())).toBe('unsupported');
    expect(phoneSupport(nav('Mozilla/5.0 (iPhone)'), win({}, true))).toBe('unsupported');
  });
});

describe('keyBytes', () => {
  it('decodes URL-safe base64 without padding', () => {
    expect(Array.from(keyBytes('-_8'))).toEqual([251, 255]);
    expect(Array.from(keyBytes('AQID'))).toEqual([1, 2, 3]);
  });
});
