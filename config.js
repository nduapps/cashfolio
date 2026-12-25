/* CashFolio settings you can change.
   After changing anything in this folder, also raise VERSION in sw.js
   so phones pick up the new files. */
window.CONFIG = {
  APP_NAME: 'CashFolio',
  VERSION: '4.12.1',

  // Free-plan limits. false = no limits (good while you test).
  // Set to true when Premium can be bought, so free users see the limits.
  ENFORCE_LIMITS: false,

  // true = every user gets Premium (only for your own testing; keep false for the public).
  IS_PREMIUM: false,

  FREE_LIMITS: { books: 7, vehicles: 1, reminders: 5 },

  // Cloud sync and sharing (Phase 2). true = anyone signed in can use them (good while testing).
  // Set to false later so only Premium users can move books to the cloud and invite others.
  SYNC_FOR_ALL: true,

  // ---- Premium (Phase 3) ----
  // Prices shown on the Premium screen. Change them to what you decide to charge.
  PRICES: { monthly: '₦1,500 a month', yearly: '₦12,000 a year' },
  // Your Paystack (or other) payment page link, e.g. 'https://paystack.com/pay/cashfolio'. Leave '' to hide the Pay button.
  PAY_LINKS: { monthly: 'https://paystack.shop/pay/cashfolio-monthly', yearly: 'https://paystack.shop/pay/cashfolio-yearly' },
  // Where buyers send proof of payment. WhatsApp number with country code, no + or spaces, e.g. '2348012345678'.
  SUPPORT_WHATSAPP: '',
  SUPPORT_EMAIL: 'handyapps.mid26@gmail.com',
  // Public key from the admin tool (step: Create keys). Paste the whole { ... } here. null = unlock codes not set up yet.
  PREMIUM_PUBLIC_KEY: {"kty":"EC","crv":"P-256","x":"fsT8MeKb3eVvviXk5FOlW8AlzqHNXA04PPidRiPHEu8","y":"2lMZEtj7RdqxtTh0xyrMNmjax7HTc2J7lhcy9zcayn0"},

  // Default amount for the approval rule in shared books (in the book's own currency).
  APPROVAL_DEFAULT: 50000,

  DEFAULT_CURRENCY: 'NGN',
  DEFAULT_LANG: 'en',

  BACKUP_NUDGE_DAYS: 30,   // remind people to back up after this many days
  DUE_SOON_DAYS: 14,       // reminder turns amber this many days before
  DUE_SOON_KM: 500         // or this many km before
};
