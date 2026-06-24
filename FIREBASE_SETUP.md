# Firebase Setup — ChixatSlimFit

## Project
- **Firebase Project**: chixathair
- **Account**: netbiz0925@gmail.com
- **Admin UID**: `urwervtsz2d7wioD792Bsxlaf3l1`

## Config Applied

These values are in `.env`:

```env
VITE_FIREBASE_API_KEY=YOUR_API_KEY
VITE_FIREBASE_AUTH_DOMAIN=YOUR_PROJECT.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET=YOUR_PROJECT.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=YOUR_SENDER_ID
VITE_FIREBASE_APP_ID=YOUR_APP_ID
```

## Steps to Complete (Do These in Firebase Console)

### 1. Enable Authentication
- Go to **Authentication** → **Sign-in method**
- Enable **Email/Password** provider
- Go to **Users** tab → **Add user**
- Create an admin account (e.g. `admin@chixatslimfit.com` with a strong password)

### 2. Create Firestore Database
- Go to **Firestore Database** → **Create database**
- Start in **production mode**
- Choose a location (e.g. `europe-west` or `us-central`)

### 3. Deploy Security Rules
- Go to **Firestore Database** → **Rules**
- Replace with the contents of `firestore.rules` in this project
- Click **Publish**

### 4. Seed Products
- Once deployed, log in to the Admin Dashboard (footer link)
- Click **"Seed from Website"** to copy hardcoded products into Firestore

## Accessing Admin Dashboard

- Scroll to the **footer** of the website
- Click **"Admin"** link in the bottom bar
- Log in with the admin email/password created in Step 1

## Features

- **Admin Login** — Email/password via Firebase Auth
- **View Products** — See all products from Firestore in a table
- **Add Products** — Add new products with name, price, category, sizes, colors, image URLs, video URL
- **Delete Products** — Remove products permanently from Firestore
- **Seed** — One-click import of hardcoded products into Firestore

## Security

- Firestore rules restrict **writes** to Admin UID only
- **Reads** are public (so products show on the website)
- Admin panel checks UID on the client side too

## Installed Skills

`.agents/skills/` contains Firebase skills for future agent sessions:
- `firebase-basics`, `firebase-firestore`, `firebase-auth-basics`
- `firebase-hosting-basics`, `firebase-data-connect`
- `firebase-remote-config-basics`, `firebase-crashlytics`
- `firebase-app-hosting-basics`, `firebase-ai-logic-basics`
- `firebase-security-rules-auditor`
