import React, { useState, useEffect } from 'react';
import { AppScreen, UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { UserAvatar } from './UserAvatar';
import {
  Home,
  ClipboardCheck,
  Calendar,
  Activity,
  Utensils,
  ChefHat,
  Search,
  BookOpen,
  User,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

interface NavbarProps {
  currentScreen: AppScreen;
  setScreen: (screen: AppScreen) => void;
  userProfile: UserProfile;
  onLogout?: () => void;
}

interface NavGroup {
  title: string;
  items: {
    id: AppScreen;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[];
}

export const Navbar: React.FC<NavbarProps> = ({
  currentScreen,
  setScreen,
  userProfile,
  onLogout,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const isAuthOrLanding = [
    'landing',
    'login',
    'signup',
    'onboarding',
  ].includes(currentScreen);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavClick = (screen: AppScreen) => {
    setScreen(screen);
    setMobileDrawerOpen(false);
  };

  const navigationGroups: NavGroup[] = [
    {
      title: 'Health',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: Home },
        {
          id: 'assessment',
          label: 'Wellness Assessment',
          icon: ClipboardCheck,
          badge: userProfile.hasCompletedAssessment ? undefined : 'Pending',
        },
        { id: 'cycle', label: 'Cycle Tracker', icon: Calendar },
        { id: 'lifestyle', label: 'Insights & Vitality', icon: Activity },
      ],
    },
    {
      title: 'Nutrition',
      items: [
        { id: 'nutrition', label: 'Diet Planner', icon: Utensils },
        { id: 'recipes', label: 'Recipes', icon: ChefHat },
        { id: 'food_finder', label: 'Food Options', icon: Search },
      ],
    },
    {
      title: 'Learn',
      items: [{ id: 'education', label: 'Education Hub', icon: BookOpen }],
    },
    {
      title: 'Account',
      items: [{ id: 'profile', label: 'Profile & Settings', icon: User }],
    },
  ];

  const getScreenTitle = (screen: AppScreen): string => {
    switch (screen) {
      case 'dashboard':
        return 'Dashboard Overview';
      case 'assessment':
        return 'Wellness Assessment';
      case 'risk_result':
        return 'Assessment Results';
      case 'cycle':
        return 'Menstrual Cycle Tracker';
      case 'lifestyle':
        return 'Vitality & Habit Insights';
      case 'nutrition':
        return 'Personalized Diet Planner';
      case 'recipes':
        return 'Hormone-Friendly Recipe Library';
      case 'food_finder':
        return 'Nearby Nutritious Options';
      case 'education':
        return 'Educational Evidence Hub';
      case 'profile':
        return 'Profile & Health Preferences';
      default:
        return 'HerLytics';
    }
  };

  const displayName = userProfile.name?.trim() || 'Account';
  const firstName = displayName.split(' ')[0];

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm border-b border-[#E9E1E3]">
        {/* Subtle Non-Diagnostic Context Bar */}
        <div className="bg-[#FAF8F6] text-[#635B60] text-[11px] py-1.5 px-4 text-center border-b border-[#E8E2DE] flex items-center justify-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-[#2E6F5E] shrink-0" />
          <span>
            <strong className="font-semibold text-[#262124]">
              HerLytics Preventive Wellness:
            </strong>{' '}
            Educational screening and habit guidance only — not a medical
            diagnosis.
          </span>
        </div>

        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Logo (for auth/landing and mobile) or Screen Title (desktop in-app) */}
            <div className="flex items-center gap-3 min-w-0">
              {!isAuthOrLanding && (
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  className="lg:hidden p-2 rounded-lg bg-[#FAF8F6] border border-[#E9E1E3] text-[#292329] hover:bg-[#F7E9EE] transition-colors cursor-pointer"
                >
                  <Menu className="w-5 h-5" />
                </button>
              )}

              <button
                onClick={() =>
                  setScreen(userProfile.onboarded ? 'dashboard' : 'landing')
                }
                className={`flex items-center text-left py-1 cursor-pointer ${
                  !isAuthOrLanding ? 'lg:hidden' : ''
                }`}
                aria-label="HerLytics Home"
              >
                <BrandLogo variant="horizontal" size="sm" />
              </button>

              {!isAuthOrLanding && (
                <div className="hidden lg:flex items-center gap-2 min-w-0">
                  <h2 className="text-base font-semibold text-[#292329] tracking-tight truncate">
                    {getScreenTitle(currentScreen)}
                  </h2>
                </div>
              )}
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2.5">
              {isAuthOrLanding ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setScreen('login')}
                    className="px-4 py-2 text-xs font-semibold text-[#6E6269] hover:text-[#292329] transition-colors cursor-pointer rounded-lg"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => setScreen('signup')}
                    className="px-4 py-2 rounded-lg bg-[#8B3A56] text-white text-xs font-semibold hover:bg-[#6F2D45] transition-colors cursor-pointer"
                  >
                    Get Started
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => setScreen('assessment')}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      userProfile.hasCompletedAssessment
                        ? 'bg-[#FAF8F6] text-[#292329] border border-[#E9E1E3] hover:bg-[#F7E9EE]'
                        : 'bg-[#8B3A56] text-white hover:bg-[#6F2D45]'
                    }`}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">
                      {userProfile.hasCompletedAssessment
                        ? 'Retake Assessment'
                        : 'Start Assessment'}
                    </span>
                    <span className="sm:hidden">Assessment</span>
                  </button>

                  {/* User Profile Avatar Link */}
                  <button
                    onClick={() => setScreen('profile')}
                    aria-label="View Profile"
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                      currentScreen === 'profile'
                        ? 'border-[#8B3A56] bg-[#F7E9EE]'
                        : 'border-[#E9E1E3] bg-white hover:bg-[#FAF8F6]'
                    }`}
                  >
                    <UserAvatar
                      name={userProfile.name}
                      avatarUrl={userProfile.avatarUrl}
                      size="sm"
                    />
                    <span className="hidden sm:inline text-xs font-semibold text-[#292329] pr-1">
                      {firstName}
                    </span>
                  </button>

                  {/* Sign Out Button */}
                  {onLogout && (
                    <button
                      onClick={onLogout}
                      aria-label="Sign Out"
                      title="Sign Out"
                      className="p-2 rounded-lg text-[#6E6269] hover:text-[#6F2D45] hover:bg-[#F7E9EE] border border-[#E9E1E3] transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MOBILE SLIDE-OUT NAVIGATION DRAWER */}
      {!isAuthOrLanding && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Drawer"
          className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
            mobileDrawerOpen
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          }`}
        >
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="absolute inset-0 bg-[#292329]/35 backdrop-blur-xs"
          />

          <div
            className={`relative w-72 max-w-[85vw] h-full bg-white shadow-xl flex flex-col justify-between transition-transform duration-200 ${
              mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className="p-4 border-b border-[#E9E1E3] flex items-center justify-between">
              <BrandLogo variant="horizontal" size="sm" showTagline={false} />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-[#6E6269] hover:text-[#292329] hover:bg-[#FAF8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 mx-4 mt-4 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#292329] flex items-center gap-1.5">
                  {userProfile.hasCompletedAssessment ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#8B3A56]" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-[#8B3A56]" />
                  )}
                  <span>Assessment</span>
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7E9EE] text-[#6F2D45]">
                  {userProfile.hasCompletedAssessment ? 'Completed' : 'Pending'}
                </span>
              </div>
              <button
                onClick={() => handleNavClick('assessment')}
                className="w-full py-2 rounded-lg bg-[#8B3A56] text-white text-xs font-semibold hover:bg-[#6F2D45] transition-colors cursor-pointer"
              >
                {userProfile.hasCompletedAssessment
                  ? 'Review Assessment'
                  : 'Start Assessment'}
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {navigationGroups.map((group) => (
                <div key={group.title} className="space-y-1">
                  <h4 className="px-3 text-[10px] uppercase font-semibold tracking-wider text-[#6E6269]">
                    {group.title}
                  </h4>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = currentScreen === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleNavClick(item.id)}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                            isActive
                              ? 'bg-[#F7E9EE] text-[#6F2D45] font-semibold'
                              : 'text-[#6E6269] hover:bg-[#FAF8F6]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Icon
                              className={`w-4 h-4 ${
                                isActive ? 'text-[#8B3A56]' : 'text-[#B98A9A]'
                              }`}
                            />
                            <span>{item.label}</span>
                          </div>
                          {item.badge && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F7E9EE] text-[#8B3A56]">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className="p-4 border-t border-[#E9E1E3] bg-[#FAF8F6] flex items-center justify-between">
              <button
                onClick={() => handleNavClick('profile')}
                className="flex items-center gap-2.5 text-left min-w-0"
              >
                <UserAvatar
                  name={userProfile.name}
                  avatarUrl={userProfile.avatarUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#292329] truncate">
                    {displayName}
                  </p>
                  <p className="text-[10px] text-[#6E6269] truncate">
                    {userProfile.email || 'Signed in'}
                  </p>
                </div>
              </button>

              {onLogout && (
                <button
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onLogout();
                  }}
                  aria-label="Sign Out"
                  className="p-2 text-[#6E6269] hover:text-[#6F2D45] hover:bg-[#F7E9EE] rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM QUICK-NAVIGATION */}
      {!isAuthOrLanding && (
        <nav
          aria-label="Mobile Bottom Navigation"
          className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 backdrop-blur-sm border-t border-[#E9E1E3] px-2 py-1.5 flex items-center justify-around"
        >
          {[
            { id: 'dashboard', label: 'Home', icon: Home },
            { id: 'assessment', label: 'Assess', icon: ClipboardCheck },
            { id: 'cycle', label: 'Cycle', icon: Calendar },
            { id: 'nutrition', label: 'Diet', icon: Utensils },
            { id: 'profile', label: 'Profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setScreen(item.id as AppScreen)}
                className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg transition-colors ${
                  isActive ? 'text-[#8B3A56]' : 'text-[#6E6269]'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${
                    isActive ? 'text-[#8B3A56]' : 'text-[#6E6269]'
                  }`}
                />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
};
