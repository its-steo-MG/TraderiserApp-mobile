# TradeRiser Mobile App (Expo)

This is the **native mobile app** version of TradeRiser, aligned to match the **PWA (web)** experience as closely as possible.

## What was updated

- Full Expo project scaffolding (`package.json`, `app.json`, `tsconfig`, Babel, Metro)
- **Agents** screen rebuilt to match PWA:
  - Agent cards with rating, method badge, rates, limits
  - Method filters + search + sort
  - Deposit modal (payment details, copy, screenshot upload, transaction code)
  - Withdrawal modal (OTP flow)
  - Chat with agent → Customer Care
- **Suspended** screen added (same as PWA `/suspended`)
- Theme tokens already follow PWA glass / purple-pink / zinc dark design

## Run

```bash
cd powa_app   # or the folder name after unzip
npm install
npx expo start
```

Set API URL in `.env`:

```
EXPO_PUBLIC_API_BASE_URL=https://traderiserproapp.onrender.com
```

(or your LAN IP for local backend)

## Note on PWA vs App

The PWA is **Next.js (web)**. This project is **Expo / React Native**.  
UI and flows are matched (glass, colors, agents, wallet, screens), but files cannot be identical because the platforms differ.
