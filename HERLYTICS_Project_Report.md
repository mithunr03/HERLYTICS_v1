# HERLYTICS: PREVENTIVE WOMEN’S HEALTH & PCOS WELLNESS SCREENING PLATFORM

**A Project Report**  
Submitted in partial fulfillment of the requirements for the degree of  
**Bachelor of Science in Computer Science**

---

### Student Details
| Field | Details |
|---|---|
| **Name** | **MITHUN R** |
| **Register Number** | **2422K1293** |
| **Department** | **III BSc CS** |
| **Project Title** | HerLytics — Preventive Women’s Health & PCOS Wellness Screening Platform |

---

## Abstract

**HerLytics** is a full-stack preventive women’s health and Polycystic Ovary Syndrome (PCOS) wellness screening web application designed to provide accessible, non-diagnostic health literacy, cycle tracking, lifestyle monitoring, and allergy-safe personalized Indian nutrition planning. Built with a modern **React 19 + TypeScript + Vite + Tailwind CSS v4** frontend and a **NestJS 10 + Prisma 5 + PostgreSQL + Redis** backend (`herlytics-api`), the system separates clinical symptom screening from supportive lifestyle habits in alignment with the **2023 International Evidence-Based Guideline for the Assessment and Management of PCOS**.

Key capabilities include a 20-question guided screening assessment with server-side scoring and progressive-disclosure results, a cycle tracker with history-based phase estimates, an interactive hydration/sleep/activity tracker, an allergy-gated Indian diet planner backed by a 753-dish nutritional dataset with direct A4 PDF export, an educational evidence hub, and GDPR-aligned account export and deletion controls.

---

## Table of Contents

1. Introduction & Problem Statement
2. Objectives of the Project
3. System Architecture & Technology Stack
4. Database Design (Prisma & PostgreSQL)
5. Core Modules & Functional Description
6. Security, Privacy & Non-Diagnostic Safeguards
7. User Interface & Visual Design System
8. Testing & Verification
9. Conclusion & Future Enhancements

---

## 1. Introduction & Problem Statement

Polycystic Ovary Syndrome (PCOS) is one of the most common endocrine conditions affecting women of reproductive age, yet many individuals experience delayed awareness, fragmented symptom tracking, and confusing or alarmist online information. Existing consumer wellness tools often suffer from one or more of the following limitations:

- **Opaque or alarmist scoring:** Presenting screening indicators as medical diagnoses or probability percentages without explaining how answers contribute to the result.
- **Disconnected workflows:** Separating menstrual cycle logging, lifestyle habits, and nutrition guidance into isolated tools.
- **Unsafe nutrition recommendations:** Generating meal plans or recipes without first verifying food allergies and ingredient-level restrictions.
- **Weak data privacy:** Storing sensitive health observations solely in unencrypted browser storage without authentication, audit trails, or data export/deletion rights.

**HerLytics** addresses these challenges by combining transparent, guideline-informed screening with everyday cycle, habit, and Indian nutrition tools inside a secure, privacy-conscious full-stack architecture.

---

## 2. Objectives of the Project

1. **Transparent Non-Diagnostic Screening:** Implement a structured 20-question assessment across five domains (Profile & Body Measurements, Menstrual Patterns, Relevant Symptoms, Medical & Family History, and Lifestyle & Wellbeing) with server-side scoring and plain-language progressive-disclosure results.
2. **Cycle & Habit Continuity:** Provide a cycle tracker that clearly distinguishes user-recorded period dates from estimated ovulation/fertile windows, alongside hydration, sleep, and activity tracking.
3. **Allergy-Safe Indian Nutrition & Direct PDF Export:** Require explicit allergy and dietary restriction confirmation before displaying food recommendations, enforce hard-exclusion filtering across ingredients and variants, and generate downloadable A4 PDF diet charts directly in the browser.
4. **Secure Full-Stack Persistence:** Protect user accounts and health records using JWT authentication, httpOnly refresh cookies, encrypted PHI handling, rate limiting, audit logs, and GDPR export/delete controls.
5. **Accessible, Domain-Coded UI:** Deliver a responsive, desktop-first interface with consistent sans-serif typography (`Plus Jakarta Sans`) and calm domain-specific color accents.

---

## 3. System Architecture & Technology Stack

HerLytics follows a decoupled **Client–Server REST Architecture** with strict separation between presentation (`herlytics` frontend) and business/scoring logic (`herlytics-api` backend).

### 3.1 Frontend Stack
| Layer | Technology | Purpose |
|---|---|---|
| **UI Framework** | React 19 + TypeScript | Component-based SPA with strict type safety |
| **Build Tool** | Vite 8 | Fast development server and optimized production bundling |
| **Styling** | Tailwind CSS v4 | Utility-first styling with shared CSS design tokens |
| **Icons & Charts** | Lucide React, Recharts | Consistent iconography and responsive hydration/sleep/step charts |
| **PDF Generation** | jsPDF + jsPDF-AutoTable | Direct client-side vector A4 PDF generation for diet reports |

### 3.2 Backend Stack (`herlytics-api`)
| Layer | Technology | Purpose |
|---|---|---|
| **Framework** | NestJS 10 (TypeScript) | Modular REST API with dependency injection, guards, and DTO validation |
| **Database & ORM** | PostgreSQL + Prisma 5 | Relational persistence and type-safe database access |
| **Caching & Throttling** | Redis (`ioredis`) + `@nestjs/throttler` | Distributed rate limiting (`default`, `auth`, `assessment` throttlers) |
| **Authentication** | Passport JWT + `bcrypt` + `cookie-parser` | Access tokens, httpOnly refresh cookies, password hashing |
| **Validation & Security** | `class-validator`, `class-transformer`, `helmet` | Input sanitization, HTTP security headers |
| **PDF & Storage** | `pdfkit`, `@aws-sdk/client-s3` | Server-side assessment report generation and object storage support |
| **Observability** | `nestjs-pino`, `@sentry/node` | Structured logging and error monitoring |

### 3.3 Backend Modules (`herlytics-api/src`)
- `auth` — Registration, login, token refresh, logout, password reset, email verification
- `profile` — User profile retrieval and updates
- `assessment` — Server-side 2023 guideline scoring engine, submission storage, and PDF export
- `cycle` — Period logging, symptom/mood updates, and cycle window estimation
- `nutrition` — Curated PCOS recipes pagination and user favorites
- `gdpr` — Account data export and permanent account deletion
- `audit`, `common`, `config`, `email`, `observability`, `prisma`, `storage`, `admin`

---

## 4. Database Design (Prisma & PostgreSQL)

The relational schema in `herlytics-api/prisma/schema.prisma` models user identity, health records, and security auditability:

| Model | Responsibility |
|---|---|
| `User` | Core account credentials, role, and verification status |
| `UserProfile` | Personal metrics (age, height, weight, cycle length, period duration, goals, wellness score, onboarding state) |
| `RefreshToken` | Hashed refresh session tokens supporting rotation and revocation |
| `EmailVerificationToken` | Tokens for verifying user email addresses |
| `PasswordResetToken` | Time-limited tokens for secure password recovery |
| `AssessmentSubmission` | Persisted 20-question screening responses |
| `RiskResult` | Server-computed screening score, category, domain breakdown, and guidance |
| `CycleLog` | Recorded period start/end dates, flow intensity, mood, and symptoms |
| `Recipe` | Curated PCOS and hormone-supportive recipes |
| `RecipeFavorite` | Join table linking users to saved favorite recipes |
| `AuditLog` | Immutable security and compliance log of sensitive actions |

---

## 5. Core Modules & Functional Description

### 5.1 Authentication & Onboarding (`LoginPage`, `SignupPage`, `OnboardingFlow`)
- Supports account creation, sign-in, password reset, and automatic session hydration via `refreshAccessToken()` using httpOnly cookies.
- New users complete a 4-step onboarding flow capturing wellness goals and baseline age before entering the main dashboard.

### 5.2 Wellness & Symptom Screening Assessment (`HealthAssessment`, `RiskPredictionResult`)
- **20-Question Guided Flow:** Organized across Areas A–E with accessible step transitions that automatically scroll and move focus to the start of each new section while respecting `prefers-reduced-motion`.
- **Server-Side Scoring & Progressive Disclosure:** Results display a concise summary, screening category, numeric screening indicator (`0–100`), separate **BMI Context** card, and contextual next steps. Detailed scoring methodology, reported answers, and doctor discussion questions are organized into collapsed-by-default expandable sections.
- **Weight-Neutral & Non-Diagnostic Guidance:** Explicitly separates lifestyle habits (0 points in the PCOS screening score) from clinical criteria and never presents a screening score as a medical diagnosis.

### 5.3 Menstrual Cycle Tracker (`CycleTracker`)
- Allows logging period start date, optional end date, flow intensity (`light`, `moderate`, `heavy`), mood, and symptoms.
- Uses in-flight request deduplication and short-TTL caching in `src/lib/api.ts` to prevent duplicate fetches and `429 Too Many Requests` errors.
- Clearly distinguishes **user-recorded period dates** from **estimated cycle windows** (ovulation and fertile window estimates).

### 5.4 Lifestyle & Vitality Tracker (`LifestyleTracker`)
- Interactive daily hydration tracking (`+250 ml`, `+500 ml`) with visual bottle progress and weekly area chart.
- Weekly sleep duration line chart, daily movement/step tracking, and weight-stability trend visualization.

### 5.5 Allergy-Gated Indian Diet Planner, Recipe Library & Food Finder
- **Mandatory Allergy Gate (`AllergyGatePanel`):** Prompts users to confirm common allergens (Milk/Dairy, Soy, Tree Nuts, Peanuts, Wheat/Gluten, Eggs, Fish, Shellfish) or custom restrictions before displaying any food, recipe, or diet plan.
- **Hard-Exclusion Filtering (`dietEngine.ts`):** Checks declared allergens, ingredient lists, and common ingredient variants (e.g., `paneer`, `ghee`, `curd` for dairy; `atta`, `maida`, `suji` for gluten) across the 753-dish Indian food dataset (`foodsData.ts`) and curated recipes. Items with unverified allergen status are excluded when allergies are active.
- **Direct PDF Diet Report (`dietChartPdf.ts`):** Uses `jsPDF` and `jspdf-autotable` to generate and download a formatted multi-page A4 PDF (`herlytics-diet-plan-<date>.pdf`) containing member details, Mifflin-St Jeor energy targets, meal-by-meal nutritional breakdowns, daily totals, allergy exclusions, and disclaimers.

### 5.6 Educational Evidence Hub & Profile/GDPR Controls (`EducationHub`, `ProfileView`)
- Searchable, category-filtered educational articles on PCOS, menstrual health, nutrition, stress management, and fertility.
- Profile management with initials-based avatar (`UserAvatar`), saved recipes, and GDPR data export and account deletion controls.

---

## 6. Security, Privacy & Non-Diagnostic Safeguards

1. **Authentication & Session Safety:** Short-lived JWT access tokens in memory paired with httpOnly refresh cookies and `bcrypt` password hashing.
2. **Rate Limiting:** NestJS `ThrottlerModule` backed by Redis protects authentication, assessment submission, and general API routes.
3. **Auditability & GDPR:** Sensitive actions are recorded in `AuditLog`, and users can export or permanently delete their account data via the `gdpr` module.
4. **Clinical & Nutritional Disclaimers:** Every screening summary, cycle estimate, and diet chart includes clear non-diagnostic notices encouraging consultation with qualified healthcare professionals.

---

## 7. User Interface & Visual Design System

The application uses a unified, accessible design system (`src/index.css`, `src/utils/domainTheme.ts`):
- **Typography:** Consistent `Plus Jakarta Sans` type scale across headings, labels, forms, and body text, with `tabular-nums` for numeric scores and nutrition tables.
- **Neutral Foundation:** Warm ivory canvas (`#FAF8F6`), crisp white cards (`#FFFFFF`), dark charcoal-plum primary text (`#262124`), warm gray secondary text (`#635B60`), and subtle borders (`#E8E2DE`).
- **Domain-Specific Accents:**
  - **Wellness & Daily Habits:** Muted Sage (`#2E6F5E` / `#EEF5F2`)
  - **Risk Screening:** Calm Sage for routine range, Warm Amber (`#B45309` / `#FEF5EA`) for moderate caution, Restrained Red (`#A63A3A` / `#FDF1F1`) only for elevated consultation states
  - **Hydration:** Soft Blue (`#2B6CB0` / `#EDF5FC`)
  - **Cycle Tracking:** Warm Rose (`#B84A6A` / `#FDF0F4`) with Lavender (`#6F5B9E` / `#F3F0FA`) phase distinctions
  - **Nutrition & Food:** Warm Peach/Gold (`#B4691E` / `#FDF4EA`)
  - **Education:** Muted Purple (`#5E4B8B` / `#F3F0FA`)
  - **Account & Profile:** Neutral Slate/Mauve (`#5E5459` / `#F4F1F2`)

---

## 8. Testing & Verification

- **Frontend TypeScript & Production Build:** Verified with `tsc -b && vite build` (`npm run build`), completing with zero TypeScript or bundling errors.
- **Direct PDF Generation Check:** Verified `jsPDF` + `jspdf-autotable` output generation producing valid `%PDF-1.3` A4 documents directly in the browser.
- **API & Rate-Limit Hardening:** Verified in-flight request deduplication and cache invalidation on `cycleApi` endpoints to eliminate duplicate fetches during React `StrictMode` mounts and user interactions.

---

## 9. Conclusion & Future Enhancements

**HerLytics** demonstrates how modern full-stack web engineering can deliver a calm, trustworthy, and clinically responsible women’s health platform. By combining server-side guideline scoring, clear progressive disclosure, allergy-safe Indian nutrition planning with direct PDF export, and privacy-first data controls, the application bridges everyday habit tracking with informed healthcare conversations.

**Future Enhancements:**
- Multi-language regional Indian UI localization and voice-assisted assessment support.
- Lab report upload parsing (hormone and metabolic panels) with clinician-shareable timeline exports.
- Automated wearable/health-kit integration for sleep and activity syncing.
