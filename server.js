import express from 'express';
import cors from 'cors';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

const app = express();
app.use(cors());
app.use(express.json());

const GAS_URL = process.env.GAS_URL;
const CRON_SECRET = process.env.CRON_SECRET || 'focus2026';
const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY;

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails('mailto:admin@zero-friction.app', VAPID_PUBLIC, VAPID_PRIVATE);
}

let subscriptions = [];

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Zero-Friction Focus Reminder Backend',
    activeSubscriptions: subscriptions.length
  });
});

app.post('/api/subscribe', (req, res) => {
  const sub = req.body;
  if (!sub || !sub.endpoint) {
    return res.status(400).json({ error: 'Invalid subscription payload' });
  }
  const exists = subscriptions.some(s => s.endpoint === sub.endpoint);
  if (!exists) {
    subscriptions.push(sub);
  }
  res.status(201).json({ status: 'subscribed', count: subscriptions.length });
});

app.post('/api/test-push', async (req, res) => {
  if (subscriptions.length === 0) {
    return res.status(400).json({ error: 'No devices subscribed yet. Enable notifications in the app first.' });
  }

  const payload = JSON.stringify({
    title: 'Zero-Friction Focus',
    body: 'Background push notifications are connected and working!'
  });

  let sent = 0;
  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification(sub, payload);
      sent++;
    } catch (err) {
      if (err.statusCode === 410 || err.statusCode === 404) {
        subscriptions = subscriptions.filter(s => s.endpoint !== sub.endpoint);
      }
    }
  }
  res.json({ status: 'ok', sent });
});

app.get('/api/check-reminders', async (req, res) => {
  if (req.query.secret !== CRON_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!GAS_URL) {
    return res.status(500).json({ error: 'GAS_URL environment variable not set' });
  }

  try {
    const sheetRes = await fetch(GAS_URL);
    const data = await sheetRes.json();
    const tasks = data.tasks || [];

    const now = new Date();
    const istNow = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
    const todayStr = istNow.toISOString().split('T')[0];
    const currentMinutes = istNow.getUTCHours() * 60 + istNow.getUTCMinutes();

    let triggered = 0;

    for (const task of tasks) {
      if (task.status === 'DONE' || task.notified || task.dueDate !== todayStr) {
        continue;
      }

      const targetTime = task.reminderTime || task.timeSlot;
      if (!targetTime) continue;

      const match = String(targetTime).match(/(\d{1,2}):(\d{2})/);
      if (!match) continue;

      const triggerMinutes = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);

      if (currentMinutes >= triggerMinutes && currentMinutes <= triggerMinutes + 5) {
        const pushPayload = JSON.stringify({
          title: `⏰ ${task.title}`,
          body: task.description
            ? `${task.description} (${task.timeSlot || targetTime})`
            : `Scheduled for ${task.timeSlot || targetTime}`
        });

        for (const sub of subscriptions) {
          try {
            await webpush.sendNotification(sub, pushPayload);
          } catch (err) {
            if (err.statusCode === 410 || err.statusCode === 404) {
              subscriptions = subscriptions.filter(s => s.endpoint !== sub.endpoint);
            }
          }
        }

        await fetch(GAS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'UPDATE',
            task: { id: task.id, notified: true }
          })
        });

        triggered++;
      }
    }

    res.json({
      status: 'ok',
      istTime: `${String(istNow.getUTCHours()).padStart(2, '0')}:${String(istNow.getUTCMinutes()).padStart(2, '0')}`,
      checked: tasks.length,
      triggered
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Reminder backend listening on port ${PORT}`));