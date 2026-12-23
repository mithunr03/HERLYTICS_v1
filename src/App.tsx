import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppScreen, UserProfile, AssessmentData, RiskPredictionResult } from './types';
import { initialUserProfile, defaultRiskResult, emptyAssessment } from './data/mockData';
import { authApi, profileApi, assessmentApi, refreshAccessToken } from './lib/api';
import {
  loadNutritionPreferences,
  saveNutritionPreferences,
} from './utils/allergyPreferences';
import { computeHabitSummary, HabitTabId, loadHabitStore } from './utils/habitTracker';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { SignupPage } from './components/SignupPage';
import { OnboardingFlow } from './components/OnboardingFlow';
import { HealthAssessment } from './components/HealthAssessment';
import { RiskPredictionResult as RiskResultView } from './components/RiskPredictionResult';
import { Dashboard } from './components/Dashboard';
import { CycleTracker } from './components/CycleTracker';
import { HabitDashboard } from './components/HabitDashboard';
import { DietPlanner } from './components/DietPlanner';
import { RecipeLibrary } from './components/RecipeLibrary';
import { FoodFinder } from './components/FoodFinder';
import { EducationHub } from './components/EducationHub';
import { ProfileView } from './components/ProfileView';

const VALID_SCREENS: AppScreen[] = [
  'landing',
  'login',
  'signup',
  'onboarding',
  'dashboard',
  'assessment',
  'risk_result',
  'cycle',
  'lifestyle',
  'nutrition',
  'recipes',
  'food_finder',
  'education',
  'profile',
];

const VALID_HABIT_TABS: HabitTabId[] = [
  'plan',
  'water',
  'sleep',
  'exercise',
  'weight',
  'mood',
];

function getRouteFromHash(): { screen: AppScreen | null; habitTab: HabitTabId } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  const [base, sub] = raw.split('/');
  const screen = VALID_SCREENS.includes(base as AppScreen)
    ? (base as AppScreen)
    : null;
  const habitTab = VALID_HABIT_TABS.includes(sub as HabitTabId)
    ? (sub as HabitTabId)
    : 'plan';
  return { screen, habitTab };
}

function getScreenFromHash(): AppScreen | null {
  return getRouteFromHash().screen;
}

export function App() {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>(
    () => getRouteFromHash().screen ?? 'landing',
  );
  const [activeHabitTab, setActiveHabitTab] = useState<HabitTabId>(
    () => getRouteFromHash().habitTab,
  );
  const hasPushedHabitFromPlanRef = useRef(false);
  const [userProfile, setProfile] = useState<UserProfile>({
    ...initialUserProfile,
    name: '',
    email: '',
    wellnessScore: 0,
    onboarded: false,
    hasCompletedAssessment: false,
  });
  const [assessmentData, setAssessmentData] = useState<AssessmentData>(emptyAssessment);
  const [riskResult, setRiskResult] = useState<RiskPredictionResult>(defaultRiskResult);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const setScreen = useCallback(
    (nextScreen: AppScreen, options?: { replace?: boolean }) => {
      if (nextScreen === 'lifestyle') {
        hasPushedHabitFromPlanRef.current = false;
        setActiveHabitTab('plan');
      }
      setCurrentScreen((prev) => {
        const targetHash = `#/${nextScreen}`;
        if (prev === nextScreen && !options?.replace) {
          if (nextScreen === 'lifestyle' && window.location.hash !== targetHash) {
            window.history.pushState(
              { screen: nextScreen, habitTab: 'plan' },
              '',
              targetHash,
            );
          }
          return prev;
        }
        if (options?.replace) {
          window.history.replaceState(
            { screen: nextScreen, habitTab: 'plan' },
            '',
            targetHash,
          );
        } else if (window.location.hash !== targetHash) {
          window.history.pushState(
            { screen: nextScreen, habitTab: 'plan' },
            '',
            targetHash,
          );
        }
        return nextScreen;
      });
    },
    [],
  );

  const handleSelectHabitTab = useCallback((nextTab: HabitTabId) => {
    setActiveHabitTab((prevTab) => {
      const targetHash =
        nextTab === 'plan' ? '#/lifestyle' : `#/lifestyle/${nextTab}`;

      if (nextTab === 'plan') {
        if (prevTab !== 'plan' && hasPushedHabitFromPlanRef.current) {
          hasPushedHabitFromPlanRef.current = false;
          window.history.back();
          return prevTab;
        }
        hasPushedHabitFromPlanRef.current = false;
        if (window.location.hash !== targetHash) {
          window.history.replaceState(
            { screen: 'lifestyle', habitTab: 'plan' },
            '',
            targetHash,
          );
        }
        return 'plan';
      }

      if (prevTab === 'plan') {
        hasPushedHabitFromPlanRef.current = true;
        window.history.pushState(
          { screen: 'lifestyle', habitTab: nextTab },
          '',
          targetHash,
        );
      } else if (prevTab !== nextTab) {
        window.history.replaceState(
          { screen: 'lifestyle', habitTab: nextTab },
          '',
          targetHash,
        );
      }
      return nextTab;
    });
  }, []);

  // Sync browser Back / Forward buttons with in-app screen state
  useEffect(() => {
    const initialRoute = getRouteFromHash();
    const initialScreen = initialRoute.screen ?? 'landing';
    const initialHash =
      initialScreen === 'lifestyle' && initialRoute.habitTab !== 'plan'
        ? `#/lifestyle/${initialRoute.habitTab}`
        : `#/${initialScreen}`;
    window.history.replaceState(
      { screen: initialScreen, habitTab: initialRoute.habitTab },
      '',
      initialHash,
    );

    const handlePopState = (event: PopStateEvent) => {
      const stateScreen = event.state?.screen as AppScreen | undefined;
      const stateHabitTab = event.state?.habitTab as HabitTabId | undefined;
      const hashRoute = getRouteFromHash();
      const target =
        stateScreen && VALID_SCREENS.includes(stateScreen)
          ? stateScreen
          : hashRoute.screen ?? 'landing';
      const nextHabitTab =
        target === 'lifestyle'
          ? stateHabitTab && VALID_HABIT_TABS.includes(stateHabitTab)
            ? stateHabitTab
            : hashRoute.habitTab
          : 'plan';

      const publicScreens: AppScreen[] = ['landing', 'login', 'signup'];
      setCurrentScreen((_prev) => {
        const isSignedIn = Boolean(userProfile.email);
        if (!isSignedIn && !publicScreens.includes(target)) {
          window.history.replaceState(
            { screen: 'landing', habitTab: 'plan' },
            '',
            '#/landing',
          );
          setActiveHabitTab('plan');
          return 'landing';
        }
        if (
          isSignedIn &&
          (target === 'landing' || target === 'login' || target === 'signup')
        ) {
          window.history.replaceState(
            { screen: 'dashboard', habitTab: 'plan' },
            '',
            '#/dashboard',
          );
          setActiveHabitTab('plan');
          return 'dashboard';
        }
        if (nextHabitTab === 'plan') {
          hasPushedHabitFromPlanRef.current = false;
        }
        setActiveHabitTab(nextHabitTab);
        return target;
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [userProfile.email]);

  const hydrateSessionData = useCallback(async () => {
    const profile = await profileApi.get();
    const prefs = loadNutritionPreferences(profile.email);
    const mergedProfile: UserProfile = {
      ...profile,
      allergies: prefs.allergies,
      dietaryPreferencesConfirmed: prefs.dietaryPreferencesConfirmed,
      dietPreference: prefs.dietPreference,
    };
    setProfile(mergedProfile);

    if (profile.hasCompletedAssessment) {
      try {
        const latest = await assessmentApi.getLatest();
        setAssessmentData(latest.submission);
        setRiskResult(latest.result);
        const habitSummary = computeHabitSummary(
          loadHabitStore(profile.email),
          undefined,
          {
            assessmentBmi: latest.submission.bmi,
            heightCm: profile.heightCm,
            weightKg: profile.weightKg,
          },
        );
        const syncedWellness = Math.min(
          100,
          Math.max(0, Math.round(100 - latest.result.scorePercentage)) +
            habitSummary.wellnessBonus,
        );
        mergedProfile.wellnessScore = syncedWellness;
        setProfile((prev) => ({ ...prev, wellnessScore: syncedWellness }));
      } catch {
        // ignore if latest assessment cannot be retrieved
      }
    }

    return mergedProfile;
  }, []);

  const handleUpdateAllergyPreferences = useCallback(
    (prefs: {
      allergies: string[];
      dietPreference?: 'All' | 'Veg' | 'Non-veg' | 'Eggetarian';
    }) => {
      setProfile((prev) => {
        const nextPrefs = {
          allergies: prefs.allergies,
          dietaryPreferencesConfirmed: true,
          dietPreference: prefs.dietPreference ?? prev.dietPreference ?? 'Veg',
        };
        saveNutritionPreferences(prev.email, nextPrefs);
        return {
          ...prev,
          ...nextPrefs,
        };
      });
    },
    []
  );

  // Restore authenticated session on initial load using httpOnly refresh cookie
  useEffect(() => {
    let active = true;
    (async () => {
      const token = await refreshAccessToken();
      if (!token || !active) return;

      try {
        const profile = await hydrateSessionData();
        if (active) {
          const hashTarget = getScreenFromHash();
          const authedScreens: AppScreen[] = [
            'dashboard',
            'assessment',
            'risk_result',
            'cycle',
            'lifestyle',
            'nutrition',
            'recipes',
            'food_finder',
            'education',
            'profile',
          ];
          const next = !profile.onboarded
            ? 'onboarding'
            : hashTarget && authedScreens.includes(hashTarget)
              ? hashTarget
              : 'dashboard';
          setScreen(next, { replace: true });
        }
      } catch {
        // remain on landing if session hydration fails
      }
    })();

    return () => {
      active = false;
    };
  }, [hydrateSessionData]);

  const isAuthOrLanding = ['landing', 'login', 'signup', 'onboarding'].includes(currentScreen);

  // Scroll to top cleanly when switching screens
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [currentScreen]);

  const handleLoginSuccess = async (_email: string) => {
    const profile = await hydrateSessionData();
    setScreen(profile.onboarded ? 'dashboard' : 'onboarding', { replace: true });
  };

  const handleSignupSuccess = (name: string, email: string) => {
    setProfile((prev) => ({
      ...prev,
      name: name.trim() || prev.name,
      email: email.trim() || prev.email,
      onboarded: false,
      hasCompletedAssessment: false,
    }));
  };

  const handleLogout = async () => {
    await authApi.logout();
    setProfile({
      ...initialUserProfile,
      name: '',
      email: '',
      onboarded: false,
      hasCompletedAssessment: false,
    });
    setAssessmentData(emptyAssessment);
    setRiskResult(defaultRiskResult);
    setScreen('landing');
  };

  return (
    <div className="min-h-screen flex bg-[#FAF8F5] text-[#30243D] font-sans antialiased selection:bg-[#EDE4FA] selection:text-[#65449F] overflow-x-clip">

      {/* Persistent Collapsible Left Sidebar for Desktop & Laptop (in-app screens) */}
      {!isAuthOrLanding && (
        <Sidebar
          currentScreen={currentScreen}
          setScreen={setScreen}
          userProfile={userProfile}
          onLogout={handleLogout}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">

        {/* Responsive Header Bar */}
        <Navbar
          currentScreen={currentScreen}
          setScreen={setScreen}
          userProfile={userProfile}
          onLogout={handleLogout}
        />

        {/* Main Body View with Shared Horizontal & Vertical Padding */}
        <main className={`flex-1 w-full min-w-0 ${!isAuthOrLanding ? 'px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:pb-8' : ''}`}>
          <div className={!isAuthOrLanding ? 'w-full max-w-[1320px] mx-auto' : 'w-full'}>
          {currentScreen === 'landing' && (
            <LandingPage setScreen={setScreen} />
          )}

          {currentScreen === 'login' && (
            <LoginPage
              setScreen={setScreen}
              onLoginSuccess={handleLoginSuccess}
            />
          )}

          {currentScreen === 'signup' && (
            <SignupPage
              setScreen={setScreen}
              onSignupSuccess={handleSignupSuccess}
              onGoogleSuccess={handleLoginSuccess}
            />
          )}

          {currentScreen === 'onboarding' && (
            <OnboardingFlow
              userProfile={userProfile}
              setProfile={setProfile}
              setScreen={setScreen}
            />
          )}

          {currentScreen === 'assessment' && (
            <HealthAssessment
              assessmentData={assessmentData}
              setAssessmentData={setAssessmentData}
              setRiskResult={setRiskResult}
              setProfile={setProfile}
              setScreen={setScreen}
            />
          )}

          {currentScreen === 'risk_result' && (
            <RiskResultView
              riskResult={riskResult}
              assessmentData={assessmentData}
              userProfile={userProfile}
              setScreen={setScreen}
            />
          )}

          {currentScreen === 'dashboard' && (
            <Dashboard
              userProfile={userProfile}
              riskResult={riskResult}
              setScreen={setScreen}
              setProfile={setProfile}
            />
          )}

          {currentScreen === 'cycle' && (
            <CycleTracker setScreen={setScreen} />
          )}

          {currentScreen === 'lifestyle' && (
            <HabitDashboard
              setScreen={setScreen}
              activeTab={activeHabitTab}
              onSelectTab={handleSelectHabitTab}
              userProfile={userProfile}
              assessmentData={assessmentData}
              riskResult={riskResult}
              setProfile={setProfile}
            />
          )}

          {currentScreen === 'nutrition' && (
            <DietPlanner
              setScreen={setScreen}
              userProfile={userProfile}
              onUpdateAllergyPreferences={handleUpdateAllergyPreferences}
            />
          )}

          {currentScreen === 'recipes' && (
            <RecipeLibrary
              setScreen={setScreen}
              userProfile={userProfile}
              onUpdateAllergyPreferences={handleUpdateAllergyPreferences}
            />
          )}

          {currentScreen === 'food_finder' && (
            <FoodFinder
              setScreen={setScreen}
              userProfile={userProfile}
              onUpdateAllergyPreferences={handleUpdateAllergyPreferences}
            />
          )}

          {currentScreen === 'education' && (
            <EducationHub setScreen={setScreen} />
          )}

          {currentScreen === 'profile' && (
            <ProfileView
              userProfile={userProfile}
              setProfile={setProfile}
              riskResult={riskResult}
              setScreen={setScreen}
              onLogout={handleLogout}
            />
          )}
          </div>
        </main>
      </div>

    </div>
  );
}

export default App;
