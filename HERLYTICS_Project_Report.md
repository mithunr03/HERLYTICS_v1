# HERLYTICS
### Intelligent Women's Health & Lifestyle Analytics Platform

---

<div align="center">

**A Project Report**
*Submitted in partial fulfilment of the requirements for the degree of*

**Bachelor of Science in Computer Science**

---

**Submitted by**

**MITHUN R**
*III B.Sc. Computer Science*

---

**VET INSTITUTE OF ARTS AND SCIENCE CO-EDUCATION COLLEGE**

November 2026

</div>

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Objectives](#2-objectives)
3. [Technology Stack](#3-technology-stack)
4. [System Architecture](#4-system-architecture)
5. [Modules & Features](#5-modules--features)
6. [Data Models](#6-data-models)
7. [Clinical Assessment Engine](#7-clinical-assessment-engine)
8. [Diet Planning Engine](#8-diet-planning-engine)
9. [Project Structure](#9-project-structure)
10. [Dependencies](#10-dependencies)
11. [Conclusion](#11-conclusion)

---

## 1. Project Overview

**HERLYTICS** is a clinical-grade, modern women's wellness and health analytics web application. It is designed to provide proactive health insights, symptom tracking, hormone and lifecycle analytics, and personalized nutrition planning — specifically focused on conditions prevalent in women, such as PCOS (Polycystic Ovary Syndrome), Endometriosis, Thyroid disorders, and Anemia.

The platform is built as a Single Page Application (SPA) using React and TypeScript, delivering a responsive and interactive user experience with no backend dependency. All assessment logic, scoring, and recommendations are computed entirely on the client side.

> [!NOTE]
> HERLYTICS is an educational and wellness guidance tool. It does not constitute a medical diagnosis. All clinical indicators are designed to support, not replace, professional healthcare consultation.

---

## 2. Objectives

- Provide women with an accessible, evidence-based self-assessment tool for hormonal and metabolic health screening.
- Implement a transparent, 0–100 clinical screening indicator based on the **2023 International Evidence-based Guideline for PCOS (Rotterdam Consensus)**.
- Deliver personalized dietary and nutritional guidance based on individual biomarkers and health profiles.
- Enable daily lifestyle tracking (sleep, water intake, exercise, mood, weight) with visual trend analysis.
- Offer a curated recipe library and food finder with region- and allergen-aware filtering.
- Surface an Education Hub with clinically relevant articles on menstrual health, PCOS, nutrition, and stress management.
- Generate downloadable, print-ready clinical reports for use during healthcare provider consultations.

---

## 3. Technology Stack

| Category | Technology | Version |
|---|---|---|
| **UI Framework** | React | 19.2.8 |
| **Language** | TypeScript | ~6.0.2 |
| **Build Tool** | Vite | 8.3.0 |
| **Styling** | Tailwind CSS | 4.3.3 |
| **Charting** | Recharts | 3.10.1 |
| **Animations** | Framer Motion | 14.0.0 |
| **Icons** | Lucide React | 1.52.0 |
| **Confetti / UI FX** | canvas-confetti | 1.9.4 |
| **Linting** | Oxlint | 1.81.0 |
| **Package Manager** | npm | — |

---

## 4. System Architecture

HERLYTICS follows a **screen-based, state-driven SPA architecture**. The root `App` component holds all global state and orchestrates screen rendering via a `currentScreen` string key.

```
App (Root)
├── Sidebar (Collapsible, persistent on desktop)
├── Navbar (Top navigation bar)
└── Screen Renderer
    ├── LandingPage
    ├── LoginPage / SignupPage
    ├── OnboardingFlow
    ├── HealthAssessment      ← Multi-step assessment form
    ├── RiskPredictionResult  ← Clinical scoring output
    ├── Dashboard
    ├── CycleTracker
    ├── LifestyleTracker
    ├── DietPlanner
    ├── RecipeLibrary
    ├── FoodFinder
    ├── EducationHub
    └── ProfileView
```

**Global State (held in `App.tsx`)**
- `currentScreen` — Active screen routing
- `userProfile` — Logged-in user demographics and goals
- `assessmentData` — 20-question clinical health assessment answers
- `riskResult` — Computed screening result object from `assessmentLogic.ts`

---

## 5. Modules & Features

### 5.1 Landing Page & Authentication
- A branded landing page introducing the platform.
- **Login** and **Signup** pages with form validation.
- **Onboarding flow** to collect initial user demographics and wellness goals before first use.

### 5.2 Health Assessment (`HealthAssessment.tsx`)
A six-step, guided clinical questionnaire covering 20 questions across five assessment areas:

| Step | Area | Questions Covered |
|---|---|---|
| 0 | Introduction & Guidelines | Disclaimer & instructions |
| 1 | Area A — Basic Profile & Body Measurements | Q1–Q5: Age, menarche age, height, weight, weight change |
| 2 | Area B — Menstrual Patterns | Q6–Q9: Cycle regularity, cycle length, missed periods, pattern changes |
| 3 | Area C — Relevant Symptoms | Q10–Q13: Acne, facial/body hair, scalp thinning, prior PCOS evaluation |
| 4 | Area D — Medical & Family History | Q14–Q16: Blood glucose, family history (PCOS/T2D), medications |
| 5 | Area E — Lifestyle & Wellbeing | Q17–Q20: Sleep, stress, physical activity, eating pattern |
| 6 | Review & Final Submission | Complete answer review before computing results |

Assessment draft responses are auto-saved to `localStorage` to prevent data loss.

### 5.3 Risk Prediction Result (`RiskPredictionResult.tsx`)
Displays the computed clinical screening output including:
- Numeric screening score (0–100 scale) with score category badge
- Transparent score breakdown by domain (Ovulatory / Androgen / Metabolic)
- Screening summary and clinical notes
- Suggested questions to raise with a healthcare provider
- Relevant clinical laboratory tests to request
- Lifestyle and wellness overview
- Linkages to CycleTracker, DietPlanner, Recipes, and EducationHub

### 5.4 Dashboard (`Dashboard.tsx`)
A personalized home screen showing:
- Wellness score and quick-access module tiles
- Summary cards for recent cycle status, lifestyle logs, and nutrition progress
- Navigation shortcuts to all major platform modules

### 5.5 Cycle Tracker (`CycleTracker.tsx`)
- Monthly calendar view for logging period start/end dates
- Phase identification: Menstrual, Follicular, Ovulatory, Luteal
- Daily symptom logging: mood, flow intensity, pelvic discomfort, energy
- Fertile window and predicted ovulation day display

### 5.6 Lifestyle Tracker (`LifestyleTracker.tsx`)
Tabbed daily tracking for five vitality metrics:
- **Water intake** — Logged in ml, with daily goal progress ring
- **Sleep** — Hours and quality rating with weekly trend chart
- **Exercise** — Activity type, duration, and frequency log
- **Weight** — Daily weight log with Recharts area trend visualization
- **Mood** — Daily mood rating with emoji selector and historical log

### 5.7 Diet Planner (`DietPlanner.tsx`)
- Personalized daily meal plan generation based on user age, height, weight, and dietary preference (Veg / Non-Veg / Eggetarian)
- Region-based filtering: North, South, East, West Indian, Continental
- Allergen-aware food filtering
- Daily macronutrient totals (calories, protein, carbohydrates, fat)
- Downloadable diet chart in PDF format via `dietChartPdf.ts`
- Meal plan regeneration and slot-wise meal alternatives

### 5.8 Recipe Library (`RecipeLibrary.tsx`)
- Curated recipes categorized as: PCOS Friendly, Hormone Balance, Anti-inflammatory, High Protein, Quick & Easy
- Each recipe includes: prep time, calorie count, macros (protein, carbs, fat), ingredients, and step-by-step instructions
- Health benefit description per recipe
- Favoriting / bookmarking functionality

### 5.9 Food Finder (`FoodFinder.tsx`)
- Searchable food database sourced from `foodsData.ts` and `indian_healthy_foods.csv`
- Filters by food category, dietary type, and region
- Each food card displays nutritional summary and health relevance

### 5.10 Education Hub (`EducationHub.tsx`)
A curated article library covering:
- PCOS — Symptoms, causes, and evidence-based management
- Menstrual Health — Cycle phases and irregularity patterns
- Hormonal Health — Thyroid, prolactin, and estrogen imbalances
- Nutrition — Low-glycemic eating and anti-inflammatory foods
- Exercise — Phase-based movement protocols
- Stress Management — HPA axis regulation and sleep hygiene
- Fertility — Ovulation tracking and reproductive wellness

### 5.11 Profile View (`ProfileView.tsx`)
- Displays and allows editing of user demographics (name, email, age, height, weight)
- Shows wellness goals selected during onboarding
- Lists prior assessment completion status

---

## 6. Data Models

The core type definitions are declared in `src/types/index.ts`. Key interfaces are summarized below.

### `UserProfile`
```
name, email, age, heightCm, weightKg, cycleLength, periodDuration,
goals[], wellnessScore, onboarded, avatarUrl, hasCompletedAssessment
```

### `AssessmentData` (20-question input model)
```
Area A: age, menarcheAge, heightCm, weightKg, weightChangeRecentMonths
Area B: cycleRegularity, cycleLengthDays, missedPeriodsGaps, patternsChangedOverTime
Area C: acneExperience, facialBodyHair, scalpThinning, priorPCOSEvaluation
Area D: bloodGlucoseMetabolic, familyPCOSDiabetes, medicalConditionsMedications{}
Area E: sleepHoursHabit, sleepQualityHabit, stressLevelCurrent, physicalActivityLevel, eatingPattern
```

### `RiskPredictionResult`
```
numericScreeningScore (0–100), riskCategory, screeningCategory,
scoreBreakdown { ovulatory(0–40), androgen(0–40), metabolic(0–20), lifestyle(0) },
scoringMethodology, reportedAnswersSummary, factorsToDiscuss[],
lifestyleWellnessOverview, featureConnections, evaluationGuidance,
personalizedRecommendations, disclaimer
```

### `AppScreen` (Navigation States)
```
landing | login | signup | onboarding | assessment | risk_result |
dashboard | cycle | lifestyle | nutrition | recipes | food_finder | education | profile
```

---

## 7. Clinical Assessment Engine

**File:** `src/data/assessmentLogic.ts`

**Reference Framework:** 2023 International Evidence-based Guideline for the Assessment and Management of PCOS — Monash University / ESHRE / ASRM Guidelines.

The engine exposes four primary evaluation functions:

### 7.1 `calculateBmiProfile(age, menarcheAge, heightCm, weightKg)`
- Computes BMI using WHO adult standards.
- Applies adolescent context if age < 19 or years post-menarche < 3.
- Returns `bmiValue`, `category`, `isAdolescent`, and clinical explanation.

### 7.2 `evaluateMenstrualPattern(data)` — Ovulatory Domain (0–40 pts)

| Condition | Points |
|---|---|
| Regular cycles (21–35 days), no gaps | 0 |
| Mild timing fluctuation (>7–9 day variation) | 15 |
| Irregular cycles (>35 days or <21 days, 4–8/yr) | 30 |
| Prolonged amenorrhea (>90 days, <4/yr) | 40 |
| Hormonal contraception active | 0 (assessed neutrally) |

### 7.3 `evaluateAndrogenSigns(data)` — Androgen Domain (0–40 pts)

| Condition | Points |
|---|---|
| No significant androgen signs | 0 |
| Mild isolated stray coarse hairs or mild acne | 15 |
| Moderate single sign (jawline acne / chin hair / crown thinning) | 25 |
| Multiple signs or severe single sign (cystic acne / significant hirsutism) | 40 |

### 7.4 `evaluateMetabolicAndFamily(data)` — Metabolic Domain (0–20 pts)

| Condition | Points |
|---|---|
| No personal/family metabolic history | 0 |
| First-degree family PCOS or T2D history | 10 |
| Acanthosis Nigricans (skin fold darkening) | 15 |
| Documented prediabetes, T2D, or gestational diabetes | 20 |

### 7.5 `evaluateLifestyleAndWellbeing(data)` — Lifestyle Domain
Lifestyle factors (sleep, stress, activity, nutrition) are assessed for personalized wellness guidance **only** and contribute **strictly 0 points** to the clinical screening score, in accordance with international PCOS guidelines.

### 7.6 `calculateGuidelineAssessmentResult(data)` — Master Engine
Aggregates all domain scores (Ovulatory + Androgen + Metabolic) to produce the final `RiskPredictionResult`.

**Screening Categories:**

| Total Score | Category |
|---|---|
| 0–29 | Routine Baseline Monitoring |
| 30–59 | Discussion with Healthcare Provider Advised |
| ≥60 (or concurrent ≥30 Ovulatory + ≥25 Androgen) | Clinical Consultation Recommended |
| Prior formal diagnosis reported | Established PCOS Diagnosis — Active Care |

---

## 8. Diet Planning Engine

**File:** `src/data/dietEngine.ts`

- Accepts user nutrition profile inputs: age, height, weight, dietary preference, and regional cuisine preference.
- Calculates daily caloric target and macronutrient split.
- Generates a full-day meal plan across Breakfast, Lunch, Snack, and Dinner slots.
- Integrates Indian regional cuisine data from `src/data/indian_healthy_foods.csv` (processed via `scripts/parseFoods.js` and `scripts/generateFoodsData.js` into `foodsData.ts`).
- Applies allergen exclusion logic per user-selected allergen filters.
- Supports full plan regeneration and per-slot meal swapping.
- Meal plans are persisted to `localStorage` via `saveMealPlanToStorage` / `loadMealPlanFromStorage`.
- PDF export via `src/utils/dietChartPdf.ts`.

---

## 9. Project Structure

```
herlytics/
├── public/
│   ├── favicon.svg
│   ├── herlytics-logo.png
│   ├── herlytics-logo-transparent.png
│   ├── herlytics-symbol.png
│   ├── herlytics-symbol-solid.png
│   └── icons.svg
├── scripts/
│   ├── parseFoods.js           ← CSV parser for Indian foods data
│   └── generateFoodsData.js    ← Generates foodsData.ts from CSV
├── src/
│   ├── assets/                 ← Brand assets and images
│   ├── components/
│   │   ├── BrandLogo.tsx
│   │   ├── CycleTracker.tsx
│   │   ├── Dashboard.tsx
│   │   ├── DietPlanner.tsx
│   │   ├── EducationHub.tsx
│   │   ├── FoodCard.tsx
│   │   ├── FoodFinder.tsx
│   │   ├── HealthAssessment.tsx
│   │   ├── Illustration.tsx
│   │   ├── LandingPage.tsx
│   │   ├── LifestyleTracker.tsx
│   │   ├── LoginPage.tsx
│   │   ├── Navbar.tsx
│   │   ├── OnboardingFlow.tsx
│   │   ├── ProfileView.tsx
│   │   ├── RecipeLibrary.tsx
│   │   ├── RiskPredictionResult.tsx
│   │   ├── Sidebar.tsx
│   │   └── SignupPage.tsx
│   ├── data/
│   │   ├── assessmentLogic.ts  ← Clinical scoring engine
│   │   ├── dietEngine.ts       ← Meal plan generator
│   │   ├── foodsData.ts        ← Processed foods database
│   │   ├── indian_healthy_foods.csv
│   │   └── mockData.ts         ← Default state values
│   ├── types/
│   │   └── index.ts            ← All TypeScript interfaces
│   ├── utils/
│   │   ├── dietChartPdf.ts     ← PDF export utility
│   │   └── orderingLinks.ts    ← External food ordering integrations
│   ├── App.css
│   ├── App.tsx                 ← Root application component
│   ├── index.css
│   └── main.tsx                ← Vite entry point
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
└── .oxlintrc.json
```

---

## 10. Dependencies

### Runtime Dependencies

| Package | Version | Purpose |
|---|---|---|
| `react` | ^19.2.8 | Core UI framework |
| `react-dom` | ^19.2.8 | DOM rendering for React |
| `recharts` | ^3.10.1 | Data visualization (charts, trends) |
| `framer-motion` | ^14.0.0 | Animations and transitions |
| `lucide-react` | ^1.52.0 | Icon library |
| `canvas-confetti` | ^1.9.4 | Celebratory UI feedback effects |

### Development Dependencies

| Package | Version | Purpose |
|---|---|---|
| `vite` | ^8.3.0 | Build tool and dev server |
| `typescript` | ~6.0.2 | Static typing |
| `tailwindcss` | ^4.3.3 | Utility-first CSS framework |
| `@tailwindcss/vite` | ^4.3.3 | Tailwind Vite plugin |
| `@vitejs/plugin-react` | ^6.1.1 | React Vite plugin |
| `oxlint` | ^1.81.0 | JavaScript / TypeScript linter |
| `@types/react` | ^19.2.18 | React type definitions |
| `@types/react-dom` | ^19.2.7 | React DOM type definitions |
| `@types/node` | ^24.19.1 | Node.js type definitions |
| `@types/canvas-confetti` | ^1.9.0 | canvas-confetti types |

---

## 11. Conclusion

HERLYTICS is a comprehensive, clinical-reference-aligned women's health analytics platform built entirely as a modern frontend SPA. It combines evidence-based medical screening logic with practical lifestyle tracking and personalized nutrition planning into a single accessible interface.

The platform demonstrates the application of modern React ecosystem tooling — TypeScript strict typing, Vite-based builds, Tailwind CSS design systems, Recharts visualization, and Framer Motion animations — to solve a real, underserved healthcare need in the women's wellness space.

The clinical assessment engine, grounded in the **2023 Monash/ESHRE/ASRM International PCOS Guidelines**, provides transparent and defensible screening indicators while consistently emphasizing that all outputs are educational and not substitutes for professional medical diagnosis.

---

<div align="center">

---

*Submitted by*

**MITHUN R**
*III B.Sc. Computer Science*
*VET Institute of Arts and Science Co-Education College*

*November 2026*

---

*GitHub Repository: [https://github.com/mithunr03/HERLYTICS_v1](https://github.com/mithunr03/HERLYTICS_v1)*

</div>
