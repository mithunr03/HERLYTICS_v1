import React, { useState } from 'react';
import {
  COMMON_ALLERGENS,
  formatAllergenLabel,
} from '../utils/allergyPreferences';
import { ShieldAlert, Plus, X, Check, Edit3 } from 'lucide-react';

interface AllergyGatePanelProps {
  allergies: string[];
  dietPreference?: 'All' | 'Veg' | 'Non-veg' | 'Eggetarian';
  confirmed: boolean;
  onSave: (prefs: {
    allergies: string[];
    dietPreference?: 'All' | 'Veg' | 'Non-veg' | 'Eggetarian';
  }) => void;
  showDietPreference?: boolean;
  contextTitle?: string;
}

export const AllergyGatePanel: React.FC<AllergyGatePanelProps> = ({
  allergies,
  dietPreference = 'Veg',
  confirmed,
  onSave,
  showDietPreference = false,
  contextTitle = 'food recommendations and diet plans',
}) => {
  const [draftAllergies, setDraftAllergies] = useState<string[]>(allergies);
  const [noAllergiesSelected, setNoAllergiesSelected] = useState(
    confirmed && allergies.length === 0
  );
  const [draftDiet, setDraftDiet] = useState<
    'All' | 'Veg' | 'Non-veg' | 'Eggetarian'
  >(dietPreference);
  const [customInput, setCustomInput] = useState('');
  const [isEditing, setIsEditing] = useState(!confirmed);

  const toggleAllergen = (id: string) => {
    setNoAllergiesSelected(false);
    setDraftAllergies((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const handleAddCustom = () => {
    const cleaned = customInput.trim().toLowerCase();
    if (!cleaned) return;
    setNoAllergiesSelected(false);
    if (!draftAllergies.includes(cleaned)) {
      setDraftAllergies((prev) => [...prev, cleaned]);
    }
    setCustomInput('');
  };

  const handleToggleNone = () => {
    if (noAllergiesSelected) {
      setNoAllergiesSelected(false);
    } else {
      setNoAllergiesSelected(true);
      setDraftAllergies([]);
    }
  };

  const canConfirm = draftAllergies.length > 0 || noAllergiesSelected;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;
    onSave({
      allergies: noAllergiesSelected ? [] : draftAllergies,
      ...(showDietPreference ? { dietPreference: draftDiet } : {}),
    });
    setIsEditing(false);
  };

  if (confirmed && !isEditing) {
    return (
      <div className="p-4 rounded-2xl bg-white border border-[#E4DCEB] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#30243D]">
            <ShieldAlert className="w-4 h-4 text-[#7654B5]" />
            <span>Active Allergy &amp; Restriction Exclusions:</span>
          </span>
          {allergies.length === 0 ? (
            <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E4DCEB] text-[#675A72] font-medium">
              None reported
            </span>
          ) : (
            allergies.map((alg) => (
              <span
                key={alg}
                className="px-2.5 py-0.5 rounded-full bg-[#EDE4FA] border border-[#E4DCEB] text-[#65449F] font-semibold"
              >
                Excluding {formatAllergenLabel(alg)}
              </span>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setDraftAllergies(allergies);
            setNoAllergiesSelected(allergies.length === 0);
            setDraftDiet(dietPreference);
            setIsEditing(true);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#EDE4FA] border border-[#E4DCEB] text-xs font-semibold text-[#30243D] cursor-pointer transition-colors"
        >
          <Edit3 className="w-3.5 h-3.5 text-[#7654B5]" />
          <span>Update Allergies</span>
        </button>
      </div>
    );
  }

  const customAllergies = draftAllergies.filter(
    (a) => !COMMON_ALLERGENS.some((c) => c.id === a)
  );

  return (
    <form
      onSubmit={handleConfirm}
      className="p-5 rounded-[10px] bg-white border border-[#7654B5] space-y-5"
    >
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDE4FA] text-[#65449F] text-xs font-semibold">
          <ShieldAlert className="w-3.5 h-3.5 text-[#7654B5]" />
          <span>Safety Check Required Before Recommendations</span>
        </div>
        <h2 className="text-xl font-semibold text-[#30243D]">
          Confirm Food Allergies &amp; Dietary Restrictions
        </h2>
        <p className="text-sm text-[#675A72] max-w-2xl leading-relaxed">
          Before showing {contextTitle}, select any allergens or ingredients you need excluded. Selected allergens are treated as hard exclusions across all meals, recipes, food options, and PDF reports.
        </p>
      </div>

      {showDietPreference && (
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-[#675A72] block">
            Dietary Pattern
          </label>
          <div className="flex flex-wrap gap-2">
            {(['Veg', 'Eggetarian', 'Non-veg', 'All'] as const).map((pref) => (
              <button
                key={pref}
                type="button"
                onClick={() => setDraftDiet(pref)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${draftDiet === pref
                  ? 'bg-[#7654B5] text-white border-[#7654B5]'
                  : 'bg-[#FAF8F5] text-[#30243D] border-[#E4DCEB] hover:border-[#7654B5]'
                  }`}
              >
                {pref}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Common Allergens */}
      <div className="space-y-2.5">
        <label className="text-xs font-semibold uppercase tracking-wider text-[#675A72] block">
          Common Allergens (Select all that apply)
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {COMMON_ALLERGENS.map((item) => {
            const active = draftAllergies.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleAllergen(item.id)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer space-y-0.5 ${active
                  ? 'bg-[#EDE4FA] border-[#7654B5] text-[#65449F]'
                  : 'bg-[#FAF8F5] border-[#E4DCEB] text-[#30243D] hover:border-[#C8B8D8]'
                  }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{item.label}</span>
                  {active && <Check className="w-3.5 h-3.5 text-[#7654B5]" />}
                </div>
                <div className="text-[11px] text-[#675A72] truncate">
                  {item.examples}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Allergies */}
      <div className="space-y-2">
        <label
          htmlFor="custom-allergy-input"
          className="text-xs font-semibold uppercase tracking-wider text-[#675A72] block"
        >
          Other Allergies or Ingredient Restrictions
        </label>
        <div className="flex gap-2 max-w-md">
          <input
            id="custom-allergy-input"
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustom();
              }
            }}
            placeholder="e.g. sesame, mustard, mushroom, citrus"
            className="flex-1 px-3 py-2 rounded-xl border border-[#E4DCEB] bg-[#FAF8F5] text-xs text-[#30243D] focus:bg-white focus:outline-none focus:border-[#7654B5]"
          />
          <button
            type="button"
            onClick={handleAddCustom}
            className="px-3.5 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#EDE4FA] border border-[#E4DCEB] text-xs font-semibold text-[#30243D] flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        {customAllergies.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {customAllergies.map((alg) => (
              <span
                key={alg}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EDE4FA] border border-[#E4DCEB] text-xs font-semibold text-[#65449F]"
              >
                <span>{formatAllergenLabel(alg)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${alg}`}
                  onClick={() => toggleAllergen(alg)}
                  className="hover:text-[#30243D] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Explicit None Option + Confirm */}
      <div className="pt-4 border-t border-[#E4DCEB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          aria-pressed={noAllergiesSelected}
          onClick={handleToggleNone}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${noAllergiesSelected
            ? 'bg-[#EDE4FA] border-[#7654B5] text-[#65449F]'
            : 'bg-[#FAF8F5] border-[#E4DCEB] text-[#30243D] hover:border-[#7654B5]'
            }`}
        >
          <Check
            className={`w-3.5 h-3.5 ${noAllergiesSelected ? 'text-[#7654B5]' : 'text-transparent'
              }`}
          />
          <span>I have no known food allergies</span>
        </button>

        <div className="flex items-center gap-2">
          {confirmed && (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2.5 rounded-xl border border-[#E4DCEB] text-xs font-semibold text-[#675A72] hover:bg-[#FAF8F5] cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={!canConfirm}
            className="px-5 py-2.5 rounded-xl bg-[#7654B5] hover:bg-[#65449F] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Save &amp; Show Safe Recommendations
          </button>
        </div>
      </div>
    </form>
  );
};
