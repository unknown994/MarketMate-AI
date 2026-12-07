# MarketMate AI

MarketMate AI is a marketing workspace for small businesses. The TypeScript/React frontend is in `frontend/`; the Python/FastAPI API is in `backend/`. It uses Firebase Authentication and Firestore for accounts and persistence, Gemini for AI generation, and Recharts for analytics.

## Requirements

- Node.js 22 LTS (or newer supported LTS) and npm
- Python 3.12
- A Firebase project with Email/Password Authentication and Firestore enabled
- A Google Gemini API key

## Local development

In terminal 1, start the API:

```sh
cd backend
cp .env.example .env
python3.12 -m venv .venv
source .venv/bin/activate
pip install --require-hashes -r requirements-dev.lock
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In terminal 2, start the frontend:

```sh
cd frontend
cp .env.example .env
npm ci
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). Local demo authentication is available only in the Vite development server; demo accounts and saved records remain in that browser's local storage. Demo AI responses are labeled `DEMO SUGGESTION`.

## Configure Firebase and Gemini

1. Create a Firebase project, enable Email/Password Authentication and email verification, and create a Firestore database. Add the production frontend domain to Firebase Authentication's authorized domains and configure the verification-email template.
2. Deploy [`firestore.rules`](./firestore.rules).
3. Copy the Firebase web config into `frontend/.env` as `VITE_FIREBASE_*`.
4. Put the Gemini key in `backend/.env` as `GEMINI_API_KEY`. It must never be placed in a `VITE_*` variable.
5. Set `FIREBASE_PROJECT_ID` in the API environment. For local development, set `FIREBASE_SERVICE_ACCOUNT_JSON` to a service-account JSON value. In a cloud runtime, prefer its managed service identity / Application Default Credentials.
6. Configure a production frontend origin and API hostname using the production variables below.

## Production configuration

The selected deployment target is Firebase Hosting for the SPA and Cloud Run for FastAPI. [`firebase.json`](./firebase.json) provides the SPA fallback, API rewrite, immutable asset caching, and basic transport/security headers. The rewrite expects a public Cloud Run service named `marketmate-api` in `us-central1`; change those values in `firebase.json` if your selected region differs.

The API refuses to start in production unless its critical settings are present. Configure these as Cloud Run environment variables/secrets, not committed files:

```text
APP_ENV=production
DEMO_MODE=false
GEMINI_API_KEY=<secret>
FIREBASE_PROJECT_ID=<firebase-project-id>
CORS_ORIGINS=https://<frontend-domain>
ALLOWED_HOSTS=<api-domain>
```

The frontend production build must receive:

```text
VITE_API_URL=https://<api-domain>
VITE_FIREBASE_API_KEY=<firebase-web-config>
VITE_FIREBASE_AUTH_DOMAIN=<firebase-auth-domain>
VITE_FIREBASE_PROJECT_ID=<firebase-project-id>
VITE_FIREBASE_APP_ID=<firebase-app-id>
```

Leave `VITE_API_URL` empty for the configured same-origin Firebase Hosting rewrite. Production never enables the local demo-auth fallback. The API hides interactive documentation in production, checks trusted hosts and exact HTTPS CORS origins, rejects oversized request bodies, adds security headers, and exposes `/api/health` and `/api/health/ready`.

New production accounts must verify their email before signing in. Registration requires at least eight characters; Firebase web configuration is public client configuration, while the Gemini key and Firebase Admin credentials must remain server-side.

### Firebase Hosting + Cloud Run deployment

1. Select the Firebase project with `firebase login` and `firebase use --add`. Set up Firebase Authentication, Firestore, and a production domain. Enable the Email/Password provider and email verification; add the Hosting domain to Authentication's authorized domains.
2. Create a Cloud Run runtime service account with the minimum required Firebase Authentication Admin and Datastore User roles. Prefer Cloud Run Application Default Credentials; do not upload a service-account JSON file.
3. Store the Gemini key in Google Secret Manager, then deploy `backend/` as the public `marketmate-api` Cloud Run service in `us-central1`. Configure `APP_ENV=production`, `DEMO_MODE=false`, `FIREBASE_PROJECT_ID`, `CORS_ORIGINS`, and `ALLOWED_HOSTS` using the production domain(s); map the Secret Manager value to `GEMINI_API_KEY`. The service is publicly reachable for Firebase Hosting rewrites, while workspace endpoints require verified Firebase ID tokens.
4. Build and deploy the frontend after Cloud Run is ready:

   ```sh
   cd frontend
   npm ci
   npm run build
   cd ..
   firebase deploy --only hosting
   ```

5. Validate the Firestore rules with the Firebase Emulator before deploying them separately with `firebase deploy --only firestore:rules`. Check the deployed `/api/health/ready` endpoint, registration/email verification, account deletion, and AI generation before inviting users.

The app container runs as a non-root user. Configure a distributed request-rate limit and WAF before public launch; the built-in AI limit is per API process and is not a substitute for gateway-level abuse protection when scaling horizontally.

Before publicly launching, supply the real support address, legal business identity, jurisdiction, privacy/terms copy, and a domain you control. The product currently drafts content and analyzes manually entered campaign data; it does not publish to social platforms or import platform analytics.

## Checks

```sh
cd frontend
npm ci
npm run typecheck
npm test
npm run lint
npm run build
npm audit
```

```sh
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install --require-hashes -r requirements-dev.lock
pytest -q
pip-audit -r requirements.lock
```
