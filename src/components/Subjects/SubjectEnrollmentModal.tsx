import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { PlayerProfile, SubjectPack, TossupQuestion } from '../../types/game';

interface SubjectPickerGridProps {
  subjects: SubjectPack[];
  questions: TossupQuestion[];
  selectedIds: string[];
  onToggle: (subjectId: string) => void;
  profile: PlayerProfile;
}

export const SubjectPickerGrid: React.FC<SubjectPickerGridProps> = ({
  subjects,
  questions,
  selectedIds,
  onToggle,
  profile,
}) => {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {subjects.map((subj) => {
        const isSelected = selectedIds.includes(subj.id);
        const qCount = questions.filter((q) => q.subjectId === subj.id).length;
        const sp = profile.subjectProgress?.[subj.id];

        return (
          <button
            key={subj.id}
            type="button"
            onClick={() => onToggle(subj.id)}
            className={`flex flex-col justify-between rounded-xl border p-4 text-left transition focus:outline-none ${
              isSelected
                ? 'border-[#2F5D50] bg-[#EEF4F1]/70'
                : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/60'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-serif text-base font-medium text-stone-900">
                {subj.name}
              </span>
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                  isSelected
                    ? 'border-[#2F5D50] bg-[#2F5D50] text-white'
                    : 'border-stone-300 bg-white'
                }`}
              >
                {isSelected && <Check className="h-3 w-3" />}
              </span>
            </div>

            <p className="mt-1 text-xs leading-relaxed text-stone-500">
              {subj.categories.join(' · ')}
            </p>

            <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-stone-400">
              <span>{qCount} questions</span>
              {sp && sp.totalXp > 0 && (
                <span className="text-[#2F5D50]">{sp.weeklyXp} wk XP</span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};

interface SubjectEnrollmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: SubjectPack[];
  questions: TossupQuestion[];
  profile: PlayerProfile;
  onSaveEnrollments: (enrolledIds: string[]) => void;
}

export const SubjectEnrollmentModal: React.FC<SubjectEnrollmentModalProps> = ({
  isOpen,
  onClose,
  subjects,
  questions,
  profile,
  onSaveEnrollments,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    profile.enrolledSubjectIds
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedIds(profile.enrolledSubjectIds);
    }
  }, [isOpen, profile.enrolledSubjectIds]);

  if (!isOpen) return null;

  const toggleSubject = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = () => {
    if (selectedIds.length === 0) return;
    onSaveEnrollments(selectedIds);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/25 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-stone-200 bg-[#FAF9F6] p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-stone-400">
              Subject Enrollments
            </div>
            <h2 className="mt-1 font-serif text-xl font-medium text-stone-900">
              Choose your study subjects
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Enroll in the 1–2+ subjects you want to specialize in. Each keeps its own XP, clue mode, and leaderboard.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-200/60 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <SubjectPickerGrid
          subjects={subjects}
          questions={questions}
          selectedIds={selectedIds}
          onToggle={toggleSubject}
          profile={profile}
        />

        <div className="flex items-center justify-between gap-3 border-t border-stone-200 pt-4">
          <span className="text-xs text-stone-500">
            {selectedIds.length === 0
              ? 'Select at least one subject'
              : `${selectedIds.length} subject${selectedIds.length === 1 ? '' : 's'} enrolled`}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-600 transition hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={selectedIds.length === 0}
              className="rounded-xl bg-stone-900 px-5 py-2 text-xs font-medium text-[#FAF9F6] transition hover:bg-stone-800 disabled:opacity-40"
            >
              Save subjects
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
