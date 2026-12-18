CashFolio – Phase 2 (offline first, optional cloud sync and sharing)

Updating from Phase 1:
1. Upload EVERYTHING in this folder to your cashfolio GitHub repository (Add file > Upload files). Same-name files are replaced.
2. The app keeps working on the phone only until you set up Firebase.

Switching on sign-in, sync and sharing (details in the Phase 2 guide):
3. Create a Firebase project; switch on Google and Email/Password sign-in.
4. Add YOUR-USERNAME.github.io to Authentication > Settings > Authorised domains.
5. Create a Firestore database (Standard, production mode) and paste firestore.rules into the Rules tab, then Publish.
6. Register a web app and paste its settings into firebase-config.js.
7. Raise VERSION in sw.js (e.g. cashfolio-v2.0.1) so phones update.

Settings such as free-plan limits and SYNC_FOR_ALL are in config.js.
The source folder holds readable code for cloud.bundle.js; the app does not load it.
