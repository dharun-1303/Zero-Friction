import express from 'express';
import cors from 'cors';
import webpush from 'web-push';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';
const GAS_URL = process.env.GAS_URL || '';
const APP_URL = process.env.APP_URL || '/';
const TIMEZONE = process.env.TIMEZONE || 'Asia/Kolkata';

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
} else {
  console.warn(
    '[Push Server] Missing VAPID_PUBLIC_KEY or VAPID_PRIVATE_KEY. Generate with: npx web-push generate-vapid-keys'
  );
}

// Store active subscriptions keyed by endpoint
const subscriptions = new Map();
const cachedTasks = new Map();
const sentReminders = new Set();

function normalizeDateInTz(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dt = new Date(s);
  if (Number.isNaN(dt.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dt);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function normalizeTimeInTz(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (m) return `${m[1].padStart(2, '0')}:${m[2]}`;
  const dt = new Date(s);
  if (Number.isNaN(dt.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(dt);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hh = map.hour === '24' ? '00' : map.hour;
  return `${hh}:${map.minute}`;
}

function getNowInTimezone() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const dateStr = `${map.year}-${map.month}-${map.day}`;
  const hh = map.hour === '24' ? '00' : map.hour;
  const timeStr = `${hh}:${map.minute}`;
  return { dateStr, timeStr };
}

async function broadcastPush(payloadObj) {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return 0;
  const payload = JSON.stringify(payloadObj);
  let sentCount = 0;

  for (const [endpoint, sub] of subscriptions.entries()) {
    try {
      await webpush.sendNotification(sub, payload);
      sentCount++;
    } catch (err) {
      if (err && (err.statusCode === 404 || err.statusCode === 410)) {
        subscriptions.delete(endpoint);
      } else {
        console.error('[Push Server] Send failed:', err?.message || err);
      }
    }
  }
  return sentCount;
}

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    subscriptions: subscriptions.size,
    gasConfigured: Boolean(GAS_URL),
    timezone: TIMEZONE,
  });
});

app.post('/api/subscribe', (req, res) => {
  const sub = req.body;
  if (!sub || !sub.endpoint) {
    res.status(400).json({ status: 'error', message: 'Invalid push subscription' });
    return;
  }
  subscriptions.set(sub.endpoint, sub);
  console.log(`[Push Server] Subscribed (${subscriptions.size} total)`);
  res.json({ status: 'ok', subscribed: true });
});

app.post('/api/sync-task', (req, res) => {
  const task = req.body && (req.body.task || req.body);
  if (!task || !task.id) {
    res.status(400).json({ status: 'error', message: 'Invalid task payload' });
    return;
  }
  cachedTasks.set(String(task.id), task);
  res.json({ status: 'ok', count: cachedTasks.size });
});

app.post('/api/test-push', async (_req, res) => {
  const sent = await broadcastPush({
    title: 'Zero-Friction Focus',
    body: 'Background Web Push is working even when the app is closed!',
    url: APP_URL,
  });
  res.json({ status: 'ok', sent });
});

// Poll Google Apps Script & cached tasks every 30s for due reminders
async function checkScheduledReminders() {
  if (subscriptions.size === 0) return;

  try {
    const taskMap = new Map(cachedTasks);
    if (GAS_URL) {
      const response = await fetch(GAS_URL);
      if (response.ok) {
        const data = await response.json();
        const remoteTasks = Array.isArray(data.tasks) ? data.tasks : [];
        for (const t of remoteTasks) {
          if (t && t.id) taskMap.set(String(t.id), t);
        }
      }
    }

    const { dateStr, timeStr } = getNowInTimezone();

    for (const task of taskMap.values()) {
      if (!task || task.archived || task.completed || task.status === 'done') continue;
      const dueDate = normalizeDateInTz(task.dueDate);
      if (dueDate && dueDate !== dateStr) continue;

      const trigger = normalizeTimeInTz(task.reminderTime || task.dueTime);
      if (!trigger || trigger !== timeStr) continue;

      const dedupeKey = `${task.id}_${dateStr}_${timeStr}`;
      if (sentReminders.has(dedupeKey)) continue;
      sentReminders.add(dedupeKey);

      await broadcastPush({
        title: task.title || 'Task Reminder',
        body: task.timeSlot ? `Starts at ${task.timeSlot}` : 'Scheduled reminder',
        url: APP_URL,
      });
    }

    // Keep dedupe set bounded
    if (sentReminders.size > 500) {
      sentReminders.clear();
    }
  } catch (err) {
    console.error('[Push Server] Poll error:', err?.message || err);
  }
}

setInterval(checkScheduledReminders, 30_000);
checkScheduledReminders();

app.listen(PORT, () => {
  console.log(`[Push Server] Listening on port ${PORT} (${TIMEZONE})`);
});
