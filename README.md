# Zero-Friction Focus

A lightweight, mobile-first personal To-Do web application built with React (Vite), TypeScript, and Tailwind CSS, designed for Vercel hosting with a Google Apps Script + Google Sheets backend.

## Features

- **Habit / Streak Strip**: Daily toggle pills (Workout, Read 20m, Deep Work, Hydrate) that auto-reset daily based on local date.
- **Top 3 Focus Bar**: Pinned section hard-capped at 3 active tasks so you never overcommit.
- **3 Task Buckets**: Responsive columns (desktop) and tabs (mobile) for **Quick Wins (<15m)**, **Personal & Errands**, and **Waiting On**.
- **Waiting-On Age Badge**: Automatically displays how many days ago each "Waiting On" task was created (e.g., `Today`, `1d ago`, `4d ago`).
- **Keyboard-First Quick Capture**:
  - Press `/` or `n` anywhere to focus the quick-add input.
  - Inline smart tags on submit:
    - `!1` — Pin to **Top 3** (shows a gentle alert if 3 tasks are already pinned).
    - `#quick` — Route to **Quick Wins (<15m)**.
    - `@wait` — Route to **Waiting On**.
    - Default — Route to **Personal & Errands**.
- **End-of-Day Reset**: One-click button that marks completed tasks as `Archived` (hiding them from the board while keeping them in Google Sheets) and rolls active tasks forward.
- **Optimistic UI & Offline Queue**: Instant local updates cached in `localStorage`, synced in the background to Google Apps Script using `Content-Type: text/plain;charset=utf-8` to avoid CORS preflight issues.

## Google Apps Script + Google Sheets Setup

1. Create a new **Google Sheet**.
2. Open **Extensions → Apps Script**.
3. Replace the default code in `Code.gs` with the contents of [`gas/Code.gs`](./gas/Code.gs) and save.
4. Click **Deploy → New deployment**:
   - **Select type**: Web app
   - **Execute as**: Me
   - **Who has access**: Anyone
5. Authorize the script when prompted and copy the **Web App URL** (`https://script.google.com/macros/s/.../exec`).

## Local Development

```bash
npm install
cp .env.example .env.local
# Optionally paste your Web App URL into .env.local as VITE_GAS_URL
npm run dev
```

You can also paste or update the Web App URL at any time inside the app's **Settings** modal (stored in `localStorage`).

## Deploying to Vercel

1. Push this directory to a Git repository (or deploy via `vercel`).
2. Add the environment variable `VITE_GAS_URL` in your Vercel project settings with your Apps Script Web App URL.
3. Build command: `npm run build` | Output directory: `dist`.
