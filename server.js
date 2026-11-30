const express = require('express');
const cors = require('cors');
const webpush = require('web-push');

const app = express();
app.use(cors());
app.use(express.json());

// Environment variables configured in Render Dashboard
const GAS_URL = process.env.GAS_URL; // Your Google Apps Script /exec URL
const CRON_SECRET = process.env.CRON_SECRET || 'my-secret-123';
const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY;

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails('mailto:you@example.com', VAPID_PUBLIC, VAPID_PRIVATE);
}

// Store push subscriptions in memory (or save to a 'Subscriptions' tab in Google Sheets)
let subscriptions = [];

// 1. Frontend registers device for Web Push notifications
app.post('/api/subscribe', (req, res) => {
  const sub = req.body;
  if (!subscriptions.find(s => s.endpoint === sub.endpoint)) {
    subscriptions.push(sub);
  }
  res.status(201).json({ status: 'subscribed' });
});

// 2. Cron endpoint hit every 5 minutes by cron-job.org
app.get('/api/check-reminders', async (req, res) => {
  if (req.query.secret !== CRON_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    // Fetch current tasks from Google Sheets via Apps Script
    const sheetRes = await fetch(GAS_URL);
    const { tasks } = await sheetRes.json();

    const now = new Date();
    // Convert to IST (UTC+5:30)
    const istNow = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
    const todayStr = istNow.toISOString().split('T')[0];
    const currentMinutes = istNow.getUTCHours() * 60 + istNow.getUTCMinutes();

    let triggered = 0;

    for (const task of tasks) {
      if (task.status === 'DONE' || task.notified || task.dueDate !== todayStr || !task.timeSlot) {
        continue;
      }

      const match = String(task.timeSlot).match(/(\d{1,2}):(\d{2})/);
      if (!match) continue;

      const taskMinutes = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);

      // Alert if task starts within the next 10 minutes
      if (taskMinutes >= currentMinutes && taskMinutes <= currentMinutes + 10) {
        const payload = JSON.stringify({
          title: `⏰ ${task.title}`,
          body: task.description || `Scheduled for ${task.timeSlot}`
        });

        // Send Web Push to all subscribed devices
        for (const sub of subscriptions) {
          await webpush.sendNotification(sub, payload).catch(() => {});
        }

        // Mark task as notified in Google Sheets
        await fetch(GAS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'UPDATE',
            task: { ...task, notified: true }
          })
        });

        triggered++;
      }
    }

    res.json({ status: 'ok', checked: tasks.length, triggered });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Reminder backend running on port ${PORT}`));