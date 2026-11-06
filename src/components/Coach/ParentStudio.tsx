import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  FolderPlus,
  Loader2,
  PlusCircle,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  ParentSettings,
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

interface ParentStudioProps {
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

type StudioSubTab = 'quick-add' | 'bulk-bank' | 'ai-settings';

export const ParentStudio: React.FC<ParentStudioProps> = ({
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
  const [subTab, setSubTab] = useState<StudioSubTab>('quick-add');

  // =========================================================
  // TAB 1: Intuitive Visual Question Creator (No tags needed!)
  // =========================================================
  const [targetSubjectId, setTargetSubjectId] = useState<string>(
    activeSubject.id
  );
  const selectedSubjectObj =
    subjects.find((s) => s.id === targetSubjectId) || activeSubject;

  const [qCategory, setQCategory] = useState<string>(
    selectedSubjectObj.categories[0] || 'General'
  );
  const [qAnswer, setQAnswer] = useState<string>('');
  const [qAliases, setQAliases] = useState<string>('');
  const [qBronze, setQBronze] = useState<string>('');
  const [qSilver, setQSilver] = useState<string>('');
  const [qGold, setQGold] = useState<string>('');
  const [qSummary, setQSummary] = useState<string>('');
  const [quickAddFeedback, setQuickAddFeedback] = useState<string | null>(null);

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
      explainer: qSummary.trim()
        ? {
            summary: qSummary.trim(),
            diagramType: 'general',
            videoTitle: `Learn more about ${qAnswer.trim()}`,
            videoChannel: 'Educational Video',
            videoSearchQuery: `${qAnswer.trim()} for kids`,
          }
        : undefined,
      isCustom: true,
    };

    onImportQuestions([newQ]);
    setQAnswer('');
    setQAliases('');
    setQBronze('');
    setQSilver('');
    setQGold('');
    setQSummary('');
    setQuickAddFeedback(`Added "${newQ.answer}" to ${selectedSubjectObj.name}!`);
    setTimeout(() => setQuickAddFeedback(null), 3500);
  };

  // =========================================================
  // TAB 2: Standardized Question Bank Bulk Upload & Export
  // =========================================================
  const [bankRawText, setBankRawText] = useState<string>(
    SAMPLE_QUESTION_BANK_JSON
  );
  const [bankStatus, setBankStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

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
          onImportQuestions(res.questions, res.subjectPack);
          setBankStatus({
            type: 'success',
            message: `Uploaded "${file.name}" — imported ${res.questions.length} questions${
              res.subjectPack ? ` into "${res.subjectPack.name}"` : ''
            }!`,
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
      onImportQuestions(res.questions, res.subjectPack);
      setBankStatus({
        type: 'success',
        message: `Imported ${res.questions.length} question(s)${
          res.subjectPack ? ` into subject "${res.subjectPack.name}"` : ''
        }!`,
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

  // =========================================================
  // TAB 3: AI Generator, New Subject & Settings
  // =========================================================
  const [aiTopic, setAiTopic] = useState<string>('');
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [aiStatus, setAiStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const [newSubjectName, setNewSubjectName] = useState<string>('');
  const [newSubjectIcon, setNewSubjectIcon] = useState<string>('🏛️');
  const [newSubjectCategories, setNewSubjectCategories] = useState<string>(
    'Ancient History, World Geography, U.S. History'
  );

  const handleGenerateWithGemini = async () => {
    if (!aiTopic.trim()) return;
    if (!settings.geminiApiKey.trim()) {
      setAiStatus({
        type: 'error',
        message:
          'Add your Gemini API key below to generate in 1 click, or click "Copy Prompt" to paste into any AI chat!',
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
      onImportQuestions(generated);
      setAiStatus({
        type: 'success',
        message: `Generated & added ${generated.length} questions on "${aiTopic}"!`,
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
      aiTopic || 'Ancient Rome',
      qCategory,
      selectedSubjectObj.name
    );
    navigator.clipboard.writeText(prompt).catch(() => {});
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 3000);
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
      icon: newSubjectIcon || '📚',
      accentColor: 'amber',
      categories: cats.length > 0 ? cats : ['General'],
    });
    setTargetSubjectId(id);
    setNewSubjectName('');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            onClick={() => setSubTab('quick-add')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
              subTab === 'quick-add'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <PlusCircle className="h-4 w-4" />
            <span>1. Add a Question</span>
          </button>

          <button
            onClick={() => setSubTab('bulk-bank')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
              subTab === 'bulk-bank'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Upload className="h-4 w-4" />
            <span>2. Upload / Export Question Bank</span>
          </button>

          <button
            onClick={() => setSubTab('ai-settings')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
              subTab === 'ai-settings'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Wand2 className="h-4 w-4" />
            <span>3. AI Generator & Settings</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: Intuitive Visual Question Creator                          */}
      {/* ================================================================= */}
      {subTab === 'quick-add' && (
        <form
          onSubmit={handleQuickAddSubmit}
          className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-5"
        >
          <div>
            <h2 className="font-display text-xl font-extrabold text-white">
              Add a New Question
            </h2>
            <p className="text-xs text-slate-400">
              Only the Answer and the Easy Giveaway Clue are required! Add Silver or Gold clues if you want pyramidal progression.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Subject Deck
              </label>
              <select
                value={targetSubjectId}
                onChange={(e) => {
                  setTargetSubjectId(e.target.value);
                  const subj = subjects.find((s) => s.id === e.target.value);
                  if (subj && subj.categories[0]) {
                    setQCategory(subj.categories[0]);
                  }
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white focus:border-amber-400 focus:outline-none"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.icon} {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Category
              </label>
              <input
                type="text"
                list="category-suggestions"
                value={qCategory}
                onChange={(e) => setQCategory(e.target.value)}
                placeholder="e.g., Ancient History, World Geography, Life Science"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white focus:border-amber-400 focus:outline-none"
              />
              <datalist id="category-suggestions">
                {selectedSubjectObj.categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-amber-300 mb-1">
                Official Answer (Required) *
              </label>
              <input
                type="text"
                required
                value={qAnswer}
                onChange={(e) => setQAnswer(e.target.value)}
                placeholder="e.g., Ancient Egypt"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-bold text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Also Accept (Optional nicknames, comma-separated)
              </label>
              <input
                type="text"
                value={qAliases}
                onChange={(e) => setQAliases(e.target.value)}
                placeholder="e.g., Egypt, Egyptians"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {/* 3 Simple Clue Boxes */}
          <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950 p-4">
            <div>
              <label className="block text-xs font-bold text-emerald-300 mb-1">
                🌱 Easy Giveaway Clue (Bronze — Required, used in Quick Clue Mode) *
              </label>
              <input
                type="text"
                required
                value={qBronze}
                onChange={(e) => setQBronze(e.target.value)}
                placeholder="e.g., Name this ancient African civilization famous for Pharaohs and the Pyramids of Giza."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-cyan-300 mb-1">
                🥈 Medium Clue (Silver — Optional supporting clue, 20 pts)
              </label>
              <input
                type="text"
                value={qSilver}
                onChange={(e) => setQSilver(e.target.value)}
                placeholder="e.g., Farmers here depended on the yearly flooding of the Nile River, and its builders constructed the Great Sphinx."
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-300 mb-1">
                🥇 Early Lead-in Clue (Gold — Optional hardest clue read first, 30 pts)
              </label>
              <input
                type="text"
                value={qGold}
                onChange={(e) => setQGold(e.target.value)}
                placeholder="e.g., In 1799, soldiers uncovered the Rosetta Stone, allowing scholars to decode the hieroglyphics of this civilization."
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Short Explanation / Fun Fact (Optional — shown after answering)
            </label>
            <input
              type="text"
              value={qSummary}
              onChange={(e) => setQSummary(e.target.value)}
              placeholder="e.g., The Great Pyramid of Giza was the tallest structure on Earth for over 3,800 years!"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          {quickAddFeedback && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs font-bold text-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              <span>{quickAddFeedback}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-amber-400 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-amber-300"
          >
            + Save Question to Deck
          </button>
        </form>
      )}

      {/* ================================================================= */}
      {/* TAB 2: Bulk Question Bank Upload & Export                         */}
      {/* ================================================================= */}
      {subTab === 'bulk-bank' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-white">
                  Upload or Export a Question Bank
                </h2>
                <p className="text-xs text-slate-400">
                  Upload a large database of questions on any subject using our standard <strong>JSON Question Bank</strong> format or a <strong>CSV Spreadsheet</strong> (Excel / Google Sheets).
                </p>
              </div>

              <label className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 font-display text-xs font-extrabold text-slate-950 hover:bg-amber-300 shrink-0">
                <Upload className="h-4 w-4" />
                <span>Upload .JSON or .CSV File</span>
                <input
                  type="file"
                  accept=".json,.csv,.txt"
                  onChange={handleBulkUploadFile}
                  className="hidden"
                />
              </label>
            </div>

            {/* Downloadable Templates & Export Bar */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3">
              <span className="text-xs font-bold text-slate-400 mr-1">
                Templates & Exports:
              </span>

              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    SAMPLE_QUESTION_BANK_JSON,
                    'powerbot-question-bank-template.json',
                    'application/json'
                  )
                }
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5 text-amber-400" />
                <span>Download JSON Template</span>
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
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
                <span>Download CSV (Excel/Sheets) Template</span>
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
                className="flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export "{selectedSubjectObj.shortName}" Bank (.json)</span>
              </button>
            </div>

            {/* Paste JSON or CSV directly */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span>Or Paste Question Bank JSON / CSV Below:</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setBankRawText(SAMPLE_QUESTION_BANK_JSON)}
                    className="text-amber-300 hover:underline"
                  >
                    Load JSON Sample
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setBankRawText(SAMPLE_QUESTION_BANK_CSV)}
                    className="text-emerald-300 hover:underline"
                  >
                    Load CSV Sample
                  </button>
                </div>
              </div>

              <textarea
                rows={9}
                value={bankRawText}
                onChange={(e) => setBankRawText(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-emerald-300 focus:border-amber-400 focus:outline-none"
              />
            </div>

            {bankStatus && (
              <div
                className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-bold ${
                  bankStatus.type === 'success'
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{bankStatus.message}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleImportFromTextarea}
              className="w-full rounded-xl bg-amber-400 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-amber-300"
            >
              Import Question Bank
            </button>
          </div>

          {/* Custom Questions List */}
          {customQuestions.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h3 className="font-display text-base font-extrabold text-white">
                Uploaded / Custom Questions ({customQuestions.length})
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {customQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                          {q.category}
                        </span>
                        <span className="font-display text-sm font-bold text-amber-300">
                          {q.answer}
                        </span>
                      </div>
                      <p className="line-clamp-1 text-xs text-slate-400">
                        {q.clues?.bronze || q.question}
                      </p>
                    </div>
                    <button
                      onClick={() => onDeleteCustomQuestion(q.id)}
                      className="rounded p-1 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: AI Generator, Subject Creator & Game Settings              */}
      {/* ================================================================= */}
      {subTab === 'ai-settings' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* AI Packet Generator */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-400" />
              <h3 className="font-display text-lg font-extrabold text-white">
                AI Topic Generator
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              Enter any topic (e.g., <em>"Ancient Greece"</em>, <em>"U.S. National Parks"</em>, <em>"Plate Tectonics"</em>) to generate 5 questions with Gold, Silver, and Bronze clues.
            </p>

            <div className="space-y-3">
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Topic (e.g., Ancient Rome, Solar System, World Capitals)..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white focus:border-amber-400 focus:outline-none"
              />

              {aiStatus && (
                <div
                  className={`rounded-xl border p-3 text-xs font-bold ${
                    aiStatus.type === 'success'
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {aiStatus.message}
                </div>
              )}

              <button
                type="button"
                onClick={handleGenerateWithGemini}
                disabled={isGeneratingAi}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
              >
                {isGeneratingAi ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <span>Generate 5 Questions with Gemini</span>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyPrompt}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                <Copy className="h-3.5 w-3.5 text-cyan-400" />
                <span>
                  {copiedPrompt
                    ? '✅ Copied! Paste into any AI chat'
                    : 'Copy Prompt for ChatGPT / Gemini Web'}
                </span>
              </button>
            </div>

            {/* New Subject Deck Form */}
            <div className="border-t border-slate-800 pt-4 space-y-3">
              <div className="flex items-center gap-2">
                <FolderPlus className="h-4 w-4 text-cyan-400" />
                <h4 className="font-display text-sm font-bold text-white">
                  Create New Subject Deck
                </h4>
              </div>

              <form onSubmit={handleCreateSubject} className="space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSubjectIcon}
                    onChange={(e) => setNewSubjectIcon(e.target.value)}
                    className="w-12 rounded-xl border border-slate-700 bg-slate-950 p-2 text-center text-base"
                  />
                  <input
                    type="text"
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    placeholder="Subject Name (e.g., World History)"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white"
                  />
                </div>
                <input
                  type="text"
                  value={newSubjectCategories}
                  onChange={(e) => setNewSubjectCategories(e.target.value)}
                  placeholder="Categories (comma-separated)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-slate-800 py-2 text-xs font-bold text-white hover:bg-slate-700"
                >
                  + Add Subject
                </button>
              </form>
            </div>
          </div>

          {/* Pacing & API Settings */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="h-5 w-5 text-emerald-400" />
              <h3 className="font-display text-lg font-extrabold text-white">
                Pacing & Settings
              </h3>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-300 mb-1">
                  <span>Reading Speed</span>
                  <span className="font-mono text-amber-300">
                    {settings.readingSpeedWpm} WPM
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={260}
                  step={5}
                  value={settings.readingSpeedWpm}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      readingSpeedWpm: Number(e.target.value),
                    })
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-slate-300 mb-1">
                  <span>Answer Timer After Buzz</span>
                  <span className="font-mono text-cyan-300">
                    {settings.answerTimerSeconds}s
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={12}
                  step={1}
                  value={settings.answerTimerSeconds}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      answerTimerSeconds: Number(e.target.value),
                    })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Optional Gemini API Key (Local Browser Only)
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
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white"
                />
              </div>

              <div className="border-t border-slate-800 pt-3 space-y-2.5">
                <div className="text-xs font-bold text-emerald-300">
                  ☁️ Live Cloud Leaderboard (Supabase — Optional)
                </div>
                <input
                  type="text"
                  value={settings.supabaseUrl || ''}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      supabaseUrl: e.target.value,
                    })
                  }
                  placeholder="Supabase Project URL (https://xyz.supabase.co)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white"
                />
                <input
                  type="password"
                  value={settings.supabaseAnonKey || ''}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      supabaseAnonKey: e.target.value,
                    })
                  }
                  placeholder="Supabase Anon Public Key (eyJ...)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
