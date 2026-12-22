# STARSTUFF — FINAL handoff v1.2
Question bank FIRST, then backend, then frontend + integration | 21 December 2026

This is the latest, complete, standalone Claude Code handoff. It replaces all earlier handoffs and the earlier 20 Mystery example questions. No other conversation or draft is authoritative. It contains the full product/technical specification, content schema, execution workflow and seven paste-ready task prompts.

## Exactly how to use

1. Create/open a project folder named starstuff. Extract the complete ZIP into its docs/spec/ directory (retain the nested question_bank_prompts/ folder). Use one repository for the entire project. Do not make separate repositories for the five games.
2. Open that project in Claude Code with Node/npm and permitted web research/download access available. Run the seven prompts below in order. For each, paste its entire Markdown file or ask Claude Code to read the file exactly and execute it. Each game prompt tells Claude to read the common Stage 0 instruction, master spec and bank spec before acting. There is no separate technical setup run: game 1 initializes the content project. No need to manually generate questions or images.
3. Advance only when the requested game is marked complete in content/progress.json and actual 200 records validate. If Claude reaches a usage/context/network limit, use the same game prompt in a new session and resume from saved batches, not from scratch. Do not switch games just because one incomplete run ended.
4. After Starspell, verify docs/QUESTION_BANK_HANDOFF.md is READY (actual total 1,000 records, 200 real photos, dictionary and validations). Only then start Phase 1. After backend READY in docs/PHASE_1_HANDOFF.md, start Phase 2.
5. Deploy only after Phase 2 gates, with your own Supabase and Cloudflare account setup and explicit authorization. No paid plan needed by design; never upgrade billing automatically.

| Order | Prompt to execute | Deliverable |
|---:|---|---|
| 1 | question_bank_prompts/01_COSMIC_MYSTERY.md | 200 three-clue mysteries with one/two-word answers, shared validators |
| 2 | question_bank_prompts/02_NAME_THAT_SPACE.md | 200 image questions and real, rights-checked optimized photos |
| 3 | question_bank_prompts/03_FACT_OR_FICTION.md | 200 balanced true/false statements |
| 4 | question_bank_prompts/04_EVENT_HORIZON.md | 200 four-choice trivia questions (10 simple calculations) |
| 5 | question_bank_prompts/05_STARSPELL.md | 200 words + offline dictionary; full bank gate |
| 6 | PHASE_1_BACKEND_PROMPT.md | Secure single-user backend, real bank import, shared game engine, sync, tests |
| 7 | PHASE_2_FRONTEND_INTEGRATION_PROMPT.md | Complete original mobile PWA, calendar, journal, animations, offline integration and tests |

Always read the supporting docs: PHASE_0_QUESTION_BANK_PROMPT.md (shared exact workflow and source catalog), QUESTION_BANK_SPECIFICATION.md (schemas and content gates), STARSTUFF_MASTER_SPECIFICATION.md (architecture diagram, folder tree, contracts, behaviors, deployment and cost model). Frontend colors, typography, layouts, responsive and animation rules are specified in Phase 2; inspiration is the supplied dark celestial palette, not an exact reproduction of the reference app.

## Final gameplay decisions
- 5 challenges each day, 200 unique days initially (1,000 records); 30% Easy, 45% Medium, 25% Hard each game. **All levels deliberately easier than earlier sample**. Approachable adult hobby, not academic examination.
- Mystery three clues and three guesses; target answers 1–2 words, tolerant of case, true aliases and safe minor typos. Name That Space authentic photos; meaningful four options; Fact/Fiction one binary decision; Event Horizon four sensible related choices; Starspell 4–9 letters/six guesses. No time limits or numerical scoring.
- Streak per game counts completed attempts regardless of right/wrong. Calendar plays missed days without restoring streaks. Midnight IST. Offline predownload plus cross-device sync; simple private login, optional reminders. Cosmic Journal of facts. No achievements, educational sources section, backup/export or haptics.
- Official sources and attribution are kept privately for scientific/rights verification, not displayed as a player source feature; necessary image credits retained.
 
## Cost and practical limits
The intended stack is free-tier Supabase + Cloudflare Pages with provider subdomain, static data, no runtime AI/API fees, no app stores. For one private user it is designed to fit free allowances, not a promise that providers will never pause, alter limits or charge for optional upgrades. Claude Code's initial 1,000-question creation may consume significant account usage, especially the 200 actual images; prompts checkpoint each 20 to resume. Internet access is essential for real evidence and photos. Only approved real data, no fake citations or claims of expert verification. The ZIP has instructions, **not** the generated question bank or deployed app.
