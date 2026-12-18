CashFolio – Phase 3

Updating from Phase 2:
1. Upload EVERYTHING in this folder to your cashfolio GitHub repository (Add file > Upload files). Same-name files are replaced.
   firebase-config.js in this folder already contains your Firebase settings, so replacing it is safe.
2. Phones pick up the update automatically (version cashfolio-v3.0.0 in sw.js).

Setting up Premium (details in the Phase 3 guide):
3. Open "CashFolio Admin - keep private.html" on your computer (it is NOT in this folder; never upload it). Create keys.
4. Paste the public key line into config.js (PREMIUM_PUBLIC_KEY), set PRICES, PAY_LINK, SUPPORT_WHATSAPP and SUPPORT_EMAIL.
5. When ready to charge: set ENFORCE_LIMITS: true and SYNC_FOR_ALL: false in config.js, and raise VERSION in sw.js.

Privacy policy for the Play Store: https://YOUR-USERNAME.github.io/cashfolio/privacy.html
