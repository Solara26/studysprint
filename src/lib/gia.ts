/**
 * Gia client library — shared types, defensive JSON parsers, XP rules,
 * and the prompt builders for Gia's structured skills.
 *
 * The structured flows all work the same way: a studio component sends
 * one of these prompts into a normal Gia chat (the app's real AI chat
 * infrastructure), Gia generates the content and saves it with her
 * gia_save_* tools, and the studio watches the matching collection for
 * the saved record. The parsers below treat every stored JSON payload
 * as untrusted — a malformed payload yields an empty list, never a
 * crash.
 */

// ── Types (mirror the JSON shapes stored by src/schemas/gia-schema.ts) ──

export interface PracticeQuestion {
  question: string
  /** Multiple-choice options; absent for short-answer questions. */
  choices?: string[]
  answer: string
  explanation: string
}

export interface AttemptResult {
  question: string
  /** The student's answer ('' when skipped). */
  chosen: string
  correctAnswer: string
  correct: boolean
  explanation: string
}

export interface StudyPlanSession {
  date: string
  subject: string
  topic: string
  minutes: number
  focus: string
  done: boolean
}

import { SUBJECT_GROUPS } from './subjects'

/** Subjects belonging to an exam track, from the app's real catalog. */
export function trackSubjects(track: string): string[] {
  const all = SUBJECT_GROUPS.flatMap((g) => g.subjects)
  if (track === 'Regents') return all.filter((s) => s.startsWith('Regents'))
  if (track === 'CSEC') return all.filter((s) => s.startsWith('CSEC'))
  if (track === 'CAPE') return all.filter((s) => s.startsWith('CAPE'))
  return all
}

// ── XP rules for Gia activities (sprint XP lives in lib/sprint.ts) ──

/** XP per correct practice answer, awarded once per completed run. */
export const XP_PER_CORRECT_ANSWER = 2
/** XP for completing a Teach Gia teach-back with a saved score. */
export const XP_FOR_TEACH_SESSION = 10

export function xpForPractice(correctCount: number): number {
  return Math.max(0, correctCount) * XP_PER_CORRECT_ANSWER
}

// ── Defensive parsers ────────────────────────────────────────────────

function parseJsonArray(json: string | undefined | null): unknown[] {
  if (!json) return []
  try {
    const value: unknown = JSON.parse(json)
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export function parsePracticeQuestions(json: string | undefined | null): PracticeQuestion[] {
  return parseJsonArray(json)
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const q = item as Record<string, unknown>
      const question = asString(q.question)
      const answer = asString(q.answer)
      if (!question || !answer) return null
      const choices = Array.isArray(q.choices)
        ? q.choices.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
        : undefined
      return {
        question,
        ...(choices && choices.length >= 2 ? { choices } : {}),
        answer,
        explanation: asString(q.explanation),
      } satisfies PracticeQuestion
    })
    .filter((q): q is PracticeQuestion => q !== null)
}

export function parseAttemptResults(json: string | undefined | null): AttemptResult[] {
  return parseJsonArray(json)
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const r = item as Record<string, unknown>
      const question = asString(r.question)
      if (!question) return null
      return {
        question,
        chosen: asString(r.chosen),
        correctAnswer: asString(r.correctAnswer),
        correct: r.correct === true,
        explanation: asString(r.explanation),
      } satisfies AttemptResult
    })
    .filter((r): r is AttemptResult => r !== null)
}

export function parsePlanSessions(json: string | undefined | null): StudyPlanSession[] {
  return parseJsonArray(json)
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const s = item as Record<string, unknown>
      const subject = asString(s.subject)
      if (!subject) return null
      return {
        date: asString(s.date),
        subject,
        topic: asString(s.topic),
        minutes: typeof s.minutes === 'number' && Number.isFinite(s.minutes) ? s.minutes : 25,
        focus: asString(s.focus),
        done: s.done === true,
      } satisfies StudyPlanSession
    })
    .filter((s): s is StudyPlanSession => s !== null)
}

export function parseStringArray(json: string | undefined | null): string[] {
  return parseJsonArray(json).filter(
    (v): v is string => typeof v === 'string' && v.trim().length > 0,
  )
}

/** Loose answer comparison for short-answer questions. */
export function answersMatch(chosen: string, correct: string): boolean {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')
  return norm(chosen).length > 0 && norm(chosen) === norm(correct)
}

// ── Prompt builders ──────────────────────────────────────────────────
// Each prompt names the exact gia_save_* tool Gia must call: the studio
// on the other side is watching that collection for the saved record.

export function practiceSetPrompt(args: {
  subject: string
  topic: string
  difficulty: string
  count: number
}): string {
  return [
    `Please generate a practice question set for me:`,
    `- Subject: ${args.subject}`,
    `- Topic: ${args.topic}`,
    `- Difficulty: ${args.difficulty}`,
    `- Questions: ${args.count}`,
    '',
    'Mix multiple choice (4 options, exactly one correct) with short-answer questions where the topic suits it.',
    'Give an explanation for every answer. When you have the set ready, save it with your gia_save_practice_set',
    'tool (same subject, topic and difficulty), then confirm briefly in chat that it is saved and ready in my',
    'Practice studio. Do not print all the questions in chat — the studio shows them to me one at a time.',
  ].join('\n')
}

export function mistakePrompt(args: {
  subject: string
  topic: string
  question: string
  chosen: string
  correctAnswer: string
}): string {
  return [
    `I just got this ${args.subject} practice question wrong (topic: ${args.topic}):`,
    '',
    `Question: ${args.question}`,
    `My answer: ${args.chosen || '(I skipped it)'}`,
    `Correct answer: ${args.correctAnswer}`,
    '',
    'Explain the misconception or slip behind my answer — what was I probably thinking, and why is it wrong?',
    'Then give me ONE follow-up question on the same idea to check I have it now. Keep it encouraging and brief.',
  ].join('\n')
}

export function flashcardsTopicPrompt(args: {
  subject: string
  topic: string
  count: number
}): string {
  return [
    `Please make me a flashcard deck:`,
    `- Subject: ${args.subject}`,
    `- Topic: ${args.topic}`,
    `- Cards: about ${args.count}`,
    '',
    'Fronts should be short prompts (term, question, or cue); backs should be clear, complete answers a student',
    'can learn from. Save the deck with your gia_save_flashcards tool (source: "topic"), then confirm briefly',
    'in chat. Do not print all the cards in chat.',
  ].join('\n')
}

export function flashcardsNotesPrompt(args: {
  subject: string
  roomId: string
  notesText: string
}): string {
  return [
    `Please turn these shared study notes (${args.subject}) into a flashcard deck for me.`,
    `The notes come from study room ${args.roomId} — save the deck with your gia_save_flashcards tool`,
    'using source "notes" and that roomId, then confirm briefly in chat. Cover the key terms, facts, and',
    'ideas in the notes; skip anything that is not study content.',
    '',
    '--- NOTES ---',
    args.notesText.slice(0, 6_000),
    '--- END NOTES ---',
  ].join('\n')
}

export function noteSummaryPrompt(args: {
  subject: string
  roomId: string
  notesText: string
}): string {
  return [
    `Please summarise these shared study notes (${args.subject}) for our study room.`,
    `Save the summary with your gia_save_note_summary tool using roomId "${args.roomId}", a short title,`,
    'a clear summary paragraph, and the key points as a list. Then confirm briefly in chat.',
    '',
    '--- NOTES ---',
    args.notesText.slice(0, 6_000),
    '--- END NOTES ---',
  ].join('\n')
}

export function studyPlanPrompt(args: {
  examTrack: string
  examDate: string
  subjects: string[]
  minutesPerDay: number
}): string {
  return [
    `Please build me a revision study plan:`,
    `- Exam track: ${args.examTrack || 'not set'}`,
    `- Exam date: ${args.examDate || 'not set — ask me if you need it, or spread the plan over the next two weeks'}`,
    `- Subjects to cover: ${args.subjects.join('; ') || 'my main subjects'}`,
    `- Time I can study: about ${args.minutesPerDay} minutes a day`,
    '',
    'Spread short, focused sessions between now and the exam, heaviest on the topics students usually find',
    'hardest, with rest days. Save the plan with your gia_save_study_plan tool, then confirm briefly in chat',
    'with the first session I should do.',
  ].join('\n')
}

export interface TopicStat {
  subject: string
  topic: string
  questions: number
  correct: number
}

export function weakSpotsPrompt(stats: TopicStat[]): string {
  const lines = stats.map(
    (s) =>
      `- ${s.subject} · ${s.topic}: ${s.correct}/${s.questions} correct (${Math.round((s.correct / Math.max(1, s.questions)) * 100)}%)`,
  )
  return [
    'Here are my practice results so far, by topic:',
    ...lines,
    '',
    'Which topics are my weak spots, and what misconception or skill gap is each one probably pointing at?',
    'Give me a short, encouraging revision recommendation for my weakest topics — what to practise first,',
    'and how. If a study plan would help, offer to build one and save it with gia_save_study_plan.',
  ].join('\n')
}

export function teachAnnouncement(args: { subject: string; topic: string }): string {
  return [
    `Teach Gia mode: I want to teach you about "${args.topic}" (${args.subject}).`,
    'Be my curious student — let me explain in my own words, ask follow-up questions, and ask for examples',
    'as we go. I will tell you when I am done, and then you can score my explanation.',
  ].join('\n')
}

export const TEACH_FINISH_PROMPT =
  'I am done teaching. Please give me your feedback now: what I explained well, anything I got wrong or ' +
  'missed, a rubric score out of 10 (accuracy, clarity, examples) — and save it with your ' +
  'gia_save_teach_session tool for this topic.'
