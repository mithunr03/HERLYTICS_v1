import React, { useState, useEffect } from 'react';
import { AppScreen, UserProfile, RiskPredictionResult, Recipe } from '../types';
import {
  ApiError,
  clearAccessToken,
  gdprApi,
  nutritionApi,
  profileApi,
} from '../lib/api';
import { UserAvatar } from './UserAvatar';
import {
  User,
  Heart,
  ShieldCheck,
  LogOut,
  Check,
  Edit3,
  Bookmark,
  ClipboardCheck,
  Download,
} from 'lucide-react';

interface ProfileViewProps {
  userProfile: UserProfile;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  riskResult: RiskPredictionResult;
  setScreen: (screen: AppScreen) => void;
  onLogout: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  userProfile,
  setProfile,
  riskResult,
  setScreen,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<
    'info' | 'goals' | 'history' | 'saved' | 'privacy'
  >('info');
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState(userProfile.name);
  const [ageInput, setAgeInput] = useState(userProfile.age);
  const [weightInput, setWeightInput] = useState(userProfile.weightKg);

  const [savedRecipesList, setSavedRecipesList] = useState<Recipe[]>([]);
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [privacyMessage, setPrivacyMessage] = useState<string | null>(null);
  const [privacyError, setPrivacyError] = useState<string | null>(null);

  useEffect(() => {
    setNameInput(userProfile.name);
    setAgeInput(userProfile.age);
    setWeightInput(userProfile.weightKg);
  }, [userProfile.name, userProfile.age, userProfile.weightKg]);

  useEffect(() => {
    if (activeTab !== 'saved') return;
    let active = true;
    setLoadingFavorites(true);
    nutritionApi
      .listFavorites()
      .then((items) => {
        if (active) setSavedRecipesList(items);
      })
      .catch(() => {
        if (active) setSavedRecipesList([]);
      })
      .finally(() => {
        if (active) setLoadingFavorites(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  const handleSaveProfile = async () => {
    try {
      const updated = await profileApi.update({
        name: nameInput,
        age: Number(ageInput),
        weightKg: Number(weightInput),
      });
      setProfile(updated);
    } catch {
      setProfile((prev) => ({
        ...prev,
        name: nameInput,
        age: ageInput,
        weightKg: weightInput,
      }));
    }
    setIsEditing(false);
  };

  const handleRemoveFavorite = async (recipeId: string) => {
    try {
      await nutritionApi.removeFavorite(recipeId);
      setSavedRecipesList((prev) => prev.filter((r) => r.id !== recipeId));
    } catch {
      // ignore
    }
  };

  const handleExportPersonalData = async () => {
    setPrivacyError(null);
    setPrivacyMessage(null);
    setExportingData(true);
    try {
      const data = await gdprApi.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'herlytics-personal-data-export.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setPrivacyMessage('Your personal data export has been downloaded.');
    } catch (err) {
      setPrivacyError(
        err instanceof ApiError
          ? err.message
          : 'Unable to export data. Please sign in and try again.',
      );
    } finally {
      setExportingData(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrivacyError(null);
    setPrivacyMessage(null);
    setDeletingAccount(true);
    try {
      await gdprApi.deleteAccount({
        password: deletePassword,
        confirmation: deleteConfirmation,
      });
      clearAccessToken();
      onLogout();
    } catch (err) {
      setPrivacyError(
        err instanceof ApiError
          ? err.message
          : 'Unable to delete account. Check your password and confirmation phrase.',
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const hasCompletedAssessment = Boolean(userProfile.hasCompletedAssessment);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
      <div className="max-w-[1100px] mx-auto space-y-6">
        {/* PROFILE HEADER CARD */}
        <div className="bg-white p-6 rounded-xl border border-[#E9E1E3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <UserAvatar
              name={userProfile.name}
              avatarUrl={userProfile.avatarUrl}
              size="lg"
            />
            <div className="space-y-1 min-w-0">
              <h1 className="text-xl font-semibold text-[#292329] truncate">
                {userProfile.name || 'Account Profile'}
              </h1>
              <p className="text-xs text-[#6E6269] truncate">
                {userProfile.email}
              </p>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#F4F1F2] text-[#3F373B] border border-[#E3DDE0] text-[11px] font-medium">
                HerLytics Member
              </span>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="px-4 py-2 rounded-lg border border-[#E9E1E3] text-xs font-semibold text-[#8B3A56] hover:bg-[#F7E9EE] transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-center"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* PROFILE TABS */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#E9E1E3] pb-2">
          {[
            { id: 'info', label: 'Personal & Health Info', icon: User },
            { id: 'goals', label: 'Wellness Goals', icon: Heart },
            {
              id: 'history',
              label: 'Assessment History',
              icon: ClipboardCheck,
            },
            { id: 'saved', label: 'Saved Recipes', icon: Bookmark },
            { id: 'privacy', label: 'Privacy & Data', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#F7E9EE] text-[#6F2D45] font-semibold'
                    : 'text-[#6E6269] hover:bg-[#FAF8F6] hover:text-[#292329]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: PERSONAL INFO */}
        {activeTab === 'info' && (
          <div className="bg-white p-6 rounded-xl border border-[#E9E1E3] space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#292329]">
                Basic Health Profile
              </h2>
              {isEditing ? (
                <button
                  onClick={() => void handleSaveProfile()}
                  className="px-4 py-2 rounded-lg bg-[#8B3A56] text-white text-xs font-semibold hover:bg-[#6F2D45] transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-3.5 py-2 rounded-lg border border-[#E9E1E3] text-xs font-semibold text-[#292329] hover:bg-[#FAF8F6] transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
              <div className="space-y-1.5">
                <label className="font-medium text-[#6E6269]">Full Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-[#E9E1E3] bg-white text-[#292329]"
                  />
                ) : (
                  <div className="p-3 rounded-lg bg-[#FAF8F6] border border-[#E9E1E3] font-semibold text-[#292329]">
                    {userProfile.name || 'Not set'}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="font-medium text-[#6E6269]">Age</label>
                {isEditing ? (
                  <input
                    type="number"
                    value={ageInput}
                    onChange={(e) => setAgeInput(Number(e.target.value))}
                    className="w-full p-2.5 rounded-lg border border-[#E9E1E3] bg-white text-[#292329]"
                  />
                ) : (
                  <div className="p-3 rounded-lg bg-[#FAF8F6] border border-[#E9E1E3] font-semibold text-[#292329] tabular-nums">
                    {userProfile.age} Years
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="font-medium text-[#6E6269]">
                  Weight (kg)
                </label>
                {isEditing ? (
                  <input
                    type="number"
                    value={weightInput}
                    onChange={(e) => setWeightInput(Number(e.target.value))}
                    className="w-full p-2.5 rounded-lg border border-[#E9E1E3] bg-white text-[#292329]"
                  />
                ) : (
                  <div className="p-3 rounded-lg bg-[#FAF8F6] border border-[#E9E1E3] font-semibold text-[#292329] tabular-nums">
                    {userProfile.weightKg} kg
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: WELLNESS GOALS */}
        {activeTab === 'goals' && (
          <div className="bg-white p-6 rounded-xl border border-[#E9E1E3] space-y-4">
            <h2 className="text-base font-semibold text-[#292329]">
              Your Active Goals
            </h2>
            {userProfile.goals.length === 0 ? (
              <p className="text-xs text-[#6E6269]">
                No wellness goals selected yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {userProfile.goals.map((goal, i) => (
                  <span
                    key={i}
                    className="px-3.5 py-1.5 rounded-lg bg-[#F7E9EE] text-[#6F2D45] text-xs font-medium border border-[#E9E1E3] flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5 text-[#8B3A56]" />
                    <span>{goal}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ASSESSMENT HISTORY */}
        {activeTab === 'history' && (
          <div className="bg-white p-6 rounded-xl border border-[#E9E1E3] space-y-4">
            <h2 className="text-base font-semibold text-[#292329]">
              Assessment History
            </h2>
            {hasCompletedAssessment ? (
              <div className="p-4 rounded-lg bg-[#FAF8F6] border border-[#E9E1E3] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="font-semibold text-[#292329]">
                    {riskResult.categoryTitle} ({riskResult.scorePercentage}
                    /100 · {riskResult.riskCategory})
                  </div>
                  <div className="text-[#6E6269]">
                    Generated on {riskResult.timestamp}
                  </div>
                </div>
                <button
                  onClick={() => setScreen('risk_result')}
                  className="px-4 py-2 rounded-lg bg-[#8B3A56] text-white text-xs font-semibold hover:bg-[#6F2D45] transition-colors cursor-pointer self-start sm:self-center"
                >
                  View Full Report
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-[#FAF8F6] border border-[#E9E1E3] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="text-[#6E6269]">
                  You haven&apos;t completed an assessment yet.
                </div>
                <button
                  onClick={() => setScreen('assessment')}
                  className="px-4 py-2 rounded-lg bg-[#8B3A56] text-white text-xs font-semibold hover:bg-[#6F2D45] transition-colors cursor-pointer"
                >
                  Start Assessment
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SAVED RECIPES */}
        {activeTab === 'saved' && (
          <div className="bg-white p-6 rounded-xl border border-[#E9E1E3] space-y-4">
            <h2 className="text-base font-semibold text-[#292329]">
              Saved Favorites
            </h2>
            {loadingFavorites ? (
              <p className="text-xs text-[#6E6269]">
                Loading saved recipes...
              </p>
            ) : savedRecipesList.length === 0 ? (
              <div className="text-xs text-[#6E6269] space-y-3">
                <p>
                  No saved recipes yet. Browse the Recipe Library to save your
                  favorites.
                </p>
                <button
                  type="button"
                  onClick={() => setScreen('recipes')}
                  className="px-4 py-2 rounded-lg bg-[#8B3A56] text-white text-xs font-semibold hover:bg-[#6F2D45] cursor-pointer"
                >
                  Browse Recipes
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedRecipesList.map((recipe) => (
                  <div
                    key={recipe.id}
                    className="p-4 rounded-lg border border-[#E9E1E3] bg-[#FAF8F6] flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={recipe.image}
                        alt={recipe.title}
                        className="w-14 h-14 rounded-lg object-cover shrink-0 border border-[#E9E1E3]"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-xs text-[#292329] truncate">
                          {recipe.title}
                        </div>
                        <div className="text-[11px] text-[#6E6269]">
                          {recipe.category} · {recipe.prepTime}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemoveFavorite(recipe.id)}
                      className="text-xs font-semibold text-[#8B3A56] hover:text-[#6F2D45] hover:underline shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: PRIVACY & SECURITY */}
        {activeTab === 'privacy' && (
          <div className="bg-white p-6 rounded-xl border border-[#E9E1E3] space-y-5">
            <h2 className="text-base font-semibold text-[#292329]">
              Privacy &amp; Data Control
            </h2>

            <div className="p-4 rounded-lg bg-[#FAF8F6] border border-[#E9E1E3] text-xs text-[#292329] space-y-1">
              <div className="font-semibold">
                Account-Scoped Data &amp; Server Encryption
              </div>
              <p className="text-[#6E6269]">
                Your assessment answers and results are encrypted at rest on the
                server and scoped to your authenticated account. You can export
                your personal data or permanently delete your account below.
              </p>
            </div>

            {privacyMessage && (
              <div className="p-3.5 rounded-lg bg-[#F7E9EE] border border-[#E9E1E3] text-xs text-[#6F2D45] font-medium">
                {privacyMessage}
              </div>
            )}

            {privacyError && (
              <div className="p-3.5 rounded-lg bg-[#F7E9EE] border border-[#B98A9A] text-xs text-[#6F2D45] font-medium">
                {privacyError}
              </div>
            )}

            <div className="p-4 rounded-lg bg-[#FAF8F6] border border-[#E9E1E3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-0.5 text-xs">
                <div className="font-semibold text-[#292329]">
                  Export Personal Data (JSON)
                </div>
                <div className="text-[#6E6269]">
                  Downloads your profile, decrypted assessments, cycle logs, and
                  saved favorites.
                </div>
              </div>
              <button
                type="button"
                disabled={exportingData}
                onClick={() => void handleExportPersonalData()}
                className="px-4 py-2 rounded-lg bg-[#8B3A56] text-white text-xs font-semibold hover:bg-[#6F2D45] transition-colors cursor-pointer disabled:opacity-60 shrink-0 inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {exportingData ? 'Exporting...' : 'Download My Data'}
                </span>
              </button>
            </div>

            <form
              onSubmit={(e) => void handleDeleteAccount(e)}
              className="p-5 rounded-lg border border-[#E9E1E3] bg-[#F7E9EE]/40 space-y-4 text-xs"
            >
              <div className="space-y-1">
                <div className="font-semibold text-[#6F2D45]">
                  Delete Account Permanently
                </div>
                <p className="text-[#6E6269]">
                  This permanently deletes your profile, assessments, cycle
                  logs, and favorites, and anonymizes audit records.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  required
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your password"
                  className="px-3 py-2 rounded-lg border border-[#E9E1E3] bg-white text-xs text-[#292329]"
                />
                <input
                  type="text"
                  required
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  placeholder='Type "DELETE MY ACCOUNT"'
                  className="px-3 py-2 rounded-lg border border-[#E9E1E3] bg-white text-xs text-[#292329]"
                />
              </div>

              <button
                type="submit"
                disabled={
                  deletingAccount || deleteConfirmation !== 'DELETE MY ACCOUNT'
                }
                className="px-4 py-2 rounded-lg bg-[#6F2D45] text-white text-xs font-semibold hover:bg-[#8B3A56] transition-colors cursor-pointer disabled:opacity-50"
              >
                {deletingAccount
                  ? 'Deleting...'
                  : 'Permanently Delete Account'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
