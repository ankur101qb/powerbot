import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CoachRole,
  CoachRosterMember,
  CoachStudentRecord,
  ParentSettings,
  ProgramSettings,
  SubjectPack,
  TossupQuestion,
} from '../../types/game';
import {
  buildPacketGeneratorPrompt,
  generateQuestionsWithGemini,
} from '../../utils/geminiService';
import { buildQuestionStringFromClues } from '../../utils/questionParser';
import {
  exportQuestionBankJson,
  parseQuestionBankPayload,
  SAMPLE_QUESTION_BANK_CSV,
  SAMPLE_QUESTION_BANK_JSON,
} from '../../utils/storage';
import {
  deleteStudentProfileAdminSupabase,
  fetchAdminJoinCode,
  fetchAllSchoolStudents,
  fetchCoachRoster,
  inviteCoachSupabase,
  removeCoachSupabase,
  updateProgramSettingsSupabase,
} from '../../utils/supabaseClient';

interface ParentStudioProps {
  coachRole: CoachRole;
  coachEmail: string;
  programSettings: ProgramSettings;
  onUpdateProgramSettings: (next: ProgramSettings) => void;
  subjects: SubjectPack[];
  activeSubject: SubjectPack;
  onAddSubject: (newPack: SubjectPack) => void;
  allQuestions: TossupQuestion[];
  customQuestions: TossupQuestion[];
  onImportQuestions: (
    newQuestions: TossupQuestion[],
    bankSubject?: SubjectPack
  ) => void;
  onDeleteCustomQuestion: (id: string) => void;
  settings: ParentSettings;
  onUpdateSettings: (next: ParentSettings) => void;
}

type StudioSubTab = 'students' | 'questions' | 'team-settings';
type QuestionToolMode = 'single' | 'bulk' | 'ai';

function formatRelativeDay(isoString: string): string {
  if (!isoString) return '—';
  const then = new Date(isoString).getTime();
  if (Number.isNaN(then)) return '—';
  const diffDays = Math.floor((Date.now() - then) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

export const ParentStudio: React.FC<ParentStudioProps> = ({
  coachRole,
  coachEmail,
  programSettings,
  onUpdateProgramSettings,
  subjects,
  activeSubject,
  onAddSubject,
  allQuestions,
  customQuestions,
  onImportQuestions,
  onDeleteCustomQuestion,
  settings,
  onUpdateSettings,
}) => {
  const isAdmin = coachRole === 'admin';
  const [subTab, setSubTab] = useState<StudioSubTab>('students');

  // =========================================================
  // TAB 1: Students Dashboard
  // =========================================================
  const [students, setStudents] = useState<CoachStudentRecord[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState<boolean>(false);
  const [studentSubjectFilter, setStudentSubjectFilter] =
    useState<string>('ALL');
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(
    null
  );
  const [confirmRemoveStudentId, setConfirmRemoveStudentId] = useState<
    string | null
  >(null);

  const loadStudents = useCallback(async () => {
    setIsLoadingStudents(true);
    const list = await fetchAllSchoolStudents(settings);
    setStudents(list);
    setIsLoadingStudents(false);
  }, [settings]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const filteredStudents = useMemo(() => {
    if (studentSubjectFilter === 'ALL') return students;
    return students
      .filter((s) =>
        s.subjects.some(
          (sub) =>
            sub.subjectId === studentSubjectFilter &&
            (sub.isEnrolled || sub.totalXp > 0)
        )
      )
      .sort((a, b) => {
        const aXp =
          a.subjects.find((sub) => sub.subjectId === studentSubjectFilter)
            ?.weeklyXp || 0;
        const bXp =
          b.subjects.find((sub) => sub.subjectId === studentSubjectFilter)
            ?.weeklyXp || 0;
        return bXp - aXp;
      });
  }, [students, studentSubjectFilter]);

  const teamSummary = useMemo(() => {
    const totalStudyMin = Math.round(
      students.reduce((acc, s) => acc + s.weeklyStudySeconds, 0) / 60
    );
    const totalWeeklyXp = students.reduce((acc, s) => acc + s.weeklyXp, 0);
    const totalPlayed = students.reduce(
      (acc, s) => acc + s.weeklyQuestionsPlayed,
      0
    );
    const totalCorrect = students.reduce(
      (acc, s) => acc + s.weeklyQuestionsCorrect,
      0
    );
    const avgAccuracy =
      totalPlayed > 0 ? Math.round((totalCorrect / totalPlayed) * 100) : 0;
    return {
      count: students.length,
      totalStudyMin,
      totalWeeklyXp,
      avgAccuracy,
    };
  }, [students]);

  const handleRemoveStudent = async (profileId: string) => {
    const res = await deleteStudentProfileAdminSupabase(profileId, settings);
    if (res.ok) {
      setStudents((prev) => prev.filter((s) => s.id !== profileId));
    }
    setConfirmRemoveStudentId(null);
  };

  // =========================================================
  // TAB 2: Collaborative Question Bank
  // =========================================================
  const [questionToolMode, setQuestionToolMode] =
    useState<QuestionToolMode>('single');
  const [targetSubjectId, setTargetSubjectId] = useState<string>(
    activeSubject.id
  );
  const [questionListSubjectFilter, setQuestionListSubjectFilter] =
    useState<string>('ALL');

  const selectedSubjectObj =
    subjects.find((s) => s.id === targetSubjectId) || subjects[0];

  const [qCategory, setQCategory] = useState<string>(
    selectedSubjectObj.categories[0] || 'General'
  );
  const [qAnswer, setQAnswer] = useState<string>('');
  const [qAliases, setQAliases] = useState<string>('');
  const [qBronze, setQBronze] = useState<string>('');
  const [qSilver, setQSilver] = useState<string>('');
  const [qGold, setQGold] = useState<string>('');
  const [qSummary, setQSummary] = useState<string>('');
  const [qArticleUrl, setQArticleUrl] = useState<string>('');
  const [qVideoUrl, setQVideoUrl] = useState<string>('');
  const [quickAddFeedback, setQuickAddFeedback] = useState<string | null>(null);

  const [bankRawText, setBankRawText] = useState<string>(
    SAMPLE_QUESTION_BANK_JSON
  );
  const [bankStatus, setBankStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [aiTopic, setAiTopic] = useState<string>('');
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [aiStatus, setAiStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qAnswer.trim() || !qBronze.trim()) return;

    const clues = {
      gold: qGold.trim() || undefined,
      silver: qSilver.trim() || undefined,
      bronze: qBronze.trim(),
    };

    const newQ: TossupQuestion = {
      id: `manual-${Date.now()}`,
      subjectId: targetSubjectId,
      category: qCategory.trim() || 'General',
      question: buildQuestionStringFromClues(clues),
      clues,
      answer: qAnswer.trim(),
      acceptable: qAliases
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      coreDefinition: qBronze.trim(),
      triggerTrivia: qSilver.trim() ? [qSilver.trim()] : undefined,
      explainer:
        qSummary.trim() || qArticleUrl.trim() || qVideoUrl.trim()
          ? {
              summary:
                qSummary.trim() ||
                `${qAnswer.trim()} is a key concept in ${
                  qCategory.trim() || selectedSubjectObj.name
                }.`,
              diagramType: 'general',
              articleUrl: qArticleUrl.trim() || undefined,
              videoUrl: qVideoUrl.trim() || undefined,
              videoTitle: `Learn more about ${qAnswer.trim()}`,
              videoChannel: 'Educational Video',
              videoSearchQuery: `${qAnswer.trim()} explained`,
            }
          : undefined,
      isCustom: true,
      createdByEmail: coachEmail,
    };

    onImportQuestions([newQ]);
    setQAnswer('');
    setQAliases('');
    setQBronze('');
    setQSilver('');
    setQGold('');
    setQSummary('');
    setQArticleUrl('');
    setQVideoUrl('');
    setQuickAddFeedback(`Added "${newQ.answer}" to ${selectedSubjectObj.name}.`);
    setTimeout(() => setQuickAddFeedback(null), 3500);
  };

  const handleBulkUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const text = reader.result;
        setBankRawText(text);
        try {
          const res = parseQuestionBankPayload(
            text,
            targetSubjectId,
            file.name
          );
          const attributed = res.questions.map((q) => ({
            ...q,
            createdByEmail: coachEmail,
          }));
          onImportQuestions(attributed, res.subjectPack);
          setBankStatus({
            type: 'success',
            message: `Uploaded "${file.name}" — imported ${attributed.length} question(s)${
              res.subjectPack ? ` into "${res.subjectPack.name}"` : ''
            }.`,
          });
        } catch (err) {
          setBankStatus({
            type: 'error',
            message:
              err instanceof Error ? err.message : 'Failed to parse file.',
          });
        }
      }
    };
    reader.readAsText(file);
  };

  const handleImportFromTextarea = () => {
    setBankStatus(null);
    try {
      const res = parseQuestionBankPayload(bankRawText, targetSubjectId);
      const attributed = res.questions.map((q) => ({
        ...q,
        createdByEmail: coachEmail,
      }));
      onImportQuestions(attributed, res.subjectPack);
      setBankStatus({
        type: 'success',
        message: `Imported ${attributed.length} question(s)${
          res.subjectPack ? ` into "${res.subjectPack.name}"` : ''
        }.`,
      });
    } catch (err) {
      setBankStatus({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Invalid Question Bank format.',
      });
    }
  };

  const downloadTextFile = (
    content: string,
    filename: string,
    mimeType: string
  ) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateWithGemini = async () => {
    if (!aiTopic.trim()) return;
    if (!settings.geminiApiKey.trim()) {
      setAiStatus({
        type: 'error',
        message:
          'Add your Gemini API key under Settings & Team, or copy the prompt to paste into any AI chat.',
      });
      return;
    }

    setIsGeneratingAi(true);
    setAiStatus(null);
    try {
      const generated = await generateQuestionsWithGemini(
        settings.geminiApiKey,
        aiTopic,
        qCategory,
        targetSubjectId,
        selectedSubjectObj.name
      );
      const attributed = generated.map((q) => ({
        ...q,
        createdByEmail: coachEmail,
      }));
      onImportQuestions(attributed);
      setAiStatus({
        type: 'success',
        message: `Generated and added ${attributed.length} questions on "${aiTopic}".`,
      });
    } catch (err) {
      setAiStatus({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Failed to generate questions.',
      });
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleCopyPrompt = () => {
    const prompt = buildPacketGeneratorPrompt(
      aiTopic || 'Renaissance Art',
      qCategory,
      selectedSubjectObj.name
    );
    navigator.clipboard.writeText(prompt).catch(() => {});
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 3000);
  };

  const visibleCustomQuestions = useMemo(() => {
    if (questionListSubjectFilter === 'ALL') return customQuestions;
    return customQuestions.filter(
      (q) => q.subjectId === questionListSubjectFilter
    );
  }, [customQuestions, questionListSubjectFilter]);

  // =========================================================
  // TAB 3: Global Program Settings & Coach Roster
  // =========================================================
  const [draftProgram, setDraftProgram] =
    useState<ProgramSettings>(programSettings);
  const [adminJoinCode, setAdminJoinCode] = useState<string>('');
  const [isSavingGlobal, setIsSavingGlobal] = useState<boolean>(false);
  const [globalSaveMessage, setGlobalSaveMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [coachRoster, setCoachRoster] = useState<CoachRosterMember[]>([]);
  const [inviteEmail, setInviteEmail] = useState<string>('');
  const [inviteName, setInviteName] = useState<string>('');
  const [inviteFeedback, setInviteFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [copiedInviteEmail, setCopiedInviteEmail] = useState<string | null>(
    null
  );

  const [newSubjectName, setNewSubjectName] = useState<string>('');
  const [newSubjectCategories, setNewSubjectCategories] = useState<string>(
    'Unit 1, Unit 2, Unit 3'
  );

  useEffect(() => {
    setDraftProgram(programSettings);
  }, [programSettings]);

  const loadRosterAndSecrets = useCallback(async () => {
    const roster = await fetchCoachRoster(settings);
    setCoachRoster(roster);
    if (isAdmin) {
      const code = await fetchAdminJoinCode(settings);
      setAdminJoinCode(code);
    }
  }, [settings, isAdmin]);

  useEffect(() => {
    loadRosterAndSecrets();
  }, [loadRosterAndSecrets]);

  const handleSaveGlobalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setIsSavingGlobal(true);
    setGlobalSaveMessage(null);

    const res = await updateProgramSettingsSupabase(
      draftProgram,
      adminJoinCode,
      coachEmail,
      settings
    );
    setIsSavingGlobal(false);

    if (!res.ok) {
      setGlobalSaveMessage({
        type: 'error',
        text: res.error || 'Could not save global settings.',
      });
      return;
    }

    onUpdateProgramSettings(draftProgram);
    setGlobalSaveMessage({
      type: 'success',
      text: 'Global program settings updated for all students.',
    });
    setTimeout(() => setGlobalSaveMessage(null), 3500);
  };

  const handleInviteCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !inviteEmail.trim()) return;
    setInviteFeedback(null);

    const res = await inviteCoachSupabase(
      inviteEmail,
      inviteName,
      coachEmail,
      settings
    );
    if (!res.ok) {
      setInviteFeedback({
        type: 'error',
        text: res.error || 'Failed to invite coach.',
      });
      return;
    }

    const clean = inviteEmail.trim().toLowerCase();
    setInviteEmail('');
    setInviteName('');
    setInviteFeedback({
      type: 'success',
      text: `Invited ${clean}. Copy the invite note below to share with them.`,
    });
    loadRosterAndSecrets();
  };

  const handleRemoveCoach = async (email: string) => {
    if (!isAdmin || email.toLowerCase() === coachEmail.toLowerCase()) return;
    const res = await removeCoachSupabase(email, settings);
    if (res.ok) {
      setCoachRoster((prev) => prev.filter((c) => c.email !== email));
    }
  };

  const handleCopyInviteInstructions = (targetEmail: string) => {
    const appUrl = window.location.origin;
    const message = `You've been invited as a parent coach for ${draftProgram.programName} on PowerBot.\n\n1. Open ${appUrl}\n2. Click "Coaches-Only" in the top bar\n3. Choose "Activate invite" and set a password using ${targetEmail}`;
    navigator.clipboard.writeText(message).catch(() => {});
    setCopiedInviteEmail(targetEmail);
    setTimeout(() => setCopiedInviteEmail(null), 3000);
  };

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    const id =
      newSubjectName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Date.now().toString().slice(-3);

    const cats = newSubjectCategories
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    onAddSubject({
      id,
      name: newSubjectName.trim(),
      shortName: newSubjectName.trim().slice(0, 16),
      description: `Question bank for ${newSubjectName.trim()}`,
      icon: '',
      accentColor: 'stone',
      categories: cats.length > 0 ? cats : ['General'],
    });
    setTargetSubjectId(id);
    setNewSubjectName('');
  };

  const subTabs: Array<{ id: StudioSubTab; label: string }> = [
    { id: 'students', label: 'Students' },
    { id: 'questions', label: 'Questions' },
    { id: 'team-settings', label: 'Settings & Team' },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 pt-5 pb-14">
      {/* Clean 3-Tab Underline Navigation */}
      <div className="flex items-center gap-6 border-b border-stone-200">
        {subTabs.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`relative pb-3 text-sm transition focus:outline-none ${
                active
                  ? 'font-medium text-stone-900'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              {t.label}
              {active && (
                <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#2F5D50]" />
              )}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: STUDENTS PROGRESS DASHBOARD                                */}
      {/* ================================================================= */}
      {subTab === 'students' && (
        <div className="space-y-6">
          {/* Team Summary Strip */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-stone-400">
                  {programSettings.programName}
                </div>
                <h2 className="mt-0.5 font-serif text-xl font-medium text-stone-900">
                  Student Progress
                </h2>
              </div>
              <button
                type="button"
                onClick={loadStudents}
                disabled={isLoadingStudents}
                aria-label="Refresh students"
                className="rounded-lg border border-stone-200 bg-[#FAF9F6] p-1.5 text-stone-500 transition hover:border-stone-300 hover:text-stone-900"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    isLoadingStudents ? 'animate-spin' : ''
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-3 divide-x divide-stone-200 border-t border-stone-100 pt-4 text-center sm:text-left">
              <div className="pr-3">
                <div className="text-xs text-stone-400">Students</div>
                <div className="mt-0.5 font-mono text-lg font-medium text-stone-900">
                  {teamSummary.count}
                </div>
              </div>
              <div className="px-4">
                <div className="text-xs text-stone-400">Study time (week)</div>
                <div className="mt-0.5 font-mono text-lg font-medium text-stone-900">
                  {teamSummary.totalStudyMin}m
                </div>
              </div>
              <div className="pl-4">
                <div className="text-xs text-stone-400">Team accuracy</div>
                <div className="mt-0.5 font-mono text-lg font-medium text-stone-900">
                  {teamSummary.avgAccuracy > 0
                    ? `${teamSummary.avgAccuracy}%`
                    : '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Subject Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStudentSubjectFilter('ALL')}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                studentSubjectFilter === 'ALL'
                  ? 'bg-stone-900 text-[#FAF9F6]'
                  : 'border border-stone-200 bg-white text-stone-600 hover:border-stone-300'
              }`}
            >
              All subjects
            </button>
            {subjects.map((subj) => (
              <button
                key={subj.id}
                type="button"
                onClick={() => setStudentSubjectFilter(subj.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                  studentSubjectFilter === subj.id
                    ? 'bg-stone-900 text-[#FAF9F6]'
                    : 'border border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                }`}
              >
                {subj.shortName || subj.name}
              </button>
            ))}
          </div>

          {/* Student Roster List */}
          {filteredStudents.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center space-y-1.5">
              <h3 className="font-serif text-base font-medium text-stone-900">
                No participating students yet
              </h3>
              <p className="text-xs text-stone-500">
                Students who create an avatar profile and study will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-stone-200/80 overflow-hidden rounded-2xl border border-stone-200 bg-white">
              {filteredStudents.map((student) => {
                const isExpanded = expandedStudentId === student.id;
                const scopedSubj =
                  studentSubjectFilter === 'ALL'
                    ? null
                    : student.subjects.find(
                        (s) => s.subjectId === studentSubjectFilter
                      );
                const weeklyXp = scopedSubj
                  ? scopedSubj.weeklyXp
                  : student.weeklyXp;
                const studyMin = Math.round(
                  (scopedSubj
                    ? scopedSubj.weeklyStudySeconds
                    : student.weeklyStudySeconds) / 60
                );
                const played = scopedSubj
                  ? scopedSubj.weeklyQuestionsPlayed
                  : student.weeklyQuestionsPlayed;
                const correct = scopedSubj
                  ? scopedSubj.weeklyQuestionsCorrect
                  : student.weeklyQuestionsCorrect;
                const acc =
                  played > 0 ? Math.round((correct / played) * 100) : null;
                const enrolledList = student.subjects.filter(
                  (s) => s.isEnrolled || s.totalXp > 0
                );

                return (
                  <div key={student.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedStudentId(isExpanded ? null : student.id)
                        }
                        className="flex items-center gap-3 text-left focus:outline-none group"
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${student.avatarBg} text-base`}
                        >
                          {student.avatarEmoji}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-stone-900 group-hover:text-[#2F5D50] transition">
                              {student.nickname}
                            </span>
                            <span className="text-[11px] text-stone-400">
                              {formatRelativeDay(student.updatedAt)}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-stone-400">
                            {enrolledList.length > 0 ? (
                              enrolledList.map((sub) => (
                                <span
                                  key={sub.subjectId}
                                  className="rounded-md bg-[#FAF9F6] border border-stone-200/80 px-1.5 py-0.2 text-[10px] text-stone-600"
                                >
                                  {subjectMap.get(sub.subjectId)?.shortName ||
                                    sub.subjectId}
                                </span>
                              ))
                            ) : (
                              <span>No subjects enrolled</span>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="font-mono text-sm font-medium text-stone-900">
                            {weeklyXp} XP
                          </div>
                          <div className="font-mono text-[11px] text-stone-400">
                            {studyMin}m · {acc !== null ? `${acc}%` : '—'}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedStudentId(isExpanded ? null : student.id)
                          }
                          aria-label="Toggle student breakdown"
                          className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3.5 border-t border-stone-100 pt-3.5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                          <span>
                            Career XP:{' '}
                            <strong className="font-mono text-stone-800">
                              {student.totalXp}
                            </strong>{' '}
                            · Best streak:{' '}
                            <strong className="font-mono text-stone-800">
                              {student.bestStreak}
                            </strong>
                          </span>

                          {isAdmin && (
                            <div>
                              {confirmRemoveStudentId === student.id ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-rose-700">
                                    Remove profile?
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveStudent(student.id)
                                    }
                                    className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-rose-700"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmRemoveStudentId(null)
                                    }
                                    className="text-stone-500 hover:text-stone-800"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmRemoveStudentId(student.id)
                                  }
                                  className="text-stone-400 hover:text-rose-600 transition"
                                >
                                  Remove profile
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {enrolledList.length > 0 && (
                          <div className="divide-y divide-stone-100 rounded-xl border border-stone-200/80 bg-[#FAF9F6]">
                            {enrolledList.map((sub) => {
                              const sAcc =
                                sub.weeklyQuestionsPlayed > 0
                                  ? Math.round(
                                      (sub.weeklyQuestionsCorrect /
                                        sub.weeklyQuestionsPlayed) *
                                        100
                                    )
                                  : null;
                              return (
                                <div
                                  key={sub.subjectId}
                                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-stone-800">
                                      {subjectMap.get(sub.subjectId)?.name ||
                                        sub.subjectId}
                                    </span>
                                    <span className="text-stone-400">
                                      {sub.preferredClueStyle === 'bronze-only'
                                        ? 'Quick Clues'
                                        : 'Pyramidal'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3 font-mono text-stone-500">
                                    <span>{sub.weeklyXp} wk XP</span>
                                    <span>·</span>
                                    <span>{sub.totalXp} total</span>
                                    <span>·</span>
                                    <span>
                                      {sAcc !== null ? `${sAcc}%` : '—'}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: COLLABORATIVE QUESTION BANK                                */}
      {/* ================================================================= */}
      {subTab === 'questions' && (
        <div className="space-y-6">
          {/* Quiet Mode Switcher */}
          <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1">
            {(
              [
                { id: 'single', label: 'Add single' },
                { id: 'bulk', label: 'Import & export' },
                { id: 'ai', label: 'AI draft' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setQuestionToolMode(mode.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                  questionToolMode === mode.id
                    ? 'bg-stone-900 text-[#FAF9F6]'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {/* MODE A: Single Question Form */}
          {questionToolMode === 'single' && (
            <form
              onSubmit={handleQuickAddSubmit}
              className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5"
            >
              <div className="space-y-1">
                <h2 className="font-serif text-xl font-medium text-stone-900">
                  Add a question
                </h2>
                <p className="text-xs text-stone-500">
                  Questions added here sync to all students in the program.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-stone-600">
                    Subject
                  </label>
                  <select
                    value={targetSubjectId}
                    onChange={(e) => {
                      setTargetSubjectId(e.target.value);
                      const subj = subjects.find(
                        (s) => s.id === e.target.value
                      );
                      if (subj && subj.categories[0]) {
                        setQCategory(subj.categories[0]);
                      }
                    }}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-stone-600">
                    Unit / Topic
                  </label>
                  <input
                    type="text"
                    list="category-suggestions"
                    value={qCategory}
                    onChange={(e) => setQCategory(e.target.value)}
                    placeholder="e.g., Ancient History, Visual Arts, Mathematics"
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                  />
                  <datalist id="category-suggestions">
                    {selectedSubjectObj.categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-stone-700">
                    Official answer *
                  </label>
                  <input
                    type="text"
                    required
                    value={qAnswer}
                    onChange={(e) => setQAnswer(e.target.value)}
                    placeholder="e.g., Impressionism, Ancient Egypt, Taj Mahal"
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-stone-600">
                    Also accept (comma-separated, optional)
                  </label>
                  <input
                    type="text"
                    value={qAliases}
                    onChange={(e) => setQAliases(e.target.value)}
                    placeholder="e.g., Egypt, Egyptians"
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-3.5 rounded-xl border border-stone-200 bg-[#FAF9F6] p-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-stone-700">
                    Giveaway clue · Bronze (required, used in Quick Clues) *
                  </label>
                  <input
                    type="text"
                    required
                    value={qBronze}
                    onChange={(e) => setQBronze(e.target.value)}
                    placeholder="e.g., Name this ancient civilization along the Nile famous for the Pyramids of Giza."
                    className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#2F5D50] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-stone-600">
                    Supporting clue · Silver (optional, +20 pts)
                  </label>
                  <input
                    type="text"
                    value={qSilver}
                    onChange={(e) => setQSilver(e.target.value)}
                    placeholder="Optional middle clue..."
                    className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm text-stone-900 focus:border-[#2F5D50] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-stone-600">
                    Early lead-in clue · Gold (optional, read first, +30 pts)
                  </label>
                  <input
                    type="text"
                    value={qGold}
                    onChange={(e) => setQGold(e.target.value)}
                    placeholder="Optional early clue..."
                    className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm text-stone-900 focus:border-[#2F5D50] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-stone-600">
                  Short note or context (optional)
                </label>
                <input
                  type="text"
                  value={qSummary}
                  onChange={(e) => setQSummary(e.target.value)}
                  placeholder="Shown in Learn More & Review Topics..."
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-stone-600">
                    Study article link (optional)
                  </label>
                  <input
                    type="url"
                    value={qArticleUrl}
                    onChange={(e) => setQArticleUrl(e.target.value)}
                    placeholder="https://kids.britannica.com/..."
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-stone-600">
                    Study video link (optional)
                  </label>
                  <input
                    type="url"
                    value={qVideoUrl}
                    onChange={(e) => setQVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {quickAddFeedback && (
                <div className="rounded-xl border border-[#2F5D50]/25 bg-[#EEF4F1] p-3 text-xs text-[#2F5D50]">
                  {quickAddFeedback}
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-stone-900 py-2.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-stone-800"
              >
                Save question
              </button>
            </form>
          )}

          {/* MODE B: Bulk Import & Export */}
          {questionToolMode === 'bulk' && (
            <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-serif text-xl font-medium text-stone-900">
                    Import or export a question bank
                  </h2>
                  <p className="text-xs leading-relaxed text-stone-500">
                    Upload questions for any subject using PowerBot JSON or a CSV spreadsheet.
                  </p>
                </div>

                <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-medium text-[#FAF9F6] transition hover:bg-stone-800 shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload file</span>
                  <input
                    type="file"
                    accept=".json,.csv,.txt"
                    onChange={handleBulkUploadFile}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-y border-stone-100 py-3">
                <select
                  aria-label="Target Subject"
                  value={targetSubjectId}
                  onChange={(e) => setTargetSubjectId(e.target.value)}
                  className="rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-stone-800"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      Target: {s.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      SAMPLE_QUESTION_BANK_JSON,
                      'powerbot-question-bank-template.json',
                      'application/json'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-stone-700 hover:border-stone-300"
                >
                  <Download className="h-3.5 w-3.5 text-stone-400" />
                  <span>JSON template</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      SAMPLE_QUESTION_BANK_CSV,
                      'powerbot-question-bank-template.csv',
                      'text/csv'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-stone-700 hover:border-stone-300"
                >
                  <Download className="h-3.5 w-3.5 text-stone-400" />
                  <span>CSV template</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const subjQuestions = allQuestions.filter(
                      (q) => q.subjectId === selectedSubjectObj.id
                    );
                    const exported = exportQuestionBankJson(
                      selectedSubjectObj,
                      subjQuestions
                    );
                    downloadTextFile(
                      exported,
                      `${selectedSubjectObj.id}-question-bank.json`,
                      'application/json'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-[#2F5D50] hover:border-[#2F5D50]/40"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export {selectedSubjectObj.shortName}</span>
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-stone-500">
                  <span>Paste JSON or CSV</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setBankRawText(SAMPLE_QUESTION_BANK_JSON)}
                      className="hover:text-stone-900 hover:underline"
                    >
                      JSON sample
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => setBankRawText(SAMPLE_QUESTION_BANK_CSV)}
                      className="hover:text-stone-900 hover:underline"
                    >
                      CSV sample
                    </button>
                  </div>
                </div>

                <textarea
                  rows={7}
                  value={bankRawText}
                  onChange={(e) => setBankRawText(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5 font-mono text-xs leading-relaxed text-stone-700 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                />
              </div>

              {bankStatus && (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    bankStatus.type === 'success'
                      ? 'border-[#2F5D50]/25 bg-[#EEF4F1] text-[#2F5D50]'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  {bankStatus.message}
                </div>
              )}

              <button
                type="button"
                onClick={handleImportFromTextarea}
                className="w-full rounded-xl bg-stone-900 py-2.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-stone-800"
              >
                Import questions
              </button>
            </div>
          )}

          {/* MODE C: AI Draft */}
          {questionToolMode === 'ai' && (
            <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <div>
                <h2 className="font-serif text-xl font-medium text-stone-900">
                  AI topic generator
                </h2>
                <p className="mt-0.5 text-xs text-stone-500">
                  Draft 5 three-tier questions on any unit across history, geography, fine arts, literature, science &amp; math, or RMPSS.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  aria-label="Subject"
                  value={targetSubjectId}
                  onChange={(e) => {
                    setTargetSubjectId(e.target.value);
                    const subj = subjects.find((s) => s.id === e.target.value);
                    if (subj?.categories[0]) setQCategory(subj.categories[0]);
                  }}
                  className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-stone-900"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Unit or topic (e.g., Impressionism, Ancient Greece)..."
                  className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                />
              </div>

              {aiStatus && (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    aiStatus.type === 'success'
                      ? 'border-[#2F5D50]/25 bg-[#EEF4F1] text-[#2F5D50]'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  {aiStatus.message}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleGenerateWithGemini}
                  disabled={isGeneratingAi}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-stone-900 py-2.5 text-xs font-medium text-[#FAF9F6] transition hover:bg-stone-800 disabled:opacity-50"
                >
                  {isGeneratingAi ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Generating...</span>
                    </>
                  ) : (
                    <span>Generate 5 questions</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF9F6] px-4 py-2.5 text-xs text-stone-600 transition hover:border-stone-300 hover:text-stone-900"
                >
                  <Copy className="h-3.5 w-3.5 text-stone-400" />
                  <span>
                    {copiedPrompt ? 'Copied prompt' : 'Copy prompt'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* School Custom Questions List */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-medium text-stone-900">
                School custom questions ({visibleCustomQuestions.length})
              </h3>
              <select
                aria-label="Filter custom questions by subject"
                value={questionListSubjectFilter}
                onChange={(e) => setQuestionListSubjectFilter(e.target.value)}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-stone-700"
              >
                <option value="ALL">All subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {visibleCustomQuestions.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-xs text-stone-400">
                No custom questions uploaded for this filter yet.
              </div>
            ) : (
              <div className="divide-y divide-stone-200/80 overflow-hidden rounded-2xl border border-stone-200 bg-white">
                {visibleCustomQuestions.map((q) => {
                  const canDelete =
                    isAdmin ||
                    !q.createdByEmail ||
                    q.createdByEmail.toLowerCase() === coachEmail.toLowerCase();
                  return (
                    <div
                      key={q.id}
                      className="flex items-start justify-between gap-3 px-4 py-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-medium text-stone-600">
                            {subjectMap.get(q.subjectId)?.shortName ||
                              q.subjectId}
                          </span>
                          <span className="text-stone-300">·</span>
                          <span className="text-[11px] uppercase tracking-[0.06em] text-stone-400">
                            {q.category}
                          </span>
                          <span className="text-stone-300">·</span>
                          <span className="font-serif text-sm font-medium text-stone-900">
                            {q.answer}
                          </span>
                        </div>
                        <p className="line-clamp-1 text-xs text-stone-500">
                          {q.clues?.bronze || q.question}
                        </p>
                        {q.createdByEmail && (
                          <div className="text-[11px] text-stone-400">
                            Added by {q.createdByEmail}
                          </div>
                        )}
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomQuestion(q.id)}
                          aria-label="Delete question"
                          className="rounded p-1 text-stone-400 transition hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: GLOBAL PROGRAM SETTINGS & COACH TEAM                       */}
      {/* ================================================================= */}
      {subTab === 'team-settings' && (
        <div className="space-y-6">
          {/* 1. Global Program Settings (Admin-editable, Read-only for Coaches) */}
          <form
            onSubmit={handleSaveGlobalSettings}
            className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-medium text-stone-900">
                  Global Program Settings
                </h2>
                <p className="mt-0.5 text-xs text-stone-500">
                  Applies globally to all students in your school program.
                </p>
              </div>
              {!isAdmin && (
                <span className="rounded-full border border-stone-200 bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] text-stone-500">
                  Managed by Admin
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-stone-600">
                  School / Team name
                </label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={draftProgram.programName}
                  onChange={(e) =>
                    setDraftProgram({
                      ...draftProgram,
                      programName: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-sm text-stone-900 disabled:opacity-60 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-stone-600">
                  Default clue style
                </label>
                <select
                  disabled={!isAdmin}
                  value={draftProgram.defaultClueStyle}
                  onChange={(e) =>
                    setDraftProgram({
                      ...draftProgram,
                      defaultClueStyle: e.target.value as
                        | 'pyramidal'
                        | 'bronze-only',
                    })
                  }
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-sm text-stone-900 disabled:opacity-60 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                >
                  <option value="pyramidal">Pyramidal (Gold to Bronze)</option>
                  <option value="bronze-only">Quick Clues (Giveaway only)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="flex justify-between text-xs text-stone-600 mb-1.5">
                  <span>Default reading speed</span>
                  <span className="font-mono text-stone-500">
                    {draftProgram.defaultReadingSpeedWpm} WPM
                  </span>
                </div>
                <input
                  type="range"
                  disabled={!isAdmin}
                  min={100}
                  max={260}
                  step={5}
                  value={draftProgram.defaultReadingSpeedWpm}
                  onChange={(e) =>
                    setDraftProgram({
                      ...draftProgram,
                      defaultReadingSpeedWpm: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#2F5D50] disabled:opacity-50"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-stone-600 mb-1.5">
                  <span>Answer timer after buzz</span>
                  <span className="font-mono text-stone-500">
                    {draftProgram.defaultAnswerTimerSeconds}s
                  </span>
                </div>
                <input
                  type="range"
                  disabled={!isAdmin}
                  min={5}
                  max={12}
                  step={1}
                  value={draftProgram.defaultAnswerTimerSeconds}
                  onChange={(e) =>
                    setDraftProgram({
                      ...draftProgram,
                      defaultAnswerTimerSeconds: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#2F5D50] disabled:opacity-50"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-stone-100 pt-4">
              <label className="flex items-center justify-between gap-3 text-xs text-stone-700 cursor-pointer">
                <span>Show Pace Bots on Weekly Standings by default</span>
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={draftProgram.showPaceBots}
                  onChange={(e) =>
                    setDraftProgram({
                      ...draftProgram,
                      showPaceBots: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded accent-[#2F5D50]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-xs text-stone-700 cursor-pointer">
                <span>Require a School Join Code for new student profiles</span>
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={draftProgram.requireJoinCode}
                  onChange={(e) =>
                    setDraftProgram({
                      ...draftProgram,
                      requireJoinCode: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded accent-[#2F5D50]"
                />
              </label>

              {isAdmin && draftProgram.requireJoinCode && (
                <div className="space-y-1 pt-1">
                  <label className="block text-xs font-medium text-stone-600">
                    School Join Code (case-insensitive word or number)
                  </label>
                  <input
                    type="text"
                    value={adminJoinCode}
                    onChange={(e) => setAdminJoinCode(e.target.value)}
                    placeholder="e.g., OAKWOOD2026"
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 font-mono text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                  />
                </div>
              )}
            </div>

            {globalSaveMessage && (
              <div
                className={`rounded-xl border p-3 text-xs ${
                  globalSaveMessage.type === 'success'
                    ? 'border-[#2F5D50]/25 bg-[#EEF4F1] text-[#2F5D50]'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {globalSaveMessage.text}
              </div>
            )}

            {isAdmin && (
              <button
                type="submit"
                disabled={isSavingGlobal}
                className="w-full rounded-xl bg-stone-900 py-2.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-stone-800 disabled:opacity-50"
              >
                {isSavingGlobal ? 'Saving...' : 'Save global settings'}
              </button>
            )}
          </form>

          {/* 2. Coach Roster & Invites */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="font-serif text-xl font-medium text-stone-900">
                Coach Roster
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">
                Only invited emails listed below can access the Coach Studio.
              </p>
            </div>

            <div className="divide-y divide-stone-200/80 overflow-hidden rounded-xl border border-stone-200 bg-[#FAF9F6]">
              {coachRoster.map((member) => (
                <div
                  key={member.email}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-stone-900">
                        {member.displayName || member.email}
                      </span>
                      <span className="rounded-full border border-stone-200 bg-white px-2 py-0.2 text-[10px] font-medium text-[#2F5D50]">
                        {member.role === 'admin' ? 'Admin' : 'Coach'}
                      </span>
                    </div>
                    <div className="text-stone-400">{member.email}</div>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      {member.role !== 'admin' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyInviteInstructions(member.email)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] text-stone-600 hover:border-stone-300 hover:text-stone-900"
                          >
                            <Copy className="h-3 w-3" />
                            <span>
                              {copiedInviteEmail === member.email
                                ? 'Copied'
                                : 'Copy invite'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveCoach(member.email)}
                            aria-label="Remove coach"
                            className="rounded p-1 text-stone-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {isAdmin && (
              <form
                onSubmit={handleInviteCoach}
                className="space-y-3 border-t border-stone-100 pt-4"
              >
                <div className="text-xs font-medium text-stone-700">
                  Invite a parent coach
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="parent@example.com"
                    className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="Coach name (optional)"
                    className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                  />
                </div>

                {inviteFeedback && (
                  <div
                    className={`rounded-xl border p-2.5 text-xs ${
                      inviteFeedback.type === 'success'
                        ? 'border-[#2F5D50]/25 bg-[#EEF4F1] text-[#2F5D50]'
                        : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}
                  >
                    {inviteFeedback.text}
                  </div>
                )}

                <button
                  type="submit"
                  className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-800 transition hover:border-stone-300 hover:bg-stone-50"
                >
                  Add to coach roster
                </button>
              </form>
            )}
          </div>

          {/* 3. Custom Subjects & Local Device Preferences */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3">
              <h3 className="font-serif text-base font-medium text-stone-900">
                Add a custom subject
              </h3>
              <form onSubmit={handleCreateSubject} className="space-y-2.5">
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="Subject name (e.g., World Mythology)"
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  value={newSubjectCategories}
                  onChange={(e) => setNewSubjectCategories(e.target.value)}
                  placeholder="Units / topics (comma-separated)"
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl border border-stone-200 bg-white py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
                >
                  Add subject
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
              <h3 className="font-serif text-base font-medium text-stone-900">
                This device
              </h3>
              <label className="flex items-center justify-between gap-3 text-xs text-stone-600 cursor-pointer">
                <span>Subtle sound cues</span>
                <input
                  type="checkbox"
                  checked={settings.enableSoundEffects}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      enableSoundEffects: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded accent-[#2F5D50]"
                />
              </label>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-stone-600">
                  Gemini API key (local browser only)
                </label>
                <input
                  type="password"
                  value={settings.geminiApiKey}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      geminiApiKey: e.target.value,
                    })
                  }
                  placeholder="AIzaSy..."
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 font-mono text-xs text-stone-800 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
