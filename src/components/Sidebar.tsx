import React, { useState } from 'react';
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
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface SidebarProps {
  currentScreen: AppScreen;
  setScreen: (screen: AppScreen) => void;
  userProfile: UserProfile;
  onLogout?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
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

export const Sidebar: React.FC<SidebarProps> = ({
  currentScreen,
  setScreen,
  userProfile,
  collapsed = false,
  onToggleCollapse,
}) => {
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const isCollapsed = onToggleCollapse ? collapsed : internalCollapsed;
  const toggleCollapse =
    onToggleCollapse || (() => setInternalCollapsed(!internalCollapsed));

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

  const displayName = formatDisplayName(userProfile.name) || 'Account';
  const isProfileActive = currentScreen === 'profile';

  return (
    <aside
      aria-label="Main Navigation Sidebar"
      className={`hidden lg:flex flex-col bg-[var(--surface)] border-r border-[var(--border)] transition-[width] duration-150 shrink-0 sticky top-0 h-screen select-none z-30 ${isCollapsed ? 'w-[72px]' : 'w-60'
        }`}
    >
      {/* Top Sidebar Header matching 56px slim bar */}
      <div
        className={`h-14 flex items-center border-b border-[var(--border)] shrink-0 ${isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
      >
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setScreen('dashboard')}
            className="flex items-center text-left overflow-hidden cursor-pointer rounded-[8px]"
            title="HerLytics Dashboard"
          >
            <BrandLogo variant="horizontal" size="sm" showTagline={false} />
          </button>
        )}

        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg)] transition-colors duration-150 cursor-pointer"
        >
          {isCollapsed ? (
            <ChevronRight className="w-[18px] h-[18px]" strokeWidth={1.5} />
          ) : (
            <ChevronLeft className="w-[18px] h-[18px]" strokeWidth={1.5} />
          )}
        </button>
      </div>

      {/* Grouped Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {navigationGroups.map((group) => (
          <div key={group.title} className="space-y-1.5">
            {!isCollapsed && (
              <h4 className="px-3 text-[11px] uppercase font-medium tracking-[0.08em] text-[var(--text-muted)]">
                {group.title}
              </h4>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  currentScreen === item.id ||
                  (item.id === 'assessment' && currentScreen === 'risk_result');

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setScreen(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    title={isCollapsed ? item.label : undefined}
                    className={`w-full flex items-center transition-colors duration-150 cursor-pointer ${isCollapsed
                      ? 'justify-center py-2.5 px-2 rounded-[8px]'
                      : 'justify-between px-3 py-2 text-[14px] rounded-r-[8px]'
                      } ${isActive
                        ? 'border-l-2 border-[var(--primary)] bg-[var(--tint)]/45 text-[var(--primary)] font-medium'
                        : 'border-l-2 border-transparent text-[var(--text-muted)] font-normal hover:bg-[var(--bg)] hover:text-[var(--text)]'
                      }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        strokeWidth={1.5}
                        className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
                          }`}
                      />
                      {!isCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </div>

                    {!isCollapsed && item.pending && (
                      <span className="text-[11px] text-[var(--text-muted)] shrink-0">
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

      {/* Bottom Profile & Settings Row */}
      <div className="border-t border-[var(--border)] p-3 shrink-0">
        <button
          type="button"
          onClick={() => setScreen('profile')}
          aria-current={isProfileActive ? 'page' : undefined}
          title={isCollapsed ? 'Profile & Settings' : undefined}
          className={`w-full flex items-center rounded-[8px] transition-colors duration-150 cursor-pointer ${isCollapsed ? 'justify-center p-2' : 'gap-3 px-2.5 py-2 text-left'
            } ${isProfileActive
              ? 'border-l-2 border-[var(--primary)] bg-[var(--tint)]/45 rounded-l-none'
              : 'border-l-2 border-transparent hover:bg-[var(--bg)]'
            }`}
        >
          <UserAvatar
            name={userProfile.name}
            avatarUrl={userProfile.avatarUrl}
            size="sm"
          />
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <div
                className={`text-[13px] truncate ${isProfileActive
                  ? 'font-medium text-[var(--primary)]'
                  : 'font-medium text-[var(--text)]'
                  }`}
              >
                {displayName}
              </div>
              <div className="text-[12px] text-[var(--text-muted)] truncate">
                Profile &amp; Settings
              </div>
            </div>
          )}
        </button>
      </div>
    </aside>
  );
};
