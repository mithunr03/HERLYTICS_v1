
import React, { useState, useEffect } from 'react';
import { AppScreen, UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { UserAvatar, formatDisplayName } from './UserAvatar';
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
  Menu,
  X,
  LogOut,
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
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    pending?: boolean;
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
          pending: !userProfile.hasCompletedAssessment,
        },
        { id: 'cycle', label: 'Cycle Tracker', icon: Calendar },
        { id: 'lifestyle', label: 'Habit Tracker', icon: Activity },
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
  ];

  const getScreenTitle = (screen: AppScreen): string => {
    switch (screen) {
      case 'dashboard':
        return 'Dashboard';
      case 'assessment':
        return 'Wellness Assessment';
      case 'risk_result':
        return 'Assessment Results';
      case 'cycle':
        return 'Cycle Tracker';
      case 'lifestyle':
        return 'Habit Tracker';
      case 'nutrition':
        return 'Diet Planner';
      case 'recipes':
        return 'Recipes';
      case 'food_finder':
        return 'Food Options';
      case 'education':
        return 'Education Hub';
      case 'profile':
        return 'Profile & Settings';
      default:
        return 'HerLytics';
    }
  };

  const displayName = formatDisplayName(userProfile.name) || 'Account';

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[var(--surface)] border-b border-[var(--border)]">
        <div
          className={`h-14 flex items-center justify-between ${isAuthOrLanding
            ? 'w-full px-4 sm:px-6 lg:px-10'
            : 'max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8'
            }`}
        >
          {/* Left: Mobile Menu / Brand (auth/landing/mobile) or Screen Title (desktop) */}
          <div className="flex items-center gap-3 min-w-0">
            {!isAuthOrLanding && (
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg)] transition-colors cursor-pointer"
              >
                <Menu className="w-[18px] h-[18px]" strokeWidth={1.5} />
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                setScreen(userProfile.onboarded ? 'dashboard' : 'landing')
              }
              className={`flex items-center text-left py-1 cursor-pointer ${!isAuthOrLanding ? 'lg:hidden' : ''
                }`}
              aria-label="HerLytics Home"
            >
              <BrandLogo
                variant="horizontal"
                size={isAuthOrLanding ? 'xs' : 'sm'}
                showTagline={isAuthOrLanding}
              />
            </button>

            {!isAuthOrLanding && (
              <h2 className="hidden lg:block font-heading text-[15px] font-semibold text-[var(--text)] truncate">
                {getScreenTitle(currentScreen)}
              </h2>
            )}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-4">
            {isAuthOrLanding ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setScreen('login')}
                  className="px-3 py-2 text-[13px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer rounded-[8px]"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('signup')}
                  className="px-4 h-9 rounded-[8px] bg-[var(--primary)] text-white text-[13px] font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                {userProfile.hasCompletedAssessment ? (
                  <button
                    type="button"
                    onClick={() => setScreen('assessment')}
                    className="text-[13px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer py-1.5 rounded-[8px]"
                  >
                    Retake Assessment
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setScreen('assessment')}
                    className="px-4 h-9 rounded-[8px] bg-[var(--primary)] text-white text-[13px] font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer"
                  >
                    <span className="hidden sm:inline">Start Assessment</span>
                    <span className="sm:hidden">Assess</span>
                  </button>
                )}

                {/* Plain circular avatar with initials — no bordered pill */}
                <button
                  type="button"
                  onClick={() => setScreen('profile')}
                  aria-label="Profile & Settings"
                  title={`${displayName} — Profile & Settings`}
                  className="rounded-full cursor-pointer transition-opacity hover:opacity-85"
                >
                  <UserAvatar
                    name={userProfile.name}
                    avatarUrl={userProfile.avatarUrl}
                    size="sm"
                  />
                </button>

                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    aria-label="Sign Out"
                    title="Sign Out"
                    className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg)] transition-colors cursor-pointer"
                  >
                    <LogOut className="w-[18px] h-[18px]" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE SLIDE-OUT NAVIGATION DRAWER */}
      {!isAuthOrLanding && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Drawer"
          className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-150 ${mobileDrawerOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
            }`}
        >
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="absolute inset-0 bg-[var(--text)]/30"
          />

          <div
            className={`relative w-64 max-w-[85vw] h-full bg-[var(--surface)] border-r border-[var(--border)] flex flex-col justify-between transition-transform duration-150 ${mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
          >
            <div className="h-14 px-4 border-b border-[var(--border)] flex items-center justify-between">
              <BrandLogo variant="horizontal" size="sm" showTagline={false} />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg)] cursor-pointer"
              >
                <X className="w-[18px] h-[18px]" strokeWidth={1.5} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              {navigationGroups.map((group) => (
                <div key={group.title} className="space-y-1.5">
                  <h4 className="px-3 text-[11px] uppercase font-medium tracking-[0.08em] text-[var(--text-muted)]">
                    {group.title}
                  </h4>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        currentScreen === item.id ||
                        (item.id === 'assessment' &&
                          currentScreen === 'risk_result');

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavClick(item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={`w-full flex items-center justify-between px-3 py-2 text-[14px] rounded-r-[8px] transition-colors cursor-pointer ${isActive
                            ? 'border-l-2 border-[var(--primary)] bg-[var(--tint)]/45 text-[var(--primary)] font-medium'
                            : 'border-l-2 border-transparent text-[var(--text-muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]'
                            }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon
                              strokeWidth={1.5}
                              className={`w-[18px] h-[18px] ${isActive
                                ? 'text-[var(--primary)]'
                                : 'text-[var(--text-muted)]'
                                }`}
                            />
                            <span>{item.label}</span>
                          </div>
                          {item.pending && (
                            <span className="text-[11px] text-[var(--text-muted)]">
                              Pending
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className="p-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleNavClick('profile')}
                className="flex items-center gap-3 text-left min-w-0 flex-1 px-2 py-1.5 rounded-[8px] hover:bg-[var(--bg)] cursor-pointer"
              >
                <UserAvatar
                  name={userProfile.name}
                  avatarUrl={userProfile.avatarUrl}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[var(--text)] truncate">
                    {displayName}
                  </p>
                  <p className="text-[12px] text-[var(--text-muted)] truncate">
                    Profile &amp; Settings
                  </p>
                </div>
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onLogout();
                  }}
                  aria-label="Sign Out"
                  className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg)] rounded-[8px] transition-colors cursor-pointer"
                >
                  <LogOut className="w-[18px] h-[18px]" strokeWidth={1.5} />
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
          className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-[var(--surface)] border-t border-[var(--border)] px-2 py-1.5 flex items-center justify-around"
        >
          {[
            { id: 'dashboard', label: 'Home', icon: Home },
            { id: 'assessment', label: 'Assess', icon: ClipboardCheck },
            { id: 'cycle', label: 'Cycle', icon: Calendar },
            { id: 'nutrition', label: 'Diet', icon: Utensils },
            { id: 'profile', label: 'Profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const isActive =
              currentScreen === item.id ||
              (item.id === 'assessment' && currentScreen === 'risk_result');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id as AppScreen)}
                className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-[8px] transition-colors cursor-pointer ${isActive
                  ? 'text-[var(--primary)] font-medium'
                  : 'text-[var(--text-muted)]'
                  }`}
              >
                <Icon
                  strokeWidth={1.5}
                  className={`w-[18px] h-[18px] ${isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
                    }`}
                />
                <span className="text-[11px]">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
};
