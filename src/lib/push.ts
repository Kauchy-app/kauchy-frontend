/**
 * Browser web push helpers.
 * The backend (push_notification app) stores one subscription per device and
 * pushes every notification it creates to it. Nothing here changes other API calls.
 */
const API = () => process.env.NEXT_PUBLIC_API_URL;

export type PushState =
  | 'unsupported'   // browser can't do web push
  | 'ios-install'   // iPhone/iPad Safari: needs "Add to Home Screen" first
  | 'disabled'      // server has no VAPID keys yet
  | 'denied'        // user blocked notifications for the site
  | 'off'           // allowed or not asked, but this device isn't subscribed
  | 'on';

export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function pushSupported(): boolean {
  return typeof window !== 'undefined' &&
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

let keyPromise: Promise<string | null> | null = null;
function getServerKey(): Promise<string | null> {
  if (!keyPromise) {
    keyPromise = fetch(`${API()}/push/vapid-public-key/`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => (d && d.enabled && d.public_key ? (d.public_key as string) : null))
      .catch(() => null);
    // Retry on a later call if it failed.
    keyPromise.then(k => { if (!k) keyPromise = null; });
  }
  return keyPromise;
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('/');
  return existing || navigator.serviceWorker.register('/sw.js', { scope: '/' });
}

async function sendToServer(path: 'subscribe' | 'unsubscribe', access: string, body: unknown): Promise<boolean> {
  try {
    const res = await fetch(`${API()}/push/${path}/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` },
      body: JSON.stringify(body),
      keepalive: true,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getPushState(): Promise<PushState> {
  if (!pushSupported()) return isIos() && !isStandalone() ? 'ios-install' : 'unsupported';
  if (!(await getServerKey())) return 'disabled';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'off';
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  return sub ? 'on' : 'off';
}

/** Ask permission (must run from a tap/click), subscribe, and tell the server. */
export async function enablePush(access: string): Promise<PushState> {
  if (!pushSupported()) return isIos() && !isStandalone() ? 'ios-install' : 'unsupported';
  const key = await getServerKey();
  if (!key) return 'disabled';
  const permission = await Notification.requestPermission();
  if (permission === 'denied') return 'denied';
  if (permission !== 'granted') return 'off';
  const reg = await registration();
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key) as BufferSource,
    });
  }
  const ok = await sendToServer('subscribe', access, sub.toJSON());
  return ok ? 'on' : 'off';
}

export async function disablePush(access: string | undefined): Promise<void> {
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (!sub) return;
  if (access) await sendToServer('unsubscribe', access, { endpoint: sub.endpoint });
  await sub.unsubscribe().catch(() => undefined);
}

/**
 * On sign-in: if this device already allowed notifications, make sure the
 * server links its subscription to the signed-in user. Never prompts.
 */
export async function syncPush(access: string): Promise<void> {
  if (!pushSupported() || Notification.permission !== 'granted') return;
  const key = await getServerKey();
  if (!key) return;
  const reg = await registration();
  const sub = await reg.pushManager.getSubscription();
  if (sub) await sendToServer('subscribe', access, sub.toJSON());
}
