/**
 * Daily challenges — real, doable study actions (no fake backend).
 *
 * One challenge per day, picked deterministically by date so every student
 * sees the same challenge on the same day. Phase 1 shows the challenge;
 * Phase 5 makes it completable for XP (completion will be checked against
 * the student's activity feed).
 */

/**
 * How a challenge is proven complete (Phase 5):
 *  - 'teach'     — a Teach Gia teach-back saved today
 *  - 'timed'     — a timed assessment finished today
 *  - 'practice'  — any practice/timed run finished today
 *  - 'any-study' — any real study activity today (sprint, practice,
 *                  teach-back): the paper-based challenges are done
 *                  *during* a study session, so a session is the proof.
 */
export type ChallengeProof = 'teach' | 'timed' | 'practice' | 'any-study'

export interface Challenge {
  id: string
  title: string
  prompt: string
  /** Minutes the challenge should take, roughly. */
  minutes: number
  xp: number
  /** What real activity today proves the challenge was done. */
  proof: ChallengeProof
  /** Where the dashboard sends the student to do it. */
  href: string
  /** Label for that link. */
  cta: string
}

export const CHALLENGES: Challenge[] = [
  {
    id: 'teach-back',
    title: 'The 10-Minute Teach-Back',
    prompt: 'Pick one topic and explain it out loud as if you were teaching a friend. If you stumble, that is exactly the part to revise.',
    minutes: 10,
    xp: 20,
    proof: 'teach',
    href: '/assistant?mode=teach',
    cta: 'Teach Gia',
  },
  {
    id: 'past-paper-sprint',
    title: 'Past-Paper Sprint',
    prompt: 'Take one past-paper question, set a timer for the marks it carries (about a minute per mark), and answer it exam-style — no notes.',
    minutes: 25,
    xp: 30,
    proof: 'timed',
    href: '/academy',
    cta: 'Open the Academy',
  },
  {
    id: 'formula-flip',
    title: 'Formula Flip',
    prompt: 'Write out five formulas or key facts from memory, then check them against your notes and fix every gap in a different colour.',
    minutes: 10,
    xp: 15,
    proof: 'any-study',
    href: '/rooms',
    cta: 'Do it in a study room',
  },
  {
    id: 'error-hunt',
    title: 'Error Hunt',
    prompt: 'Find a question you got wrong recently. Redo it slowly and pinpoint the exact step where it broke — that step is today\'s real lesson.',
    minutes: 15,
    xp: 20,
    proof: 'practice',
    href: '/assistant?mode=weak',
    cta: 'Review your weak spots',
  },
  {
    id: 'definition-duel',
    title: 'Definition Duel',
    prompt: 'Write eight key definitions from memory, word-perfect. Examiners award the marks for the precise wording — train for them.',
    minutes: 12,
    xp: 15,
    proof: 'any-study',
    href: '/rooms',
    cta: 'Do it in a study room',
  },
  {
    id: 'diagram-it',
    title: 'Diagram It',
    prompt: 'Draw and fully label one diagram from memory — a cell, a circuit, a graph, a map. Labels are where the easy marks hide.',
    minutes: 15,
    xp: 20,
    proof: 'any-study',
    href: '/rooms',
    cta: 'Do it in a study room',
  },
  {
    id: 'essay-skeleton',
    title: 'Essay Skeleton',
    prompt: 'Do not write the essay — plan it. Introduction, three points with evidence, conclusion. A strong plan is half the marks.',
    minutes: 12,
    xp: 15,
    proof: 'any-study',
    href: '/rooms',
    cta: 'Do it in a study room',
  },
  {
    id: 'vocabulary-vault',
    title: 'Vocabulary Vault',
    prompt: 'Collect ten subject terms you half-know. For each: the definition plus one example in your own words.',
    minutes: 15,
    xp: 15,
    proof: 'any-study',
    href: '/rooms',
    cta: 'Do it in a study room',
  },
  {
    id: 'two-column-notes',
    title: 'Two-Column Notes',
    prompt: 'Turn one page of notes into questions on the left and answers on the right. You just built your own quiz.',
    minutes: 20,
    xp: 25,
    proof: 'any-study',
    href: '/rooms',
    cta: 'Do it in a study room',
  },
  {
    id: 'graph-practice',
    title: 'Graph Practice',
    prompt: 'Sketch one graph from memory, label the axes and key points, then write two sentences interpreting what it shows.',
    minutes: 12,
    xp: 15,
    proof: 'any-study',
    href: '/rooms',
    cta: 'Do it in a study room',
  },
  {
    id: 'timeline-builder',
    title: 'Timeline Builder',
    prompt: 'List eight events, dates, or process steps from memory and put them in order. Sequence questions stop being scary after this.',
    minutes: 10,
    xp: 15,
    proof: 'any-study',
    href: '/rooms',
    cta: 'Do it in a study room',
  },
  {
    id: 'worked-example-remix',
    title: 'Worked Example Remix',
    prompt: 'Take a worked example from your textbook, change the numbers, and solve it end to end without peeking at the method.',
    minutes: 20,
    xp: 25,
    proof: 'any-study',
    href: '/rooms',
    cta: 'Do it in a study room',
  },
  {
    id: 'mark-scheme-mirror',
    title: 'Mark Scheme Mirror',
    prompt: 'Answer one question, then grade your own answer the way an examiner would: what earns each mark, and what did you miss?',
    minutes: 20,
    xp: 25,
    proof: 'practice',
    href: '/academy',
    cta: 'Open the Academy',
  },
  {
    id: 'confidence-ladder',
    title: 'Confidence Ladder',
    prompt: 'Rank your topics from most to least confident, then spend fifteen focused minutes on the bottom one. Small climbs, daily.',
    minutes: 15,
    xp: 20,
    proof: 'any-study',
    href: '/rooms',
    cta: 'Do it in a study room',
  },
]

/** The challenge for a given date — same for every student that day. */
export function challengeForDate(date: Date): Challenge {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const dayOfYear = Math.floor((date.getTime() - start) / 86_400_000)
  return CHALLENGES[dayOfYear % CHALLENGES.length]
}
