/* CashFolio settings you can change.
   After changing anything in this folder, also raise VERSION in sw.js
   so phones pick up the new files. */
window.CONFIG = {
  APP_NAME: 'CashFolio',
  VERSION: '1.0.0',

  // Free-plan limits. false = no limits (good while you test).
  // Set to true when Premium can be bought, so free users see the limits.
  ENFORCE_LIMITS: false,

  // Will be switched on by Google Play Billing or Paystack in a later phase.
  IS_PREMIUM: false,

  FREE_LIMITS: { books: 3, vehicles: 1, reminders: 3 },

  DEFAULT_CURRENCY: 'NGN',
  DEFAULT_LANG: 'en',

  BACKUP_NUDGE_DAYS: 30,   // remind people to back up after this many days
  DUE_SOON_DAYS: 14,       // reminder turns amber this many days before
  DUE_SOON_KM: 500         // or this many km before
};
