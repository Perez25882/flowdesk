import { useCallback, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export interface AlertSetup {
  push: { available: boolean; publicKey: string | null; devices: number };
  email: { available: boolean; address: string | null };
}

/** Where this browser stands. `install-first` is an iPhone that must add Flowdesk to the Home Screen before it can get alerts. */
export type PhoneState = 'checking' | 'unsupported' | 'install-first' | 'blocked' | 'off' | 'on';

export function phoneSupport(nav: Navigator = navigator, win: Window = window): 'ok' | 'unsupported' | 'install-first' {
  const apple = /iphone|ipad|ipod/i.test(nav.userAgent);
  const installed = win.matchMedia?.('(display-mode: standalone)').matches || (nav as Navigator & { standalone?: boolean }).standalone === true;
  if ('serviceWorker' in nav && 'PushManager' in win && 'Notification' in win) return 'ok';
  return apple && !installed ? 'install-first' : 'unsupported';
}

/** The VAPID public key arrives as URL-safe base64; the browser wants raw bytes. */
export function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration('/');
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export function usePhoneAlerts() {
  const qc = useQueryClient();
  const setup = useQuery({ queryKey: ['alerts'], queryFn: () => apiFetch<AlertSetup>('/alerts') });
  const [state, setState] = useState<PhoneState>('checking');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const support = phoneSupport();
    if (support !== 'ok') return setState(support);
    if (Notification.permission === 'denied') return setState('blocked');
    setState((await currentSubscription()) ? 'on' : 'off');
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function run(task: () => Promise<void>): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
      await refresh();
      void qc.invalidateQueries({ queryKey: ['alerts'] });
    }
  }

  const turnOn = () => run(async () => {
    const key = setup.data?.push.publicKey;
    if (!key) throw new Error('Phone alerts are not set up on this server yet.');
    if ((await Notification.requestPermission()) !== 'granted') return;
    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
    const { endpoint, keys } = subscription.toJSON();
    await apiFetch('/alerts/devices', { method: 'PUT', body: { endpoint, keys: { p256dh: keys?.p256dh, auth: keys?.auth } } });
  });

  const turnOff = () => run(async () => {
    const subscription = await currentSubscription();
    if (!subscription) return;
    await apiFetch('/alerts/devices', { method: 'DELETE', body: { endpoint: subscription.endpoint } });
    await subscription.unsubscribe();
  });

  const test = useMutation({ mutationFn: () => apiFetch<{ pushed: number; emailed: boolean }>('/alerts/test', { method: 'POST' }) });

  return { setup, state, busy, error, turnOn, turnOff, test };
}
