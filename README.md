# True Ledger – Income, Expense & EMI Tracker

Next.js 16 rebuild of True Ledger by L R Technology.

- `/` – home page (features, privacy, plans, FAQ, live demo card, QR code to open the app on a phone)
- `/app` – the ledger: dashboard, transactions, accounts, loans & EMIs, P2P lending, budgets & goals, monthly reports (CSV), settings with AES-256 locked backup / restore
- `/app?demo=1` – the same app with sample data (nothing is saved)

Data is private by design: the ledger is stored in the browser's localStorage on the user's device. No server database, no bank login.

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
```

The folder is inside OneDrive: delete `.next` before building if the build fails with an `unlink` error.

## Deploy

Every push to `main` deploys to Google Cloud Run (service `true-ledger`, project `lr-technology-sites`, region `asia-south1`) through `.github/workflows/deploy-cloud-run.yml` (Dockerfile, Next.js standalone output).

## Accounts and login

- One login at `/login` for users and the Super admin (email or mobile + password). Users go to `/app`, the Super admin to `/admin`.
- First run: open `/login` and choose **Set up the Super admin** (only possible while no admin exists; if the `ADMIN_SETUP_CODE` env var is set, the code is required).
- Data lives in the bucket set by `BLOB_BUCKET` under `true-ledger/` (`.data/` locally): `config/admin.json`, `config/index.json`, `users/<id>.json`, `ledgers/<id>.json`. Delete `config/admin.json` to reset the Super admin.
- The Super admin sees sign-up details only and can suspend, reset a password or delete an account; it can never read a user's ledger.
- A ledger left in a browser by the earlier device-only version moves into the account at first login.
