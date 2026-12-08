import React, { useState } from 'react';
import { AppScreen, UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { DOMAIN_STYLES, getScreenDomain } from '../utils/domainTheme';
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
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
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

  return (
    <aside
      aria-label="Main Navigation Sidebar"
      className={`hidden lg:flex flex-col bg-white border-r border-[#E9E1E3] transition-all duration-200 shrink-0 sticky top-0 h-screen select-none z-30 ${
        isCollapsed ? 'w-[72px]' : 'w-60'
      }`}
    >
      {/* Top Sidebar Header with Brand Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#E9E1E3] shrink-0">
        <button
          onClick={() => setScreen('dashboard')}
          className="flex items-center text-left overflow-hidden cursor-pointer rounded-lg"
          title="HerLytics Dashboard"
        >
          {isCollapsed ? (
            <div className="mx-auto">
              <BrandLogo variant="mark" size="sm" />
            </div>
          ) : (
            <BrandLogo variant="horizontal" size="sm" showTagline={false} />
          )}
        </button>

        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-lg text-[#6E6269] hover:text-[#292329] hover:bg-[#FAF8F6] border border-[#E9E1E3] transition-colors cursor-pointer"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Grouped Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navigationGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!isCollapsed && (
              <h4 className="px-3 text-[11px] uppercase font-semibold tracking-wider text-[#6E6269]">
                {group.title}
              </h4>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  currentScreen === item.id ||
                  (item.id === 'assessment' && currentScreen === 'risk_result');
                const domainStyle = DOMAIN_STYLES[getScreenDomain(item.id)];

                return (
                  <button
                    key={item.id}
                    onClick={() => setScreen(item.id)}
                    title={isCollapsed ? item.label : undefined}
                    className={`w-full flex items-center rounded-lg transition-colors duration-150 cursor-pointer ${
                      isCollapsed
                        ? 'justify-center p-2.5'
                        : 'justify-between px-3 py-2 text-[13px] font-medium'
                    } ${
                      isActive
                        ? `${domainStyle.softBg} ${domainStyle.text} font-semibold`
                        : 'text-[#635B60] hover:bg-[#FAF8F6] hover:text-[#262124]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? domainStyle.iconText : domainStyle.mutedIconText
                        }`}
                      />
                      {!isCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </div>

                    {!isCollapsed && item.badge && (
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${domainStyle.softBg} ${domainStyle.text} ${domainStyle.border}`}>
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
    </aside>
  );
};
