/**
 * Gia's own tools — the only write path on the in-app Gia surface.
 *
 * The generic record-mutation tools (records.create/update/delete) are
 * stripped from Gia in chat-routes.ts: a student chatting with their
 * tutor should never be able to talk her into editing or deleting app
 * data. What Gia CAN do is save the specific study artifacts she
 * generates — a practice set, a flashcard deck, a study plan, a note
 * summary, a Teach Gia score — into fixed collections, with strict
 * input schemas, always owned by the calling student. Each tool relays
 * one validated `records.create` through the same user executor the
 * record tools use, so collection RBAC still applies in full.
 */

import { tool } from 'ai'
import type { ToolSet } from 'ai'
import { z } from 'zod/v4'

type ToolExecutor = (toolName: string, params: Record<string, unknown>) => Promise<unknown>

// Caps keep a runaway generation from writing unbounded records and keep
// each artifact a sane study size.
const MAX_QUESTIONS = 10
const MAX_CARDS = 30
const MAX_PLAN_SESSIONS = 40
const MAX_KEY_POINTS = 10
const MAX_TEXT = 4_000

interface CreateOutcome {
  recordId: string | null
  error: string | null
}

/** Relay one records.create as the student and report the outcome. */
async function createOwned(
  executor: ToolExecutor,
  collection: string,
  data: Record<string, unknown>,
): Promise<CreateOutcome> {
  try {
    const result = (await executor('records.create', { collection, data })) as {
      success?: boolean
      error?: string
      data?: { recordId?: unknown }
    } | null
    if (!result || result.success === false) {
      return { recordId: null, error: result?.error ?? 'The save was refused.' }
    }
    const recordId = result.data?.recordId
    return { recordId: typeof recordId === 'string' ? recordId : null, error: null }
  } catch (err) {
    return { recordId: null, error: err instanceof Error ? err.message : 'The save failed.' }
  }
}

const practiceQuestion = z.object({
  question: z.string().min(1).max(MAX_TEXT).describe('The question text.'),
  choices: z
    .array(z.string().min(1).max(500))
    .min(2)
    .max(6)
    .optional()
    .describe('Answer options for multiple-choice questions; omit for short-answer questions.'),
  answer: z.string().min(1).max(MAX_TEXT).describe('The correct answer (exact choice text for multiple choice).'),
  explanation: z
    .string()
    .min(1)
    .max(MAX_TEXT)
    .describe('Why the answer is correct, in student-friendly language.'),
})

const flashcard = z.object({
  front: z.string().min(1).max(1_000).describe('Prompt side: a term, question, or cue.'),
  back: z.string().min(1).max(2_000).describe('Answer side: the definition, answer, or explanation.'),
})

const planSession = z.object({
  date: z.string().max(40).describe('ISO date (yyyy-mm-dd) for this study session.'),
  subject: z.string().min(1).max(200),
  topic: z.string().max(500),
  minutes: z.number().int().min(5).max(240).describe('Planned length in minutes.'),
  focus: z.string().max(1_000).describe('What to do in the session, concretely.'),
})

export function buildGiaTools(executor: ToolExecutor, userId: string): ToolSet {
  return {
    gia_save_practice_set: tool({
      description:
        'Save a practice question set you generated for the student, so it appears in their Practice studio ' +
        'and they can run it question by question. Call this whenever you generate a set of practice questions ' +
        'for the student to work through (not for a single quick question asked inline in chat).',
      inputSchema: z.object({
        subject: z.string().min(1).max(200),
        topic: z.string().min(1).max(500),
        difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']),
        questions: z.array(practiceQuestion).min(1).max(MAX_QUESTIONS),
      }),
      execute: async ({ subject, topic, difficulty, questions }) => {
        const outcome = await createOwned(executor, 'practice-sets', {
          userId,
          subject,
          topic,
          difficulty,
          questionsJson: JSON.stringify(questions),
          source: 'gia',
        })
        if (!outcome.recordId) {
          return { saved: false, error: outcome.error ?? 'Save failed.' }
        }
        return {
          saved: true,
          recordId: outcome.recordId,
          questionCount: questions.length,
          note: 'The set is saved in the student\'s Practice studio. Tell them it is ready to run there.',
        }
      },
    }),

    gia_save_flashcards: tool({
      description:
        'Save a flashcard deck you generated for the student (from a topic, or from their notebook content ' +
        'they shared with you). The deck appears in their Flashcards studio for flip-card study.',
      inputSchema: z.object({
        title: z.string().min(1).max(200),
        subject: z.string().min(1).max(200),
        topic: z.string().min(1).max(500),
        source: z.enum(['topic', 'notes']).describe("'notes' when the cards came from notebook content."),
        roomId: z.string().max(200).optional().describe('Room id when source is notes and you know it.'),
        cards: z.array(flashcard).min(1).max(MAX_CARDS),
      }),
      execute: async ({ title, subject, topic, source, roomId, cards }) => {
        const deck = await createOwned(executor, 'flashcard-decks', {
          userId,
          title,
          subject,
          topic,
          source,
          roomId: roomId ?? '',
        })
        if (!deck.recordId) return { saved: false, error: deck.error ?? 'Deck save failed.' }
        let savedCards = 0
        for (const card of cards) {
          const outcome = await createOwned(executor, 'flashcards', {
            userId,
            deckId: deck.recordId,
            front: card.front,
            back: card.back,
            status: 'learning',
          })
          if (outcome.recordId) savedCards += 1
        }
        return {
          saved: savedCards > 0,
          deckId: deck.recordId,
          cardCount: savedCards,
          note:
            savedCards === cards.length
              ? 'The deck is saved in the student\'s Flashcards studio.'
              : `Only ${savedCards} of ${cards.length} cards saved — tell the student some cards did not save.`,
        }
      },
    }),

    gia_save_study_plan: tool({
      description:
        'Save a study/revision plan you built for the student (from their exam date and subjects) so it ' +
        'appears in their Study plan studio, where they can check sessions off. Sessions must be dated, ' +
        'realistic, and spread between now and the exam.',
      inputSchema: z.object({
        title: z.string().min(1).max(200),
        examDate: z.string().max(40).optional().describe('ISO date (yyyy-mm-dd) the plan counts down to.'),
        sessions: z.array(planSession).min(1).max(MAX_PLAN_SESSIONS),
      }),
      execute: async ({ title, examDate, sessions }) => {
        const outcome = await createOwned(executor, 'study-plans', {
          userId,
          title,
          examDate: examDate ?? '',
          sessionsJson: JSON.stringify(sessions.map((s) => ({ ...s, done: false }))),
          source: 'gia',
        })
        if (!outcome.recordId) return { saved: false, error: outcome.error ?? 'Save failed.' }
        return {
          saved: true,
          recordId: outcome.recordId,
          sessionCount: sessions.length,
          note: 'The plan is saved in the student\'s Study plan studio.',
        }
      },
    }),

    gia_save_note_summary: tool({
      description:
        'Save your summary of a study room\'s shared notes so everyone in the room can read it in the notes ' +
        'panel. Use when a student asks you to summarise notebook content they shared with you.',
      inputSchema: z.object({
        roomId: z.string().min(1).max(200),
        title: z.string().min(1).max(200),
        summary: z.string().min(1).max(MAX_TEXT),
        keyPoints: z.array(z.string().min(1).max(500)).max(MAX_KEY_POINTS),
      }),
      execute: async ({ roomId, title, summary, keyPoints }) => {
        const outcome = await createOwned(executor, 'note-summaries', {
          userId,
          roomId,
          title,
          summary,
          keyPointsJson: JSON.stringify(keyPoints),
        })
        if (!outcome.recordId) return { saved: false, error: outcome.error ?? 'Save failed.' }
        return {
          saved: true,
          recordId: outcome.recordId,
          note: 'The summary is saved in the room\'s notes panel.',
        }
      },
    }),

    gia_save_teach_session: tool({
      description:
        'Save your Teach Gia wrap-up: the rubric score and feedback for a teach-back conversation the ' +
        'student just completed. Call once, when the student says they are done teaching.',
      inputSchema: z.object({
        subject: z.string().min(1).max(200),
        topic: z.string().min(1).max(500),
        score: z.number().min(0).max(10).describe('Rubric score out of 10 (accuracy, clarity, examples).'),
        feedback: z
          .string()
          .min(1)
          .max(MAX_TEXT)
          .describe('What landed, what to tighten, and any misconception to revisit.'),
      }),
      execute: async ({ subject, topic, score, feedback }) => {
        const outcome = await createOwned(executor, 'teach-sessions', {
          userId,
          chatId: '',
          subject,
          topic,
          score: Math.round(score * 10) / 10,
          feedback,
        })
        if (!outcome.recordId) return { saved: false, error: outcome.error ?? 'Save failed.' }
        return {
          saved: true,
          recordId: outcome.recordId,
          note: 'The teach-back score is saved to the student\'s Teach Gia page.',
        }
      },
    }),
  }
}
