# AssetPassport

AssetPassport is a local Next.js and PostgreSQL workspace for the fictional North Gare SMR demo. A passport indexes recorded identity, evidence and decisions. Recorded dispositions are administrative evidence and carry no nuclear safety approval.

## Run locally

Follow [LOGIN.md](LOGIN.md) for demo accounts, startup and sign-in. The development server requires Node.js 22.12 or newer, local PostgreSQL, and the environment variables in `.env.example`. An existing PostgreSQL instance can be used with `DATABASE_URL`. Set `APP_URL` to the actual app origin for QR exports. The app places evidence and display derivatives in content-addressed private storage under `private/` by default.

The deterministic seed creates 16 FOAK components, five FOAK parent modules, and four separate NOAK components. Initial FOAK mandatory evidence is 80/102 accepted. The demo reference date is 2032-06-15 UTC. Seed reruns add missing fixtures, including the three [generated asset covers](prisma/art/README.md), and generally retain mutable demo records.

### Public demo

**Try the demo** is enabled by default on Vercel Production deployments that expose Vercel's system environment variables. Set `PUBLIC_DEMO=true` to enable it in another environment, or `PUBLIC_DEMO=false` to disable it. Use a dedicated database seeded with the fictional North Gare fixtures that is safe to publish. Guests browse with read-only access scoped to the North Gare demo projects and can open passports, timelines and existing records directly without an account or an Auth.js secret. Seeded file downloads and gallery images require the deployed app to have access to the seeded evidence objects.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Use a separate PostgreSQL database and a separate `PRIVATE_STORAGE_DIR` for destructive testing. The browser tests assume an unmodified seed and use an existing local development server when available. Set `PLAYWRIGHT_BASE_URL` to target a specific instance.

The latest local run passed lint, type checking, four unit tests, four Chromium tests, and the production build. Chromium verified the FOAK count, cover and gallery, authentication redirects, supplier isolation, generated WebP delivery, PDF output and the receipt revision at a historical cutoff. PostgreSQL migration and seeding ran against a temporary local PostgreSQL server because the Docker daemon was unavailable.

## Local backup

Pause writes and retain the database and object directory from the same point in time. With the database in Docker Compose:

```sh
docker compose exec -T db pg_dump -U modulepass -Fc modulepass > assetpassport.pg.dump
tar -czf assetpassport-files.tar.gz private/
docker compose exec -T db createdb -U modulepass modulepass_restore
docker compose exec -T db pg_restore -U modulepass -d modulepass_restore < assetpassport.pg.dump
```

Extract the object archive into a separate directory and point a separate app instance at the restored database and storage. Verify login, a seeded file download, and a pinned manifest hash before relying on the backup. Keep credentials separate.

## Implementation decisions and remaining scope

- Phase 1 uses Prisma 6 and Auth.js credentials for local accounts. Password sign-in for seeded accounts is disabled in production mode. Customer OIDC, S3-compatible storage, antivirus quarantine and protected audit storage require further implementation.
- Phases 2–3 include the visual cover, scoped register, QR, evidence review and provenance. Versioned template fields currently describe demonstration declarations. Genealogy is scoped to a passport; shared cross-fleet material associations, standalone qualification and laboratory registers, and database-recursive graph pagination remain open.
- Phases 4–5 keep logistics and manufacturing in typed-by-category records with revision rows. Historical timelines select effective and recorded cutoffs. CSV accepts a documented, unquoted five-column layout. Dedicated shipment item, custody acknowledgement, preservation plan and inspection-photo relationship models are incomplete.
- Phase 6 includes printable identity, PDF, CSV and pinned JSON. Handover manifests pin record revisions and listed evidence hashes. ZIP bundles, independent template cloning, and migration of an existing passport to a new template version remain open. NOAK seed records use separate templates and start without accepted evidence.
- Phase 7 acceptance is partial. The 10,000-passport performance target, full accessibility audit and restore rehearsal have not been verified. Register filters and pagination currently materialise the matching project scope before paging. Production security review and software validation are outside the local demo.
