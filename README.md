# StudyTube — Distraction-Free YouTube for Students

**StudyTube** gives students the best of YouTube (lectures from Physics Wallah, Khan Sir, Next Toppers, and your favorite teachers + Music & Mixes) while removing the distractions (random Shorts, clickbait recommendations, and unrelated search results).

## Core Features
1. **Home Feed (Subscribed Channels + Music & Mixes)**
   - Shows only uploads from channels you enable, plus optional Music & Mixes (`videoCategoryId=10`).
2. **Finite Shorts Feed (Ends Cleanly!)**
   - Shows **only Shorts from your enabled subscribed channels**.
   - Tracks watched Shorts so when you finish them all, it displays **"You're all caught up! End of Feed"** — zero infinite scrolling or random recommendations.
3. **Focus Shield Search**
   - Searches strictly inside your **subscribed channels** and (optionally) **Music & Mixes**.
   - Even if you search `"comedy"` or `"prank"`, non-subscribed results are blocked and the count of blocked distractions is shown.
4. **All Subscribed Channels Manager**
   - Syncs **all** your real YouTube subscriptions via Google OAuth 2.0 (whether educational or not).
   - Toggle **In Feed / Hidden** per channel and tag each as **Study**, **Music**, or **Other**.
5. **Distraction-Free Watch Page**
   - Uses `youtube-nocookie.com/embed/{id}?rel=0&modestbranding=1` with **no random related videos sidebar** — only more videos from your subscribed channels & music.
6. **Works on Web, Mobile & Desktop (PWA)**
   - Installable on Android, iOS, Windows, macOS, and Linux straight from the browser.

---

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. You can click **Try Preview Mode** immediately, or follow the steps below to connect **Live YouTube Data API v3 + Google Sign-In**.

---

## Live YouTube Data API v3 & Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create a project (e.g., `StudyTube`).
2. Open **APIs & Services → Library**, search for **YouTube Data API v3**, and click **Enable**.
3. Open **APIs & Services → Credentials → Create Credentials → API Key**. Copy this key.
4. *(For Google Sign-In subscription sync)*:
   - Configure **OAuth consent screen** (External → add your Gmail as a Test User).
   - Add scope: `https://www.googleapis.com/auth/youtube.readonly`.
   - Click **Create Credentials → OAuth client ID → Web application**.
   - Under **Authorized JavaScript origins**, add `http://localhost:5173` (and your deployed HTTPS URL later).
   - Copy the generated **Client ID**.
5. Open StudyTube → **Settings**, paste your **API Key** and **OAuth Client ID**, save, and click **Sign in with Google & Sync Subs**.

> **Privacy note:** Your API key, OAuth token, and preferences are stored only in your browser's `localStorage` and talk directly to Google's official APIs.

---

## Packaging for Mobile & Desktop (All Platforms)
- **Web / PWA (ready out of the box):** Deploy `dist/` to Vercel, Netlify, or Cloudflare Pages and install via Chrome/Edge/Safari **Add to Home Screen / Install StudyTube**.
- **Android / iOS native wrapper:** Add [Capacitor](https://capacitorjs.com/) (`npm i @capacitor/core @capacitor/cli`, `npx cap init`, `npx cap add android`).
- **Windows / Mac / Linux desktop installer:** Wrap the built `dist/` folder with **Electron** or **Tauri**.
