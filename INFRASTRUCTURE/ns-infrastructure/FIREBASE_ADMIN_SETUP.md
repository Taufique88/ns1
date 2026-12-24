# Firebase Admin Setup

The website can display the bundled listings without Firebase. The admin panel needs a Firebase project before login, listing edits, and photo uploads can work.

## 1. Add the Firebase Web App configuration

In Firebase Console, create or open a project, register a Web App, and copy its configuration into `js/firebase-config.js`:

```js
window.NS_FIREBASE_CONFIG = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

Replace every `YOUR_...` value with the Web App values from Firebase Console. These Web App settings are intended for client-side use; never put a service-account key or other private credential in this file.

## 2. Enable administrator sign-in

1. In Firebase Console, open **Authentication → Sign-in method** and enable **Email/Password**.
2. Under **Users**, add the administrator account.
3. Copy that account's UID.

## 3. Create the Firestore database and admin record

Create a Firestore database, then create a document at `admins/{UID}`, replacing `{UID}` with the administrator UID from Authentication. The document may be empty; the admin panel checks that this document exists before granting access.

Firestore rules must allow public reads of `properties`, restrict property writes to signed-in users with an `admins/{UID}` document, allow an administrator to read their own admin document, and deny other access. Do not allow clients to create or modify admin documents.

## 4. Enable Storage for property photos

Enable Firebase Storage and publish the rules from `storage.rules` in **Storage → Rules**. Set the Web App's `storageBucket` value in `js/firebase-config.js` to the bucket shown in Firebase Console.

## 5. Verify the setup

Reload `admin/index.html`. The **Firebase setup required** notice should disappear once the Web App config and Firebase services are available. Sign in with the administrator account. If access is denied, verify the UID document and Firestore rules.

The public website reads Firestore listings when Firebase is configured and falls back to `data/properties.json` when it is not. Publish the site again after changing the Web App config.
