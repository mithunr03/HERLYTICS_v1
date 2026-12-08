import React, { useState, useEffect, useCallback } from 'react';
import { AppScreen, UserProfile, AssessmentData, RiskPredictionResult } from './types';
import { initialUserProfile, defaultRiskResult, emptyAssessment } from './data/mockData';
import { authApi, profileApi, assessmentApi, refreshAccessToken } from './lib/api';
import {
  loadNutritionPreferences,
  saveNutritionPreferences,
} from './utils/allergyPreferences';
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
import { LifestyleTracker } from './components/LifestyleTracker';
import { DietPlanner } from './components/DietPlanner';
import { RecipeLibrary } from './components/RecipeLibrary';
import { FoodFinder } from './components/FoodFinder';
import { EducationHub } from './components/EducationHub';
import { ProfileView } from './components/ProfileView';

export function App() {
  const [currentScreen, setScreen] = useState<AppScreen>('landing');
  const [userProfile, setProfile] = useState<UserProfile>({
    ...initialUserProfile,
    onboarded: false,
  });
  const [assessmentData, setAssessmentData] = useState<AssessmentData>(emptyAssessment);
  const [riskResult, setRiskResult] = useState<RiskPredictionResult>(defaultRiskResult);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
          setScreen(profile.onboarded ? 'dashboard' : 'onboarding');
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

  const handleLoginSuccess = async (email: string) => {
    try {
      const profile = await hydrateSessionData();
      setScreen(profile.onboarded ? 'dashboard' : 'onboarding');
    } catch {
      setProfile((prev) => ({
        ...prev,
        email,
        onboarded: true,
      }));
      setScreen('dashboard');
    }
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
    <div className="min-h-screen flex bg-[#FAF8F6] text-[#292329] font-sans antialiased selection:bg-[#F7E9EE] selection:text-[#6F2D45] overflow-x-clip">
      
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

        {/* Main Body View with Safe Area for Mobile Bottom Nav */}
        <main className={`flex-1 w-full ${!isAuthOrLanding ? 'pb-20 lg:pb-8' : ''}`}>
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
            <LifestyleTracker setScreen={setScreen} />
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
        </main>
      </div>

    </div>
  );
}

export default App;
