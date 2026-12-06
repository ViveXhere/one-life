# ONE BREATH: NO RESPAWN

A mobile-first 3D Three.js First-Person Shooter with Google Sign-In authentication, strict single-life permadeath persisted in Cloud Firestore, a 6-chapter underground bunker campaign (**Sector-09 / Project HELIOS**), 4 progressive weapon levels, and a global leaderboard.

---

## Core Gameplay & Features

- **Strict Single-Life Permadeath:** Every Gmail account receives one life across the entire campaign. Falling in combat permanently locks the account as `DEAD` in Firestore and displays the Memorial Screen.
- **6-Chapter Campaign:**
  1. **The Awakening** — Sub-Level 3 Quarantine
  2. **Silent Archive** — Biometrics Vault
  3. **The Ambush** — Reactor Core
  4. **Blackout Tunnels** — Coolant Ducts
  5. **Command Nexus** — OMEGA-AI Mainframe
  6. **Last Breath** — Surface Exit Elevator
- **4-Level Weapon Arsenal:** Unlock and switch between progressive tiers (`1`–`4` keys or tap the weapon card in-game):
  - **Lv.1 — MK-18 Carbine** (Start)
  - **Lv.2 — VX-9 Tactical** (3 Kills or Chapter 2)
  - **Lv.3 — APEX-47 Rifle** (7 Kills or Chapter 4)
  - **Lv.4 — HELIOS Rail-Rifle** (12 Kills or Chapter 5)
- **Mobile & Desktop Controls:** Floating left-half virtual touch joystick, right-half drag camera look, `FIRE` / `RELOAD` / `JUMP` buttons, plus full desktop WASD + Pointer Lock support.

---

## Publish via GitHub Pages (Step-by-Step)

This repository includes a preconfigured GitHub Actions workflow at `.github/workflows/deploy.yml` and dynamic Vite `base` support in `vite.config.ts`.

### 1. Push Code to GitHub
Create a new repository on GitHub (e.g., `one-breath-fps`) and push this project to the `main` branch:

```bash
git init
git add .
git commit -m "Initial commit: ONE BREATH FPS"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

### 2. Enable GitHub Pages
1. Make sure your repository is **Public** (GitHub Free does not support GitHub Pages on Private repositories — change via **Settings → Danger Zone → Change repository visibility**).
2. Open **Settings → Pages** and under **Build and deployment → Source**, select **GitHub Actions** (the workflow also sets `enablement: true` automatically).
3. Wait ~1–2 minutes for the **Deploy ONE BREATH to GitHub Pages** workflow to finish under the **Actions** tab.
4. Your live game URL will appear as:
   `https://<YOUR_USERNAME>.github.io/<YOUR_REPO>/`

### 3. Authorize Your GitHub Pages Domain in Firebase Auth (Required)
Google Sign-In blocks unknown domains by default:
1. Open the [Firebase Console](https://console.firebase.google.com/) and select your project.
2. Go to **Authentication → Settings → Authorized domains**.
3. Click **Add domain** and enter:
   `<YOUR_USERNAME>.github.io`
4. Ensure Firestore rules from `firestore.rules` are deployed to your Firebase project (`firebase deploy --only firestore:rules` if managing manually).

---

## Local Development

```bash
npm install
npm run dev
```

Build and type-check locally:

```bash
npm run lint
npm run build
```
