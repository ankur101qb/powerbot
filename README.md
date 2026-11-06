# ⚡ PowerBot — Quiz Bowl & Academic Bee Trainer

**PowerBot** is a local-first, kid-friendly "QB Reader meets Zembla" web application designed for elementary and middle school students preparing for academic bees across **any subject** (Science, History, Geography, Literature, Mythology, etc.).

It supports both:
1. **🌱 Quick Clues Mode (Zembla Style — Bronze Only)**: Streams only the final accessible giveaway clue so beginners can build confidence without getting discouraged.
2. **⛰️ Full Pyramidal Mode (Quiz Bowl Style — Gold $\rightarrow$ Silver $\rightarrow$ Bronze)**: Streams the full pyramidal tossup from challenging early lead-in clues (30 pts) to supporting clues (20 pts) to the final giveaway (10 pts).

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start local development server (http://localhost:5173)
npm run dev

# Build production bundle into dist/
npm run build
```

---

## 🌐 Publishing on the Web & Supabase Cloud Leaderboard Setup

PowerBot is ready to publish to **Vercel** ([`vercel.json`](./vercel.json)) or **Netlify** ([`netlify.toml`](./netlify.toml)) out of the box.

### 1. Live Supabase Project & Protected Routes (`supabase/schema.sql`)
- **Live Project ID**: `hjahhvxrursaichuybau` (`https://hjahhvxrursaichuybau.supabase.co`)
- **Environment File**: Pre-configured in [`.env`](./.env) with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable key).
- **Database Schema & Row-Level Security ([`supabase/schema.sql`](./supabase/schema.sql))**:
  1. `private.handle_auto_confirm_user()`: Security-definer trigger on `auth.users` that auto-confirms both Kid Avatar accounts and Parent/Coach accounts immediately upon sign-up.
  2. `public.kid_profiles`: Stores kid leaderboard profiles linked to `auth.users(id)` (`user_id`), with RLS enforcing `(select auth.uid()) = user_id` on `INSERT`, `UPDATE`, and `DELETE`, while allowing public `SELECT` for the Weekly XP Leaderboard.
  3. `public.custom_questions`: Stores custom coach questions linked to `auth.users(id)` (`created_by`), with RLS enforcing `(select auth.uid()) = created_by` for Coach writes and public `SELECT` for students.

### 2. Dual Isolated Supabase Auth Sessions (`src/utils/supabaseClient.ts`)
Because parents and kids often share the same laptop or iPad, [`supabaseClient.ts`](./src/utils/supabaseClient.ts) maintains two isolated Supabase Auth session storage keys:
- **Kid Avatar Session (`powerbot_kid_auth_token` via [`AvatarAuthModal.tsx`](./src/components/Auth/AvatarAuthModal.tsx))**: Kids sign up or sign in using only their **Nickname** + **4-Emoji Secret Passcode** (`🍕`, `🚀`, `🌈`, `⚡`, `🦖`, `💎`, `🎸`, `🍦`). Under the hood, this derives a deterministic synthetic email & password (`pb.kid.<nickname>@powerbot.app`) and authenticates with Supabase Auth so each kid can only update their own `kid_profiles` row via RLS.
- **Protected Parent / Coach Route (`powerbot_coach_auth_token` via [`CoachAuthGuard.tsx`](./src/components/Auth/CoachAuthGuard.tsx))**: The **Parent / Coach** tab (`activeTab === 'coach'`) is protected by [`CoachAuthGuard`](./src/components/Auth/CoachAuthGuard.tsx), requiring a Parent/Coach Email & Password sign-in (or one-click account creation) before unlocking question bank management, AI generation, and settings. Includes a **"Lock Coach Corner"** sign-out button in the top bar.

### 3. Math Academy / Zembla Hybrid XP Formula (`src/utils/xpEngine.ts`)
Defined in [`calculateQuestionXp()`](./src/utils/xpEngine.ts#L59-L133):
- **Anti-Gaming Guard**: Rapidly passing/guessing in under 3 seconds awards `0 XP`. Active study time is capped at `45s` per question so idle tabs cannot inflate XP.
- **Focused Study Effort XP**: `+1` to `+4 XP` per question (`1 XP` per 12 seconds of active reading/reviewing, awarded even on tough misses if the student genuinely read the question).
- **Clue Tier Mastery XP** (when correct):
  - **Gold Tier**: `+12 XP`
  - **Silver Tier**: `+8 XP`
  - **Bronze / Quick Clue**: `+5 XP`
- **Streak & Spaced Review Bonuses**: `+2 XP` (3+ streak), `+4 XP` (5+ streak), and `+3 XP` when mastering a card from the Review Queue.
- **Weekly Reset**: Weekly XP automatically resets every Monday at `00:00` using ISO week keys (`getCurrentWeekKey()`).

---

## 📦 Official Question Bank Interface (`PowerBotQuestionBank` v1.0)

Coaches and parents can upload an entire database of questions (for any subject) in the **Question Bank $\rightarrow$ Upload / Export Question Bank** tab using either **JSON** or **CSV (Excel / Google Sheets)**.

### Option 1: Standardized JSON Question Bank (`.json`)
Defined by `PowerBotQuestionBank` in [`src/types/game.ts`](./src/types/game.ts#L50-L79). Uploading a file in this format automatically registers/updates the `subject` pack and imports all questions:

```json
{
  "schemaVersion": "1.0",
  "bankId": "world-history-elementary",
  "title": "World History & Geography Starter Bank",
  "subject": {
    "id": "history-geo-bee",
    "name": "History & Geography",
    "icon": "🌍",
    "categories": ["Ancient History", "World Geography", "U.S. Civics"]
  },
  "questions": [
    {
      "category": "Ancient History",
      "answer": "Great Wall of China",
      "acceptable": ["Great Wall", "The Great Wall"],
      "clues": {
        "gold": "Emperor Qin Shi Huang connected earlier earthen ramparts to begin this massive fortification against northern invasions.",
        "silver": "Later rebuilt with brick and stone watchtowers during the Ming Dynasty, it winds for over 13,000 miles across mountains.",
        "bronze": "Name this ancient Chinese landmark and longest human-made structure in the world."
      },
      "explainer": {
        "summary": "Built over centuries by Chinese dynasties, the Great Wall protected northern borders and Silk Road trade routes.",
        "funFact": "Sticky rice mortar was mixed with lime to bind the Ming Dynasty bricks together!"
      }
    }
  ]
}
```

### Option 2: Spreadsheet CSV Format (`.csv`)
Coaches who prefer maintaining large databases in Excel or Google Sheets can export a `.csv` file with the following columns (multiple acceptable aliases separated by `|` or `;`):

```csv
category,answer,acceptable,gold,silver,bronze,summary
World Geography,Mount Everest,Everest|Chomolungma,Surveyed in 1856 as Peak XV.,Located in the Himalayas on the border between Nepal and Tibet.,Name this tallest mountain on Earth above sea level.,Mount Everest continues to grow a few millimeters taller each year!
```

### Option 3: Inline Tagged JSON (`[GOLD]`, `[SILVER]`, `[BRONZE]`)
Also fully supported for quick single-question or array imports:

```json
{
  "category": "Life Science",
  "question": "This cellular process occurs in chloroplasts. [GOLD] It converts water and carbon dioxide into glucose using light energy. [SILVER] It produces oxygen as a byproduct. [BRONZE] For 10 points, name this process plants use to make food.",
  "answer": "photosynthesis",
  "acceptable": ["photosynthesizing"]
}
```

---

## 🗂️ Codebase Architecture

```text
src/
├── types/
│   └── game.ts                  # Core types, ClueStyleMode, & PowerBotQuestionBank v1.0 schema
├── data/
│   ├── starterSciencePack.ts    # Built-in Science & History/Geography starter decks
│   ├── ghostBots.ts             # Subject-neutral AI opponents (Bot Pip, Maya, Leo, Athena)
│   └── labCatalog.ts            # Ranks (Rookie Explorer -> Grand Champion), Trophy Room items, & Badges
├── utils/
│   ├── questionParser.ts        # Parses structured clues & [GOLD]/[SILVER]/[BRONZE] tags + Quick Clue extraction
│   ├── answerJudge.ts           # 3-Stage Fuzzy Judge (aliases, stems, phonetic skeleton, Levenshtein)
│   ├── geminiService.ts         # Optional Gemini API client for AI Topic Generator & LLM Answer Judge
│   ├── speechService.ts         # Web Speech API (STT microphone input + TTS read-aloud voice)
│   ├── soundEffects.ts          # Web Audio API arcade sound synthesizer
│   └── storage.ts               # LocalStorage state, CSV/JSON Question Bank parser & exporter
└── components/
    ├── Navbar.tsx               # Clean 4-tab navigation (Play, Review, Rewards, Question Bank)
    ├── Arena/
    │   ├── GameArena.tsx        # Quick Clues (Zembla) vs Pyramidal toggle, Race to 5, & Free Practice
    │   ├── ClueHeatGauge.tsx    # Compact single-bar progress indicator
    │   ├── PyramidalReader.tsx  # Distraction-free streaming reader + post-reveal clue highlights
    │   ├── BuzzerControls.tsx   # Tactile buzzer, voice/text answer input, & result banner
    │   └── BountyDrawer.tsx     # Slide-over "Learn More" summary, fun fact, & YouTube link
    ├── Vault/
    │   └── MysteryVault.tsx     # Spaced repetition Review Queue
    ├── Lab/
    │   └── SecretLab.tsx        # Multi-subject Explorer Trophy Room & Badges
    └── Coach/
        └── ParentStudio.tsx     # Visual 3-box Question Creator, Bulk Bank Upload/Export, & AI Generator
```

---

## ⌨️ Keyboard Shortcuts (Play Tab)

| Key | Context | Action |
| :--- | :--- | :--- |
| `Space` | Question is streaming | **BUZZ IN!** Pauses streaming/voice & activates microphone |
| `P` | Question is streaming | **Pass** (reveals answer & saves question to Review tab) |
| `Enter` | Answer box focused | **Submit Answer** |
| `Enter` | Post-question reveal | **Next Question** |
