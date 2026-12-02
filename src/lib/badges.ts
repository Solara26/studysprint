/**
 * Badge definitions + the evaluation engine (Phase 5).
 *
 * Static badges are earned from data the app already records —
 * `progress` totals, `practice-attempts`, `teach-sessions`, and the
 * count of completed daily challenges in `activity`. The engine runs
 * on the student's own client (their records are own-read anyway) and
 * writes any missing `badges` records; a badge, once written, is never
 * re-evaluated or removed.
 *
 * Scoped badges are awarded at the moment the thing happens, by the
 * feature itself, with the scope encoded in the badgeId:
 *   battle:<battleId>          — won a Brain Battle Live match
 *   coop:<roomId>:<weekKey>    — their room met its weekly minutes goal
 *   relay:<weekKey>            — contributed to a completed relay week
 * `badgeDisplay` resolves any id (static or scoped) to a name + icon.
 */

import type { StudentProgress } from '../schemas/progress-schema'
import type { PracticeAttempt, TeachSession } from '../schemas/gia-schema'
import type { ActivityEvent } from '../schemas/activity-schema'

export interface BadgeDef {
  id: string
  name: string
  icon: string
  description: string
}

export const BADGE_DEFS: BadgeDef[] = [
  { id: 'first-sprint', name: 'First Sprint', icon: '🏃', description: 'Finish your first focus sprint.' },
  { id: 'sprint-5', name: 'Sprint Regular', icon: '🔁', description: 'Finish 5 focus sprints.' },
  { id: 'sprint-25', name: 'Marathon Mind', icon: '🏅', description: 'Finish 25 focus sprints.' },
  { id: 'streak-3', name: 'Warming Up', icon: '🔥', description: 'Study 3 days in a row.' },
  { id: 'streak-7', name: 'Week Warrior', icon: '⚡', description: 'Study 7 days in a row.' },
  { id: 'xp-100', name: 'Century Club', icon: '💯', description: 'Earn 100 XP.' },
  { id: 'xp-500', name: 'XP Explorer', icon: '🧭', description: 'Earn 500 XP.' },
  { id: 'xp-1000', name: 'XP Legend', icon: '👑', description: 'Earn 1,000 XP.' },
  { id: 'quiz-ace', name: 'Quiz Ace', icon: '🎯', description: 'Score 100% on a practice run of 5+ questions.' },
  { id: 'topic-master', name: 'Topic Master', icon: '🧠', description: 'Reach 80%+ accuracy over 10+ questions in one topic.' },
  { id: 'first-teach', name: 'Teacher Mode', icon: '🎓', description: 'Complete your first Teach Gia teach-back.' },
  { id: 'teach-star', name: 'Star Teacher', icon: '⭐', description: 'Score 8/10 or better on a teach-back.' },
  { id: 'challenge-7', name: 'Challenge Champ', icon: '🏆', description: 'Complete 7 daily challenges.' },
]

export const TOPIC_MASTER_MIN_QUESTIONS = 10
export const TOPIC_MASTER_MIN_ACCURACY = 0.8

export interface BadgeContext {
  progress: StudentProgress | null
  attempts: Pick<PracticeAttempt, 'subject' | 'topic' | 'totalQuestions' | 'correctCount' | 'scorePct'>[]
  teachSessions: Pick<TeachSession, 'score'>[]
  activity: Pick<ActivityEvent, 'kind'>[]
}

/** Static badge ids the student has earned, from their real records. */
export function evaluateBadges(ctx: BadgeContext): BadgeDef[] {
  const earned: BadgeDef[] = []
  const has = (id: string) => earned.some((b) => b.id === id)
  const push = (id: string) => {
    const def = BADGE_DEFS.find((b) => b.id === id)
    if (def && !has(id)) earned.push(def)
  }

  const p = ctx.progress
  if (p) {
    if ((p.totalSprints || 0) >= 1) push('first-sprint')
    if ((p.totalSprints || 0) >= 5) push('sprint-5')
    if ((p.totalSprints || 0) >= 25) push('sprint-25')
    if ((p.streakDays || 0) >= 3) push('streak-3')
    if ((p.streakDays || 0) >= 7) push('streak-7')
    if ((p.xp || 0) >= 100) push('xp-100')
    if ((p.xp || 0) >= 500) push('xp-500')
    if ((p.xp || 0) >= 1000) push('xp-1000')
  }

  if (ctx.attempts.some((a) => a.scorePct >= 100 && a.totalQuestions >= 5)) {
    push('quiz-ace')
  }
  // Topic mastery: aggregate every attempt in a subject+topic.
  const byTopic = new Map<string, { q: number; c: number }>()
  for (const a of ctx.attempts) {
    const key = `${a.subject}::${a.topic}`
    const agg = byTopic.get(key) ?? { q: 0, c: 0 }
    agg.q += a.totalQuestions || 0
    agg.c += a.correctCount || 0
    byTopic.set(key, agg)
  }
  for (const agg of byTopic.values()) {
    if (agg.q >= TOPIC_MASTER_MIN_QUESTIONS && agg.c / agg.q >= TOPIC_MASTER_MIN_ACCURACY) {
      push('topic-master')
      break
    }
  }

  if (ctx.teachSessions.length >= 1) push('first-teach')
  if (ctx.teachSessions.some((s) => (s.score || 0) >= 8)) push('teach-star')

  const challengesDone = ctx.activity.filter((a) => a.kind === 'challenge').length
  if (challengesDone >= 7) push('challenge-7')

  return earned
}

/** Display info for any badge id, including scoped ones. */
export function badgeDisplay(badgeId: string): { name: string; icon: string } {
  const def = BADGE_DEFS.find((b) => b.id === badgeId)
  if (def) return { name: def.name, icon: def.icon }
  if (badgeId.startsWith('battle:')) return { name: 'Battle Champion', icon: '⚔️' }
  if (badgeId.startsWith('coop:')) return { name: 'Team Goal Hero', icon: '🤝' }
  if (badgeId.startsWith('relay:')) return { name: 'Relay Champion', icon: '🌍' }
  return { name: badgeId, icon: '🏅' }
}
