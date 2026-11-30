import { Task } from '../types';
import { getLocalDateKey } from '../utils/date';

const NOTIF_ENABLED_KEY = 'zff_notifications_enabled';
const NOTIFIED_CACHE_KEY = 'zff_notified_tasks';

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

export async function enableBrowserNotifications(): Promise<{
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
      message: 'Notification permission was denied in browser settings.',
    };
  }

  setNotificationsEnabled(true);

  // Attempt push subscription registration gracefully without throwing console errors
  try {
    let subscriptionPayload: Record<string, unknown> = {
      permission: 'granted',
      userAgent: navigator.userAgent,
    };

    if ('serviceWorker' in navigator && 'PushManager' in window) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        const existing = await reg.pushManager.getSubscription();
        if (existing) {
          subscriptionPayload = { subscription: existing.toJSON() };
        }
      }
    }

    await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subscriptionPayload),
    });
  } catch {
    // Local notifications remain active even if /api/subscribe is unavailable offline
  }

  return { ok: true, message: 'Reminders enabled for scheduled tasks.' };
}

export function checkDueTaskReminders(tasks: Task[]): void {
  if (!isNotificationsSupported()) return;
  if (Notification.permission !== 'granted' || !isNotificationsEnabled()) return;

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

  let changed = false;
  for (const task of tasks) {
    if (task.archived || task.completed) continue;
    if (task.dueDate !== today || !task.dueTime) continue;
    if (task.dueTime !== currentTime) continue;

    const stamp = `${today}T${currentTime}`;
    if (notified[task.id] === stamp) continue;

    try {
      new Notification('Zero-Friction Focus', {
        body: task.title,
      });
      notified[task.id] = stamp;
      changed = true;
    } catch {
      // Ignore notification construction errors on restricted platforms
    }
  }

  if (changed) {
    try {
      localStorage.setItem(NOTIFIED_CACHE_KEY, JSON.stringify(notified));
    } catch {
      // Ignore storage errors
    }
  }
}
