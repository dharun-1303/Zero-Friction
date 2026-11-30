# Out-of-App Background Push Server (Render)

Because browsers stop JavaScript timers when a PWA or tab is closed, out-of-app notifications require a lightweight push server to send Web Push messages to `public/sw.js`.

## 1. Generate VAPID Keys
Run once locally:
```bash
npx web-push generate-vapid-keys
```

## 2. Deploy `push-server/` to Render
1. Create a new **Web Service** on [Render](https://render.com) pointing to this repository, with **Root Directory** set to `push-server`.
2. **Build Command:** `npm install`
3. **Start Command:** `npm start`
4. Add **Environment Variables** on Render:
   - `VAPID_PUBLIC_KEY` = *(from step 1)*
   - `VAPID_PRIVATE_KEY` = *(from step 1)*
   - `VAPID_SUBJECT` = `mailto:your-email@example.com`
   - `GAS_URL` = *(your Google Apps Script Web App URL)*
   - `APP_URL` = *(your Vercel app URL)*
   - `TIMEZONE` = `Asia/Kolkata` *(or your IANA timezone)*

## 3. Connect Vercel Frontend to Render
Add these two **Environment Variables** in Vercel Project Settings and **redeploy**:
- `VITE_RENDER_URL` = `https://your-render-service.onrender.com`
- `VITE_VAPID_PUBLIC_KEY` = *(same `VAPID_PUBLIC_KEY` from step 1)*

## 4. Enable on Your Phone
1. Install the PWA on Android/iPhone (`Install App` or `Share → Add to Home Screen`).
2. Open the app → tap **Enable Alerts** (or **Settings → Notifications → Enable**).
3. Your device is now subscribed to background push notifications even when the app is closed.
