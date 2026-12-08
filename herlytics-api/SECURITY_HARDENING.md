# HerLytics API — Security Hardening & Review Summary

> **Scope:** Phase 4, Week 11 security review of `herlytics-api` and frontend integration. This document records concrete findings and hardening controls; automated scans and checklists do **not** prove an application is free of vulnerabilities. External penetration testing is recommended before production launch.

---

## 1. Findings by Severity

### High
- **Transitive Dependency Advisories in NestJS 10 (`body-parser`, `multer`, `lodash` via `@nestjs/platform-express` / `@nestjs/config`):**
  - *Status:* Non-breaking fixes applied via `npm audit fix`; remaining advisories require a major framework upgrade (`@nestjs/core@12`). Note that `multer` multipart file uploads are **not** used (avatar uploads use direct-to-S3 presigned URLs), and JSON body size is explicitly capped at `100kb` in `src/main.ts`.
  - *Action:* Plan major NestJS upgrade in a dedicated maintenance window and verify with integration tests.

### Medium
- **Production PostgreSQL TLS & Secure Cookie Enforcement:**
  - *Finding:* `env.validation.ts` previously allowed `COOKIE_SECURE=false` or a `DATABASE_URL` without `sslmode=require` even when `NODE_ENV=production`.
  - *Fix Applied:* `validateEnv()` now throws at startup in `production` if `COOKIE_SECURE === 'false'` or if `DATABASE_URL` lacks `sslmode=require|verify-ca|verify-full`.
- **Single-Version PHI Encryption Key (`v1`):**
  - *Finding:* `PhiEncryptionService` currently reads a single `PHI_ENCRYPTION_KEY` from environment variables.
  - *Action:* Before production launch, support multi-key decryption (`v1` + `v2`) or a cloud KMS envelope key so `PHI_ENCRYPTION_KEY` can be rotated without breaking reads of historical assessments.

### Low / Informational
- **Database Access & SQL Safety:**
  - *Review:* All database queries use Prisma ORM parameterized queries. The only raw query (`SELECT 1` in `ObservabilityController`) uses Prisma's tagged template literal ``this.prisma.$queryRaw`SELECT 1` `` with zero user input.
- **OWASP Top 10 Summary:**
  - *Broken Access Control:* Global `JwtAuthGuard` + `RolesGuard` (re-verifying live DB `role` and `deletedAt`), user-scoped `where: { userId }` on assessments, cycles, profile, favorites, and GDPR endpoints, plus `avatars/<userId>/` prefix check.
  - *Cryptographic Failures:* `bcrypt` (cost `12`), SHA-256 hashed refresh/verification/reset tokens, AES-256-GCM PHI encryption, `httpOnly` + `SameSite=Strict` + `Secure` refresh cookies.
  - *Injection & Validation:* Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`).
  - *Rate Limiting & Headers:* Redis-backed `ThrottlerGuard` (`10/15m` auth, `5/1h` assessment, `60/1m` default), `helmet()` CSP/HSTS/referrer headers, `100kb` body limit.

---

## 2. Secrets Rotation Procedure

1. **`JWT_SECRET` & `JWT_REFRESH_SECRET`:**
   - Generate new 256-bit secrets (`openssl rand -hex 32`), update the secret manager, and perform a rolling restart. Note: rotating `JWT_SECRET` immediately invalidates active 15-minute access tokens (clients recover seamlessly via `/v1/auth/refresh`).
2. **`PHI_ENCRYPTION_KEY`:**
   - Do **not** overwrite in-place without re-encrypting existing `assessment_submissions.encryptedAnswers` and `risk_results.encryptedResult` rows (or adding a `v2` key entry in `PhiEncryptionService` while keeping `v1` for decryption during migration).
3. **Database & Redis Credentials (`DATABASE_URL`, `REDIS_URL`):**
   - Rotate via managed provider / PostgreSQL `ALTER USER` and update secret store during a rolling deploy.
4. **External Providers (`RESEND_API_KEY`, `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`, `SENTRY_DSN`):**
   - Issue a new key in the provider console, deploy updated env var, verify health/logs, then revoke the old key.

---

## 3. PostgreSQL TLS Configuration

- **Local Development (Docker Compose):** Uses local loopback `localhost:5433` without TLS.
- **Staging / Production:** `DATABASE_URL` **must** include `?sslmode=require` (or `sslmode=verify-full` with CA cert mounted), enforced by `validateEnv()` when `NODE_ENV=production`.

---

## 4. Items Requiring External Security Review

1. Independent **OWASP / penetration test** against staging (auth, refresh-token rotation, IDOR on `/cycle/:id`, `/assessment/:id/report`, `/profile/avatar`, and `/admin/*`).
2. **Cloud infrastructure & S3 bucket policy audit** (verify public access block is enabled on the avatar bucket and TLS-only bucket policies are enforced).
3. **Privacy / legal compliance review** (HIPAA / GDPR / local health-data regulations) by qualified counsel.
