/* CashFolio settings you can change.
   After changing anything in this folder, also raise VERSION in sw.js
   so phones pick up the new files. */
window.CONFIG = {
  APP_NAME: 'CashFolio',
  VERSION: '2.0.0',

  // Free-plan limits. false = no limits (good while you test).
  // Set to true when Premium can be bought, so free users see the limits.
  ENFORCE_LIMITS: false,

  // Will be switched on by Google Play Billing or Paystack in a later phase.
  IS_PREMIUM: false,

  FREE_LIMITS: { books: 3, vehicles: 1, reminders: 3 },

  // Cloud sync and sharing (Phase 2). true = anyone signed in can use them (good while testing).
  // Set to false later so only Premium users can move books to the cloud and invite others.
  SYNC_FOR_ALL: true,

  // Default amount for the approval rule in shared books (in the book's own currency).
  APPROVAL_DEFAULT: 50000,

  DEFAULT_CURRENCY: 'NGN',
  DEFAULT_LANG: 'en',

  BACKUP_NUDGE_DAYS: 30,   // remind people to back up after this many days
  DUE_SOON_DAYS: 14,       // reminder turns amber this many days before
  DUE_SOON_KM: 500         // or this many km before
};
