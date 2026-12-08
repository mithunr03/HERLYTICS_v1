# HerLytics — Data Retention & Deletion Policy (Technical Specification)

> **Note:** This document describes the technical retention and deletion behavior implemented in `herlytics-api`. It is not legal advice and does not constitute formal GDPR, HIPAA, or regional regulatory compliance certification.

---

## 1. Data Categories & Retention Schedule

| Data Category | Storage Location | Active Retention | Deletion / Expiry Behavior |
|---|---|---|---|
| **Account & Credentials** (`users`) | PostgreSQL | While account is active | Permanently deleted on user request (`DELETE /v1/gdpr/account`) |
| **User Profile** (`user_profiles`) | PostgreSQL | While account is active | Cascade-deleted with `users` |
| **Assessments & Results** (`assessment_submissions`, `risk_results`) | PostgreSQL (AES-256-GCM encrypted payloads) | While account is active | Cascade-deleted with `users` |
| **Cycle Logs** (`cycle_logs`) | PostgreSQL | While account is active | Cascade-deleted with `users` |
| **Saved Recipe Favorites** (`recipe_favorites`) | PostgreSQL | While account is active | Cascade-deleted with `users` |
| **Profile Avatar Objects** (`avatars/<userId>/*`) | Private S3-compatible bucket | While account is active | Best-effort deleted from object storage on account deletion |
| **Refresh Tokens** (`refresh_tokens`) | PostgreSQL (SHA-256 hashed) | 7 days (configurable via `JWT_REFRESH_TTL_DAYS`) | Revoked on rotation/logout/password reset; cascade-deleted with `users` |
| **Email Verification & Password Reset Tokens** | PostgreSQL (SHA-256 hashed) | 24h (verification) / 1h (reset) | Marked `usedAt` on use; cascade-deleted with `users` |
| **Audit Logs** (`audit_logs`) | PostgreSQL | Retained for security/integrity | `userId`, `ipAddress`, `userAgent`, and `metadata` are **anonymized** (`null` / `{ anonymized: true }`) on account deletion |

---

## 2. User-Initiated Export & Deletion

- **Export (`GET /v1/gdpr/export`):** Authenticated users can download a JSON bundle of their account, profile, decrypted assessments, cycle logs, favorites, and their own audit events.
- **Deletion (`DELETE /v1/gdpr/account`):** Requires active authentication, password verification, and explicit confirmation text (`"DELETE MY ACCOUNT"`). Deletion runs in a single database transaction that anonymizes linked audit logs and deletes the user record (cascading all health and profile data).

---

## 3. Policy Decisions Requiring Owner Review

1. **Inactive Account Purge Window:** The architecture plan references deleting accounts inactive for `> 2 years`. A scheduled purge job and advance user notification email window (e.g., 30 days prior) must be approved by the product owner before enabling automated deletion.
2. **Audit Log Retention Horizon:** Decide how long anonymized audit logs (`userId = null`) should be retained before archiving or purging (e.g., 1–7 years depending on jurisdiction).
3. **Database Backup Retention:** Managed PostgreSQL snapshots may retain deleted rows until backup rotation expires; align backup retention windows with your published Privacy Policy.
4. **Legal & Clinical Review:** Have qualified legal counsel review and approve the user-facing Privacy Policy and Terms of Service prior to production launch.
