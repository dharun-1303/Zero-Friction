import { Task } from '../types';
import { getLocalDateKey } from '../utils/date';

const NOTIF_ENABLED_KEY = 'zff_notifications_enabled';
const NOTIFIED_CACHE_KEY = 'zff_notified_tasks';

export type NotificationUiState = 'active' | 'blocked' | 'prompt';

export function isNotificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationsSupported()) return 'unsupported';
  return Notification.permission;
}

export function isNotificationsEnabled(): boolean {
  try {
    return localStorage.getItem(NOTIF_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setNotificationsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(NOTIF_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function getNotificationUiState(): NotificationUiState {
  const perm = getNotificationPermission();
  if (perm === 'denied') return 'blocked';
  if (perm === 'granted' && isNotificationsEnabled()) return 'active';
  return 'prompt';
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function playReminderChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    playNote(587.33, now, 0.22); // D5
    playNote(880.0, now + 0.16, 0.35); // A5
  } catch {
    // Ignore AudioContext autoplay restrictions
  }
}

export async function enableWebPushNotifications(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!isNotificationsSupported()) {
    return { ok: false, message: 'Browser notifications are not supported here.' };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    setNotificationsEnabled(false);
    return {
      ok: false,
      message: 'Notification permission was blocked in browser settings.',
    };
  }

  setNotificationsEnabled(true);

  const renderBase = (
    (import.meta.env.VITE_RENDER_URL as string | undefined)?.trim() || ''
  ).replace(/\/$/, '');
  const subscribeEndpoint = `${renderBase}/api/subscribe`;
  const vapidKey =
    (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim() || '';

  try {
    let subscriptionPayload: Record<string, unknown> = {
      permission: 'granted',
    };

    if ('serviceWorker' in navigator && 'PushManager' in window) {
      const registration = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription && vapidKey) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
      }

      if (subscription) {
        subscriptionPayload = subscription.toJSON() as Record<string, unknown>;
      }
    }

    const res = await fetch(subscribeEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subscriptionPayload),
    });

    if (!res.ok) {
      return {
        ok: true,
        message: `In-app alerts active, but push server returned HTTP ${res.status}.`,
      };
    }

    if (!renderBase || !vapidKey) {
      return {
        ok: true,
        message:
          'In-app alerts active. Set VITE_RENDER_URL & VITE_VAPID_PUBLIC_KEY in Vercel for closed-app push.',
      };
    }
  } catch {
    return {
      ok: true,
      message:
        'In-app alerts active. Could not reach push server for closed-app notifications.',
    };
  }

  return { ok: true, message: 'Background & in-app push notifications active!' };
}

export async function syncTaskToPushServer(task: Task): Promise<void> {
  const renderBase = (
    (import.meta.env.VITE_RENDER_URL as string | undefined)?.trim() || ''
  ).replace(/\/$/, '');
  if (!renderBase) return;

  try {
    await fetch(`${renderBase}/api/sync-task`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task }),
    });
  } catch {
    // Ignore push server sync errors; GAS remains primary storage
  }
}

export async function fireTestNotification(): Promise<{
  ok: boolean;
  message: string;
}> {
  playReminderChime();

  if (!isNotificationsSupported()) {
    return { ok: false, message: 'Notifications are not supported in this browser.' };
  }

  if (Notification.permission === 'default') {
    await Notification.requestPermission();
  }

  if (Notification.permission !== 'granted') {
    return { ok: false, message: 'Permission blocked. Enable notifications in browser settings.' };
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      if (reg) {
        await reg.showNotification('Zero-Friction Focus', {
          body: 'Test reminder: Notifications are working!',
        });
        return { ok: true, message: 'Test notification sent!' };
      }
    }
    new Notification('Zero-Friction Focus', {
      body: 'Test reminder: Notifications are working!',
    });
    return { ok: true, message: 'Test notification sent!' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Could not display notification.',
    };
  }
}

export function clearTaskReminderStamp(taskId: string): void {
  try {
    const notified = JSON.parse(
      localStorage.getItem(NOTIFIED_CACHE_KEY) || '{}'
    ) as Record<string, string>;
    delete notified[taskId];
    localStorage.setItem(NOTIFIED_CACHE_KEY, JSON.stringify(notified));
  } catch {
    // Ignore storage errors
  }
}

export function findDueTaskReminder(tasks: Task[]): Task | null {
  const now = new Date();
  const today = getLocalDateKey(now);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const currentTime = `${hh}:${mm}`;

  let notified: Record<string, string> = {};
  try {
    notified = JSON.parse(localStorage.getItem(NOTIFIED_CACHE_KEY) || '{}');
  } catch {
    notified = {};
  }

  for (const task of tasks) {
    if (task.archived || task.completed || task.status === 'done') continue;
    if (task.dueDate && task.dueDate !== today) continue;

    const triggerTime = task.reminderTime || task.dueTime;
    if (!triggerTime || triggerTime !== currentTime) continue;

    const stamp = `${today}T${currentTime}`;
    if (notified[task.id] === stamp) continue;

    notified[task.id] = stamp;
    try {
      localStorage.setItem(NOTIFIED_CACHE_KEY, JSON.stringify(notified));
    } catch {
      // Ignore storage errors
    }

    if (isNotificationsSupported() && Notification.permission === 'granted') {
      try {
        new Notification(task.title, {
          body: task.timeSlot ? `Starts at ${task.timeSlot}` : 'Scheduled reminder',
        });
      } catch {
        // Ignore OS notification errors; in-app banner still displays
      }
    }

    return task;
  }

  return null;
}
