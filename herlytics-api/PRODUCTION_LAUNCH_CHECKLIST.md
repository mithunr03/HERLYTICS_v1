# HerLytics — Staging & Production Launch Checklist

> **Scope:** Phase 4, Week 12 launch preparation. No production accounts were created, and nothing has been deployed or published.

---

## 1. Completed Checks (Verified Locally)

- **Backend Production Build (`npm --prefix herlytics-api run build`):** Passed (`nest build` exit code `0`).
- **Backend Unit Tests (`npm --prefix herlytics-api test`):** Passed (`10 / 10` suites, `32 / 32` tests covering `AppController`, `AuthService`, `AssessmentService`, `ProfileService`, `CycleService`, `NutritionService`, `StorageService`, `GdprService`, `AdminService`/`RolesGuard`, and `Observability`).
- **Frontend Production Build (`npm run build`):** Passed (`tsc -b && vite build` exit code `0`).
- **Database Migrations (`npx prisma migrate deploy`):** All 6 migrations (`20261202000000_init_auth` through `20261205000200_add_password_reset_and_avatar_key`) applied cleanly to local PostgreSQL, and `npx prisma db seed` seeded 4 curated recipes.
- **Dependency Audit (`npm audit --omit=dev`):** Frontend has `0` vulnerabilities; backend transitive NestJS 10 advisories documented in [SECURITY_HARDENING.md](SECURITY_HARDENING.md).

---

## 2. Recommendations & Unresolved Owner Decisions

1. **Hosting Providers:** Select production hosts (e.g., Vercel/Cloudflare Pages for Vite frontend; Railway/Render/Fly.io for `herlytics-api` Docker container; Neon/Supabase/RDS for PostgreSQL; Upstash for Redis).
2. **Database Backups & Point-in-Time Recovery:** Enable automated daily PostgreSQL snapshots + PITR and verify restore drills before launch.
3. **Privacy Policy, Terms of Service & Medical Disclaimer:** Have legal counsel and clinical advisors review user-facing Privacy Policy, Terms, and retention windows ([DATA_RETENTION_POLICY.md](DATA_RETENTION_POLICY.md)).
4. **Inactive Account Purge Job:** Decide on the automated inactive-account deletion window (e.g. 2 years) and advance email notice policy.
5. **PHI Key Rotation / KMS:** Decide on `PHI_ENCRYPTION_KEY` rotation strategy (`v1` -> `v2` or KMS) before accumulating production assessment history.
6. **External Penetration Test:** Schedule an external OWASP/API penetration test against staging before opening to public users.

---

## 3. Exact Steps for a Human to Launch

1. **Provision Infrastructure:**
   - Provision managed PostgreSQL 16 (with TLS required) and Redis 7.
   - Provision a **private** S3-compatible bucket (block all public access) and configure CORS for `PUT` from your frontend origin.
   - Configure Resend domain verification (`EMAIL_FROM`) and Sentry project (`SENTRY_DSN`).
2. **Set Production Environment Variables (Secret Manager):**
   - Backend: `NODE_ENV=production`, `PORT=3001`, `FRONTEND_URL=https://<your-frontend-domain>`, `DATABASE_URL=postgresql://...?sslmode=require`, `REDIS_URL=rediss://...`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `PHI_ENCRYPTION_KEY` (all 64-char hex via `openssl rand -hex 32`), `COOKIE_SECURE=true`, `RESEND_API_KEY`, `EMAIL_FROM`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `SENTRY_DSN`.
   - Frontend: `VITE_API_URL=https://<your-api-domain>/v1` (no secrets).
3. **Run Migrations & Seed:**
   ```bash
   cd herlytics-api
   npx prisma migrate deploy
   npx prisma db seed
   ```
4. **Deploy Backend & Frontend:**
   - Build and deploy `herlytics-api/Dockerfile` to your container host.
   - Build and deploy the root Vite app (`npm run build` -> `dist/`) to your static host.
5. **Run Staging/Production Smoke Checks:**
   ```bash
   node herlytics-api/scripts/smoke-check.mjs https://<your-api-domain>/v1
   ```
   - Manually verify: signup -> email verification -> login -> onboarding -> assessment submit + PDF report -> cycle log + predictions -> recipe favorite -> profile export -> confirmed account deletion.
6. **Rollback Procedure:**
   - **App rollback:** Re-deploy the previous immutable Docker image tag / static build deployment.
   - **Database rollback:** Restore from the pre-deploy PostgreSQL snapshot (avoid destructive down-migrations on live PHI tables).
