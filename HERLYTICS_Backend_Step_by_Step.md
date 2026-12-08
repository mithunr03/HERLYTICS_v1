# HerLytics Backend — Step-by-Step Antigravity Guide

## How to use this file

Execute the steps below **one at a time and in order**. Paste only the prompt for the current step into Antigravity. Review its plan and file changes before moving to the next step. Keep the original architecture plan in the reference section below; do not ask Antigravity to implement the whole backend in one prompt.

The prompts are organized from the supplied plan’s four phases and frontend integration section. They keep the plan’s selected stack: NestJS, PostgreSQL, Prisma, Redis, and React/TypeScript. Each prompt limits Antigravity to the current module and asks it to preserve existing app behavior outside that scope.

## Step 1 — Inspect the project and scaffold the API

```text
Read the complete “HerLytics — Secure Backend Architecture & Implementation Plan” in the reference section of HERLYTICS_Backend_Step_by_Step.md. Inspect my existing HerLytics project before making changes. Implement only Phase 1, Week 1: create a separate NestJS API project scaffold, configure environment validation, add structured logging, and prepare PostgreSQL and Redis development services with Docker Compose and Prisma. Do not modify the React app yet. Do not copy secrets into files; provide placeholder environment examples and update .gitignore as needed. Keep all API work in a clearly named backend folder. Before editing, summarize the exact files and commands you plan to use. After editing, summarize changed files and setup commands, and identify anything I must configure manually. Do not continue to Step 2.
```

## Step 2 — Build authentication

```text
Continue the HerLytics backend implementation from Step 1. Use the architecture plan in HERLYTICS_Backend_Step_by_Step.md as the specification. Implement only Phase 1, Week 2: registration, login, email verification token flow, access and refresh token flow, refresh-token rotation, logout/invalidation, authentication guard, auth rate limits, and audit records for login/logout/failures. Use secure password hashing and httpOnly, Secure, SameSite cookies for refresh tokens. Validate configuration and never hard-code secrets. Add the required Prisma models/migrations for this step. Do not wire the frontend or implement assessment endpoints yet. First state the scoped plan; then implement only this step and report changed files, migrations, commands, and manual setup still needed. Do not continue to Step 3.
```

## Step 3 — Add assessment submission and server-side scoring

```text
Continue the HerLytics backend. Implement only Phase 1, Week 3 from the reference plan: move the existing assessment scoring logic into a NestJS assessment service, validate submitted answers, add POST /assessment/submit and GET /assessment/latest, persist the submitted answers and result with a scoring/schema version, and create an audit record for each submission. Preserve the existing scoring context and disclaimer; do not invent clinical rules. Do not trust a userId supplied by the browser: derive identity from the authenticated session. Review the existing frontend assessment types and map fields carefully. Handle sensitive data securely and document any encryption decision and key configuration; do not claim compliance. Do not change frontend files in this step. Explain the scoped plan before editing, then report changed files, migration/run commands, and unresolved decisions. Do not continue to Step 4.
```

## Step 4 — Profile API and frontend connection

```text
Continue the HerLytics project using the reference plan. Implement only Phase 1, Week 4: profile GET/PATCH endpoints and connect the existing React app to the API for authentication/session restoration, profile loading/updating, and assessment submission/result retrieval. Replace mock authentication and assessment persistence only where required for these flows. Keep the current UI and styling. Use an HTTP client with credentials and safe in-memory access-token handling plus refresh behavior. Configure CORS for an explicit frontend origin and security headers. Do not put secrets in Vite variables. Do not begin cycle tracking. Explain the plan and files before editing; after editing list setup steps and any backend/frontend environment values that need local configuration. Do not continue to Step 5.
```

## Step 5 — Cycle tracking

```text
Continue the HerLytics backend and frontend. Implement only Phase 2, Week 5 in the reference plan: authenticated CRUD endpoints for cycle logs, a clearly described prediction algorithm based on logged cycle history, and connection of the existing CycleTracker screen to those endpoints. Ensure every record is scoped to the authenticated user on the server. Preserve current UI styling and avoid exposing another user’s records. Add/update schema migrations as needed. Do not implement recipes or email/storage in this step. Summarize the planned changes before editing; then report files changed, migration steps, and behavior that needs manual review. Do not continue to Step 6.
```

## Step 6 — Nutrition, recipes, and favorites

```text
Continue the HerLytics project. Implement only Phase 2, Week 6 from the reference plan: seed the existing recipe/mock data into PostgreSQL, add paginated recipe browse/search/detail and authenticated favorites endpoints, and wire the existing food/recipe screens to the API. Keep static food content and existing filtering behavior where appropriate. Scope favorites to the authenticated user. Do not implement email, avatar storage, or PDF reports yet. Review the existing data model before mapping fields and explain any mapping choices. Summarize the plan before editing; after implementation report changed files, seed/migration commands, and remaining setup. Do not continue to Step 7.
```

## Step 7 — Email and file storage

```text
Continue the HerLytics project. Implement only Phase 2, Week 7 from the reference plan: email verification and password reset using the selected email provider, avatar uploads using a secure presigned-upload pattern, and PDF assessment report generation. Keep provider credentials server-side, validate upload type/size, and authorize report/avatar access. Do not expose private files publicly. Do not add new features beyond this step. Before editing, identify required provider choices and environment variables using placeholders only. Afterward summarize changed files, provider setup, and how to verify each flow. Do not continue to Step 8.
```

## Step 8 — Personal data export, deletion, and retention

```text
Continue the HerLytics project. Implement only Phase 3, Week 8 from the reference plan: authenticated GET /gdpr/export, account deletion with appropriate data deletion and audit-log anonymization, a documented retention policy, and privacy-policy related endpoints only if the existing product requirements define them. Make export/delete operations user-scoped, require appropriate confirmation for destructive deletion, and avoid claiming legal compliance. Do not begin admin or analytics work. First outline data included and deletion behavior; then implement and report changed files, verification steps, and policy decisions requiring owner review. Do not continue to Step 9.
```

## Step 9 — Admin controls and anonymized analytics

```text
Continue the HerLytics project. Implement only Phase 3, Week 9 from the reference plan: role-based admin guard, minimal admin user-management operations, anonymized aggregate analytics, and a protected audit-log viewer. Enforce authorization on the server for every admin endpoint. Do not expose raw health answers or identifiable data in analytics. Do not build an admin UI unless the current project already has one and it is necessary for these endpoints. Explain the security boundary before editing; then report changed files, permissions, and manual verification steps. Do not continue to Step 10.
```

## Step 10 — Observability and health checks

```text
Continue the HerLytics project. Implement only Phase 3, Week 10 from the reference plan: structured application logging, a health endpoint, metrics, and error tracking integration. Ensure logs and error reports do not include passwords, tokens, or sensitive health answers. Use configuration placeholders for external services. Keep the implementation appropriate to the current deployment setup and avoid adding unnecessary infrastructure. Report changed files, configuration steps, and what data is collected. Do not continue to Step 11.
```

## Step 11 — Security hardening and review

```text
Continue the HerLytics project. Perform only Phase 4, Week 11 from the reference plan: review the implementation against the OWASP Top 10, inspect dependencies, review database access and SQL safety, document secrets rotation, and verify PostgreSQL TLS configuration. Fix concrete issues found within this scope and report any items that require external security review. Do not claim that a checklist or automated scan proves the application secure. Do not deploy. Provide findings by severity and list every file changed. Do not continue to Step 12.
```

## Step 12 — Staging and launch preparation

```text
Continue the HerLytics project. Perform only Phase 4, Week 12 from the reference plan: prepare staging smoke checks, review deployment configuration, and produce a production deployment checklist covering hosting, database backups, secrets, privacy policy/terms review, monitoring, and rollback. Run only checks that are already configured and available; do not create accounts, publish, or deploy to production. Clearly distinguish completed checks from recommendations and unresolved owner decisions. Report changed files and the exact steps needed for a human to launch. Do not add new product features.
```

## Reference: Original architecture plan (unchanged)

The following is the complete supplied plan, included verbatim as the source for the ordered prompts above.

---
# HerLytics — Secure Backend Architecture & Implementation Plan

> **Document Version:** 1.0  
> **Date:** 2026-12-01  
> **Scope:** Full backend design for the HerLytics PCOS wellness SPA, currently a 100% client-side React/Vite/TypeScript application.

---

## Table of Contents

1. [Current State Analysis](#1-current-state-analysis)
2. [Why a Backend is Required](#2-why-a-backend-is-required)
3. [Recommended Tech Stack](#3-recommended-tech-stack)
4. [System Architecture Overview](#4-system-architecture-overview)
5. [Security Architecture](#5-security-architecture)
6. [Database Schema](#6-database-schema)
7. [API Design](#7-api-design)
8. [Phased Implementation Plan](#8-phased-implementation-plan)
9. [Frontend Integration Changes](#9-frontend-integration-changes)
10. [Deployment Architecture](#10-deployment-architecture)

---

## 1. Current State Analysis

### What Exists Now

| Layer | Technology | Notes |
|---|---|---|
| UI Framework | React 18 + TypeScript | Functional components, hooks |
| Build Tool | Vite 8 | Fast HMR, production bundling |
| Styling | Tailwind CSS | Utility-first |
| State | React `useState` in `App.tsx` | Props-drilled down |
| Persistence | `localStorage` only | Clears on logout/tab close |
| Auth | None | Mock user identity |
| Backend | **None** | Zero API calls |
| Routing | Manual `AppScreen` state machine | No React Router |

### Data Entities In the Frontend

```
UserProfile          → name, email, age, height, weight, cycle length, goals
AssessmentData       → 20-question PCOS screening (Areas A–E)
RiskPredictionResult → scoring output, risk category, action items
RecipeData           → nutrition, ingredients, instructions, favorites
CycleLog             → period dates, ovulation windows (inferred)
FoodCard             → nutrition info, search results
```

### Critical Gaps

- All PCOS clinical scoring logic runs **client-side** — anyone can inspect or tamper with weights
- No authentication — user identity is mock data
- Sensitive health data (PCOS risk, weight, glucose, BMI, cycle patterns) stored only in `localStorage`
- No audit trail for assessment submissions
- No GDPR-compliant data export or deletion
- No rate limiting on the scoring endpoint

---

## 2. Why a Backend is Required

| Risk | Current Exposure | Backend Fix |
|---|---|---|
| Score tampering | Scoring weights exposed in JS bundle | Move all clinical logic server-side |
| Data loss | localStorage clears on browser wipe | Persist to PostgreSQL |
| No authentication | Anyone can access any screen | JWT + session management |
| PHI at rest | Unencrypted in browser | AES-256 encryption on server |
| No audit trail | Assessments are ephemeral | Audit log table, immutable records |
| GDPR non-compliance | No delete / export endpoint | GDPR API routes |
| No rate limiting | Assessment can be spammed | Redis-backed rate limiter |

---

## 3. Recommended Tech Stack

### Core Stack

```
Runtime:      Node.js 20 LTS
Framework:    NestJS 10        — TypeScript-native, enterprise patterns, DI container
Database:     PostgreSQL 16    — Relational, ACID-compliant, row-level security
ORM:          Prisma 5         — Type-safe queries, auto-generated client, migrations
Auth:         JWT (access + refresh tokens) stored in httpOnly cookies
Cache/Queue:  Redis 7          — Session store, rate limiting, job queue
File Storage: AWS S3 / Supabase Storage — Avatars, PDF reports
API Style:    REST (JSON)      — Simple, debuggable, frontend-agnostic
Validation:   class-validator + class-transformer (built into NestJS)
Testing:      Jest + Supertest
```

### Why NestJS over Express / Fastify?

| Feature | NestJS | Express |
|---|---|---|
| TypeScript | First-class, decorators | Bolted-on |
| Dependency Injection | Built-in | Manual wiring |
| Guards (auth) | Built-in `@UseGuards()` | Manual middleware |
| Interceptors (logging) | Built-in | Custom middleware |
| Swagger docs | Auto-generated from decorators | Manual |
| Module structure | Enforced | Your problem |
| Health app suitability | High — structured, auditable | Medium |

### Why PostgreSQL over MongoDB?

HerLytics data is **relational** (users → assessments → results → recommendations). PostgreSQL gives:
- Foreign key integrity (no orphaned assessment records)
- Row-Level Security (users can only read their own rows)
- JSON columns for flexible symptom arrays when needed
- Native full-text search for food/recipe lookup

### Optional Enhancements (Phase 2+)

```
Auth Provider:  Auth0 or Clerk   — OAuth, social login, MFA (instead of DIY JWT)
Email:          Resend or SendGrid — Verification, password reset, reports
PDF Generation: Puppeteer / @react-pdf/renderer — Assessment report export
Search:         Meilisearch      — Recipe and food search
Analytics:      PostHog (self-hosted) — Privacy-respecting usage analytics
```

---

## 4. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                             │
│   React SPA (Vite)  ←→  HTTPS  ←→  Nginx Reverse Proxy         │
└──────────────────────────────┬──────────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────────┐
│                      API GATEWAY (Nginx)                        │
│   TLS termination · Rate limiting · CORS headers · Logging      │
└──────────────────────────────┬──────────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────────┐
│                    NestJS APPLICATION SERVER                     │
│                                                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│  │  Auth    │  │ Assessment│  │  Profile │  │   Nutrition  │   │
│  │  Module  │  │  Module  │  │  Module  │  │   Module     │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────┘   │
│                                                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│  │  Cycle   │  │  Audit   │  │  GDPR    │  │   Admin      │   │
│  │  Module  │  │  Module  │  │  Module  │  │   Module     │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────┘   │
│                                                                 │
│           Guards · Interceptors · Pipes · Filters               │
└───────────┬───────────────────────────────────────┬────────────┘
            │                                       │
┌───────────▼──────────┐             ┌──────────────▼────────────┐
│   PostgreSQL 16       │             │       Redis 7              │
│   (Primary DB)        │             │   Sessions · Rate Limits   │
│   RLS enabled         │             │   Job Queue                │
└──────────────────────┘             └───────────────────────────┘
            │
┌───────────▼──────────┐
│    AWS S3 / Supabase  │
│    Avatars · PDF PDFs │
└──────────────────────┘
```

---

## 5. Security Architecture

### 5.1 Authentication Flow

```
1. User registers/logs in → POST /auth/login
2. Server validates credentials → issues:
   - access_token  (JWT, 15 min TTL) → stored in memory (not localStorage)
   - refresh_token (opaque, 7 days)  → httpOnly cookie, Secure, SameSite=Strict
3. Every API request includes Authorization: Bearer <access_token>
4. When access_token expires → POST /auth/refresh reads httpOnly cookie → new access_token
5. Logout → DELETE /auth/session → clears cookie + invalidates refresh token in Redis
```

> **Why httpOnly cookie for refresh token?**  
> XSS attacks can steal tokens from `localStorage` or `sessionStorage`. An `httpOnly` cookie is completely inaccessible to JavaScript — the browser sends it automatically but no script can read it.

### 5.2 Password Security

```typescript
// Use bcrypt with cost factor 12 (minimum for health apps)
import * as bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;
const hash = await bcrypt.hash(plainPassword, SALT_ROUNDS);
const isValid = await bcrypt.compare(plainPassword, hash);
```

### 5.3 JWT Configuration

```typescript
// NestJS JWT module config
JwtModule.registerAsync({
  useFactory: (config: ConfigService) => ({
    secret: config.get('JWT_SECRET'),       // 256-bit random secret
    signOptions: {
      expiresIn: '15m',                     // Short TTL
      issuer: 'herlytics.app',
      audience: 'herlytics-users',
    },
  }),
})
```

### 5.4 Row-Level Security (PostgreSQL)

```sql
-- Enable RLS on all sensitive tables
ALTER TABLE assessment_submissions ENABLE ROW LEVEL SECURITY;

-- Users can only see their own assessments
CREATE POLICY user_isolation ON assessment_submissions
  USING (user_id = current_setting('app.current_user_id')::uuid);

-- Admins can see all rows
CREATE POLICY admin_access ON assessment_submissions
  USING (current_setting('app.user_role') = 'admin');
```

### 5.5 PHI Encryption at Rest

Protected Health Information (menstrual data, PCOS risk scores, glucose history) must be encrypted in the database column level:

```typescript
// Use @prisma/client + field-level encryption
// Encrypt before write, decrypt after read using AES-256-GCM
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ENCRYPTION_KEY = Buffer.from(process.env.PHI_ENCRYPTION_KEY, 'hex'); // 32 bytes

function encryptPHI(plaintext: string): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptPHI(ciphertext: string): string {
  const [ivHex, tagHex, encHex] = ciphertext.split(':');
  const decipher = createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return decipher.update(Buffer.from(encHex, 'hex')) + decipher.final('utf8');
}
```

### 5.6 Rate Limiting

```typescript
// Apply via NestJS Throttler + Redis store
ThrottlerModule.forRoot({
  throttlers: [
    { name: 'global',     ttl: 60000,  limit: 60   },  // 60 req/min globally
    { name: 'assessment', ttl: 3600000, limit: 5   },  // 5 submissions/hour
    { name: 'auth',       ttl: 900000,  limit: 10  },  // 10 login attempts/15 min
  ],
  storage: new ThrottlerStorageRedisService(redisClient),
})
```

### 5.7 Input Validation

```typescript
// Every DTO validated automatically via ValidationPipe
@Injectable()
export class SubmitAssessmentDto {
  @IsUUID()
  userId: string;

  @IsInt() @Min(10) @Max(60)
  age: number;

  @IsEnum(['regular', 'irregular', 'very_irregular', 'absent', 'unknown'])
  cycleRegularity: string;

  @IsNumber() @Min(0) @Max(500)
  weightKg: number;

  // ... all 20 question fields validated here
}
```

### 5.8 Security Headers (Nginx)

```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload";
add_header X-Content-Type-Options "nosniff";
add_header X-Frame-Options "DENY";
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'";
add_header Referrer-Policy "strict-origin-when-cross-origin";
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()";
```

### 5.9 CORS Configuration

```typescript
app.enableCors({
  origin: [process.env.FRONTEND_URL],   // e.g. https://app.herlytics.com
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Authorization', 'Content-Type'],
  credentials: true,                    // Required for httpOnly cookies
});
```

---

## 6. Database Schema

### Core Tables (Prisma Schema)

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── USERS ──────────────────────────────────────────────────────────────────

model User {
  id              String    @id @default(uuid())
  email           String    @unique
  passwordHash    String
  emailVerified   Boolean   @default(false)
  role            UserRole  @default(USER)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  deletedAt       DateTime? // soft-delete for GDPR

  profile         UserProfile?
  assessments     AssessmentSubmission[]
  cycleLogs       CycleLog[]
  recipeFavorites RecipeFavorite[]
  auditLogs       AuditLog[]

  @@map("users")
}

enum UserRole {
  USER
  ADMIN
}

// ─── USER PROFILE ───────────────────────────────────────────────────────────

model UserProfile {
  id              String   @id @default(uuid())
  userId          String   @unique
  displayName     String
  dateOfBirth     DateTime?
  avatarUrl       String?
  wellnessScore   Int?
  goals           String[] // e.g. ["track_cycle", "understand_pcos"]
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  user            User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("user_profiles")
}

// ─── ASSESSMENT SUBMISSIONS ──────────────────────────────────────────────────

model AssessmentSubmission {
  id              String            @id @default(uuid())
  userId          String
  submittedAt     DateTime          @default(now())
  schemaVersion   String            @default("2023-monash-v1")

  // Area A — Basic Profile (PHI — stored encrypted)
  ageGroup        String
  menarcheStatus  String
  menarcheAge     Int?
  heightCm        Float
  weightKg        Float             // ENCRYPTED at application layer
  bmi             Float
  bmiCategory     String
  weightChange    String

  // Area B — Menstrual Patterns
  cycleRegularity String
  cycleLengthDays Int?
  cycleLengthCat  String?
  missedPeriods   String
  patternsChanged String

  // Area C — Symptoms
  acneExperience  String
  facialBodyHair  String
  scalpThinning   String
  priorPCOS       String

  // Area D — Medical History
  bloodGlucose    String
  familyHistory   String
  medicalConditions Json           // checkbox selections as JSON

  // Area E — Lifestyle
  sleepHours      String
  sleepQuality    String
  stressLevel     String
  activityLevel   String
  eatingPattern   String

  result          RiskResult?
  auditLogs       AuditLog[]

  user            User              @relation(fields: [userId], references: [id])

  @@map("assessment_submissions")
}

// ─── RISK RESULTS ────────────────────────────────────────────────────────────

model RiskResult {
  id                  String   @id @default(uuid())
  assessmentId        String   @unique
  computedAt          DateTime @default(now())
  screeningCategory   String   // e.g. "monitor", "consult", "urgent"
  wellnessScore       Int      // 0–100
  criteriaFlags       Json     // Which Rotterdam criteria were flagged
  actionItems         Json     // Recommended next steps
  disclaimer          String

  assessment          AssessmentSubmission @relation(fields: [assessmentId], references: [id])

  @@map("risk_results")
}

// ─── CYCLE LOGS ──────────────────────────────────────────────────────────────

model CycleLog {
  id              String   @id @default(uuid())
  userId          String
  periodStart     DateTime
  periodEnd       DateTime?
  cycleLength     Int?
  flowIntensity   String?  // light, moderate, heavy
  symptoms        Json?    // cramps, bloating, mood etc.
  notes           String?
  createdAt       DateTime @default(now())

  user            User     @relation(fields: [userId], references: [id])

  @@map("cycle_logs")
}

// ─── RECIPE FAVORITES ────────────────────────────────────────────────────────

model RecipeFavorite {
  id        String   @id @default(uuid())
  userId    String
  recipeId  String
  savedAt   DateTime @default(now())

  user      User     @relation(fields: [userId], references: [id])

  @@unique([userId, recipeId])
  @@map("recipe_favorites")
}

// ─── AUDIT LOG (IMMUTABLE) ───────────────────────────────────────────────────

model AuditLog {
  id           String   @id @default(uuid())
  userId       String?
  assessmentId String?
  action       String   // e.g. "assessment.submitted", "auth.login", "data.exported"
  ipAddress    String?
  userAgent    String?
  metadata     Json?
  timestamp    DateTime @default(now())

  user         User?                 @relation(fields: [userId], references: [id])
  assessment   AssessmentSubmission? @relation(fields: [assessmentId], references: [id])

  @@map("audit_logs")
}
```

---

## 7. API Design

### Base URL

```
Production:  https://api.herlytics.com/v1
Development: http://localhost:3001/v1
```

### Auth Routes

| Method | Endpoint | Body | Description |
|---|---|---|---|
| `POST` | `/auth/register` | `{ email, password, name }` | Create account + send verification email |
| `POST` | `/auth/login` | `{ email, password }` | Returns access token, sets httpOnly refresh cookie |
| `POST` | `/auth/refresh` | _(cookie)_ | Returns new access token |
| `DELETE` | `/auth/session` | — | Logout, invalidate refresh token |
| `POST` | `/auth/verify-email` | `{ token }` | Verify email address |
| `POST` | `/auth/forgot-password` | `{ email }` | Send reset email |
| `POST` | `/auth/reset-password` | `{ token, newPassword }` | Complete password reset |

### User Profile Routes

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/profile` | Get current user's profile |
| `PATCH` | `/profile` | Update name, goals, DOB |
| `POST` | `/profile/avatar` | Upload avatar (multipart) |
| `GET` | `/profile/assessment-history` | List past assessments |

### Assessment Routes

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/assessment/submit` | Submit completed assessment, returns risk result |
| `GET` | `/assessment/:id` | Get a specific submission + result |
| `GET` | `/assessment/:id/report` | Download PDF report |
| `GET` | `/assessment/latest` | Get user's most recent result |

### Cycle Tracking Routes

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/cycle` | List user's cycle logs |
| `POST` | `/cycle` | Log a new period start |
| `PATCH` | `/cycle/:id` | Update period end, symptoms |
| `DELETE` | `/cycle/:id` | Delete a log entry |
| `GET` | `/cycle/predictions` | Predicted next period + ovulation window |

### Nutrition Routes

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/nutrition/recipes` | Browse PCOS-friendly recipes (paginated) |
| `GET` | `/nutrition/recipes/:id` | Recipe detail |
| `POST` | `/nutrition/favorites/:recipeId` | Save a recipe |
| `DELETE` | `/nutrition/favorites/:recipeId` | Remove a favorite |
| `GET` | `/nutrition/favorites` | Get saved favorites |

### GDPR Routes

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/gdpr/export` | Download all personal data as JSON |
| `DELETE` | `/gdpr/account` | Permanently delete account + all data |

---

## 8. Phased Implementation Plan

### Phase 1 — Auth & Assessment Persistence (Weeks 1–4)

**Goal:** Users can register, log in, complete the assessment, and have their results permanently saved.

```
[ Week 1 ] Project Setup
  ✓ NestJS project scaffold (nest new herlytics-api)
  ✓ PostgreSQL + Redis via Docker Compose
  ✓ Prisma setup + initial migrations (users, profiles)
  ✓ Environment config (.env validation with @nestjs/config)
  ✓ Logging with Winston or Pino

[ Week 2 ] Auth Module
  ✓ POST /auth/register — bcrypt hash, email verification token
  ✓ POST /auth/login — JWT access token + httpOnly refresh cookie
  ✓ POST /auth/refresh — token rotation
  ✓ JwtAuthGuard — apply globally, whitelist public routes
  ✓ Rate limiting on auth routes (Redis Throttler)
  ✓ Audit log on login/logout/failed attempts

[ Week 3 ] Assessment Module
  ✓ Move scoring logic (calculateGuidelineAssessmentResult) to NestJS service
  ✓ POST /assessment/submit — validate DTO, run scoring, persist submission + result
  ✓ GET /assessment/latest — return most recent result
  ✓ Encrypt weightKg and other PHI before DB write
  ✓ Audit log every assessment submission

[ Week 4 ] Profile Module + Frontend Wiring
  ✓ GET/PATCH /profile endpoints
  ✓ Update React app: replace localStorage with API calls
  ✓ Add axios/fetch client with token refresh interceptor
  ✓ CORS, security headers, end-to-end test
```

### Phase 2 — Cycle Tracking & Nutrition (Weeks 5–7)

```
[ Week 5 ] Cycle Tracking API
  ✓ CRUD endpoints for cycle logs
  ✓ Prediction algorithm (average cycle length, next period estimate)
  ✓ Wire frontend CycleTracking component to API

[ Week 6 ] Nutrition & Recipes
  ✓ Seed recipe data into PostgreSQL (from current mock data)
  ✓ Recipe browse, search, favorites endpoints
  ✓ Wire frontend FoodCard / recipe components

[ Week 7 ] Email & File Storage
  ✓ Email verification + password reset flow (Resend/SendGrid)
  ✓ Avatar upload to S3 (presigned URL pattern)
  ✓ PDF assessment report generation (Puppeteer)
```

### Phase 3 — GDPR, Admin, Analytics (Weeks 8–10)

```
[ Week 8 ] GDPR Compliance
  ✓ GET /gdpr/export — full data export as JSON
  ✓ DELETE /gdpr/account — cascade delete + anonymise audit logs
  ✓ Data retention policy (auto-delete accounts inactive > 2 years)
  ✓ Privacy policy endpoints

[ Week 9 ] Admin Module
  ✓ Admin role guard
  ✓ User management (list, disable, force-delete)
  ✓ Aggregate analytics (submission counts, category distribution — anonymised)
  ✓ Audit log viewer

[ Week 10 ] Observability
  ✓ Structured logging (Pino + ELK or Loki)
  ✓ Health check endpoint (/health)
  ✓ Metrics (Prometheus + Grafana)
  ✓ Error tracking (Sentry)
```

### Phase 4 — Hardening & Compliance Review (Weeks 11–12)

```
[ Week 11 ] Security Hardening
  ✓ Penetration test (OWASP Top 10 checklist)
  ✓ Dependency audit (npm audit, Snyk)
  ✓ SQL injection audit (Prisma parameterises by default — verify)
  ✓ Secrets rotation plan (JWT secret, encryption key)
  ✓ Enable PostgreSQL SSL

[ Week 12 ] Review & Launch
  ✓ Load test (k6 or Artillery)
  ✓ Staging environment smoke tests
  ✓ Privacy policy + Terms of Service review
  ✓ Production deployment checklist
```

---

## 9. Frontend Integration Changes

### 9.1 HTTP Client Setup

```typescript
// src/lib/api.ts
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,  // Required for httpOnly refresh cookie
});

// Automatically attach access token from memory
let accessToken: string | null = null;

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Auto-refresh expired tokens
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true;
      const { data } = await api.post('/auth/refresh');
      accessToken = data.accessToken;
      return api(error.config);
    }
    return Promise.reject(error);
  }
);

export { api, setAccessToken: (token: string) => { accessToken = token; } };
```

### 9.2 Assessment Submission

```typescript
// Replace client-side scoring in HealthAssessment.tsx
const handleSubmitAssessment = async () => {
  setIsAnalyzing(true);
  try {
    const { data } = await api.post('/assessment/submit', formData);
    setRiskResult(data.result);
    setAssessmentData(data.submission);
    setScreen('results');
  } catch (err) {
    // Handle error
  } finally {
    setIsAnalyzing(false);
  }
};
```

### 9.3 App.tsx Auth State

```typescript
// Replace mock profile with real auth state
const [user, setUser] = useState<User | null>(null);

useEffect(() => {
  api.post('/auth/refresh')
    .then(({ data }) => {
      setAccessToken(data.accessToken);
      setUser(data.user);
    })
    .catch(() => setScreen('login'));
}, []);
```

### Key Files to Update

| File | Change Needed |
|---|---|
| `src/App.tsx` | Add auth state, API client, replace mock profile |
| `src/components/HealthAssessment.tsx` | POST to `/assessment/submit` instead of local scoring |
| `src/components/OnboardingFlow.tsx` | POST to `/auth/register` + `/profile` |
| `src/data/assessmentLogic.ts` | Move to NestJS `AssessmentService` — keep only display helpers in frontend |
| `src/data/mockData.ts` | Remove all mock data, fetch from API |

---

## 10. Deployment Architecture

### Infrastructure (Docker Compose — Development)

```yaml
# docker-compose.yml
version: '3.9'
services:
  api:
    build: ./herlytics-api
    ports: ['3001:3001']
    environment:
      DATABASE_URL: postgresql://herlytics:secret@db:5432/herlytics
      REDIS_URL: redis://cache:6379
      JWT_SECRET: ${JWT_SECRET}
      PHI_ENCRYPTION_KEY: ${PHI_ENCRYPTION_KEY}
    depends_on: [db, cache]

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: herlytics
      POSTGRES_USER: herlytics
      POSTGRES_PASSWORD: secret
    volumes:
      - pgdata:/var/lib/postgresql/data

  cache:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}

volumes:
  pgdata:
```

### Production Deployment (Recommended)

```
Frontend:  Vercel / Netlify / Cloudflare Pages  — Vite static build
Backend:   Railway / Render / Fly.io             — NestJS Docker container
Database:  Supabase / Neon / Railway PostgreSQL  — Managed, automatic backups
Redis:     Upstash Redis                         — Serverless, pay-per-use
Storage:   Supabase Storage / Cloudflare R2      — S3-compatible, cheap
```

### CI/CD Pipeline (GitHub Actions)

```yaml
# .github/workflows/deploy.yml
on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run test
      - run: npm run test:e2e

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t herlytics-api .
      - run: docker push ghcr.io/herlytics/api:latest
      # Deploy to your hosting provider
```

### Environment Variables Checklist

```bash
# Required in production — NEVER commit these
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
JWT_SECRET=<256-bit-random>          # openssl rand -hex 32
JWT_REFRESH_SECRET=<256-bit-random>
PHI_ENCRYPTION_KEY=<256-bit-hex>     # openssl rand -hex 32
FRONTEND_URL=https://app.herlytics.com
AWS_S3_BUCKET=herlytics-uploads
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
SENDGRID_API_KEY=...                 # or RESEND_API_KEY
SENTRY_DSN=...
```

---

## Quick Reference — Priority Order

| Priority | Task | Why |
|---|---|---|
| 🔴 P0 | Set up auth (register/login/JWT) | Nothing works without identity |
| 🔴 P0 | Move scoring logic server-side | Clinical data must not be client-side |
| 🔴 P0 | Persist assessments to PostgreSQL | No data = no product |
| 🟠 P1 | PHI encryption at rest | Ethical and legal requirement |
| 🟠 P1 | Rate limiting on assessment + auth | Prevent abuse |
| 🟠 P1 | Audit log | Accountability trail |
| 🟡 P2 | Cycle tracking API | Core product feature |
| 🟡 P2 | GDPR export/delete | Legal requirement in EU |
| 🟢 P3 | Email flows | Needed for account recovery |
| 🟢 P3 | PDF reports | Nice-to-have |
| 🟢 P3 | Admin dashboard | Operational |

---

*This document should be treated as a living specification. Update it as decisions are made during implementation.*
