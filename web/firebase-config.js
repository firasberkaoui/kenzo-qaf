/* Firebase settings for this app. They are not secret: the security rules protect the data.
   Firebase console → Project settings → General → Your apps → Web app → SDK setup and configuration → Config */
self.FIREBASE_CONFIG = {
  apiKey: "PASTE_API_KEY",
  authDomain: "PASTE_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID"
};
/* Firebase console → Project settings → Cloud Messaging → Web configuration → Web Push certificates → Key pair */
self.VAPID_KEY = "PASTE_VAPID_KEY";
