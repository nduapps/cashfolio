/* CashFolio cloud settings.
   Leave as null to keep the app on the phone only (no sign-in, no sync).
   To switch on sign-in, sync and sharing, replace null with the settings
   Firebase gives you (see the Phase 2 guide, Part B, step 6). It looks like this:

window.FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "cashfolio-12345.firebaseapp.com",
  projectId: "cashfolio-12345",
  storageBucket: "cashfolio-12345.firebasestorage.app",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
*/
window.FIREBASE_CONFIG = null;
