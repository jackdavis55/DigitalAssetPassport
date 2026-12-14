# Sign in to AssetPassport

Open [http://localhost:3000/login](http://localhost:3000/login). Enter `admin@modulepass.test` and the demo password `NorthGare2032!`, then select **Sign in**. The project overview opens after sign-in.

## Demo accounts

All six accounts use the same local demo password, `NorthGare2032!`.

| Email | Role |
| --- | --- |
| `admin@modulepass.test` | Project administrator |
| `reviewer@modulepass.test` | Quality reviewer |
| `supplier@modulepass.test` | Northshore supplier contributor |
| `coordinator@modulepass.test` | Handover coordinator |
| `auditor@modulepass.test` | Project auditor |
| `viewer@modulepass.test` | Project viewer |

Use the initials menu in the top bar to sign out or switch accounts. The Northshore supplier account is scoped to its assigned North Gare FOAK assets.

## Start the app locally

From the project directory, with Node.js 22.12 or newer and Docker running, run these commands on a fresh checkout.

```sh
cp -n .env.example .env
npm ci
docker compose up -d --wait db
npm run db:migrate
npm run db:seed
npm run dev
```

Open the **Local** URL printed by Next.js and add `/login` if needed. When port 3000 is busy, Next.js may choose another port.

If sign-in fails, check that PostgreSQL is running, the seed command completed, and `DEMO_AUTH=true` is set in `.env`. Restart the development server after changing environment variables. The seeded credentials work with `npm run dev`. Production mode disables demo sign-in.

North Gare SMR and its records are fictional. The workspace manages administrative evidence. Nuclear safety approval is outside its purpose.
