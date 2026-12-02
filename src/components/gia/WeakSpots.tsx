/**
 * Weak spots — mistake analysis over the student's practice history.
 *
 * Aggregates the student's own `practice-attempts` (the per-question
 * log written by the Practice studio) into per-topic accuracy, shows
 * the weakest topics first with their recent misses, and can hand the
 * whole picture to Gia, who narrates the likely misconceptions and
 * recommends what to revise first. All numbers here are computed from
 * real attempts — with no attempts, the page honestly says so.
 */

import { useMemo } from 'react'
import { Crosshair, Sparkles } from 'lucide-react'
import { useAuth, useQuery } from 'deepspace'
import type { PracticeAttempt } from '../../schemas/gia-schema'
import { parseAttemptResults, weakSpotsPrompt, type TopicStat } from '../../lib/gia'
import { useGiaSkillChat } from './useGiaSkillChat'
import GiaTranscript from './GiaTranscript'
import { Button } from '../ui'

interface Miss {
  subject: string
  topic: string
  question: string
  chosen: string
  correctAnswer: string
}

export default function WeakSpots() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const skill = useGiaSkillChat()

  const { records: attempts } = useQuery<PracticeAttempt>('practice-attempts', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 50,
  })

  const { stats, misses } = useMemo(() => {
    const byTopic = new Map<string, TopicStat & { runs: number }>()
    const missList: Miss[] = []
    for (const attempt of attempts) {
      const key = `${attempt.data.subject}|${attempt.data.topic}`
      const entry = byTopic.get(key) ?? {
        subject: attempt.data.subject,
        topic: attempt.data.topic,
        questions: 0,
        correct: 0,
        runs: 0,
      }
      entry.questions += attempt.data.totalQuestions || 0
      entry.correct += attempt.data.correctCount || 0
      entry.runs += 1
      byTopic.set(key, entry)
      if (missList.length < 12) {
        for (const result of parseAttemptResults(attempt.data.resultsJson)) {
          if (!result.correct && missList.length < 12) {
            missList.push({
              subject: attempt.data.subject,
              topic: attempt.data.topic,
              question: result.question,
              chosen: result.chosen,
              correctAnswer: result.correctAnswer,
            })
          }
        }
      }
    }
    const sorted = [...byTopic.values()]
      .filter((s) => s.questions > 0)
      .sort((a, b) => a.correct / a.questions - b.correct / b.questions)
    return { stats: sorted, misses: missList }
  }, [attempts])

  const asked = skill.chatId !== null

  return (
    <div className="space-y-5">
      {attempts.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-5 text-center">
          <Crosshair className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-foreground">No practice data yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
            Run a practice set in the Practice studio and this page starts charting your accuracy by topic —
            so you and Gia can see exactly where to aim your revision.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {stats.map((stat) => {
              const pct = Math.round((100 * stat.correct) / Math.max(1, stat.questions))
              const tone =
                pct >= 80 ? 'bg-secondary' : pct >= 50 ? 'bg-accent' : 'bg-destructive'
              return (
                <div key={`${stat.subject}|${stat.topic}`} className="rounded-2xl border border-border bg-card px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate text-sm font-medium text-foreground">
                      {stat.topic} <span className="font-normal text-muted-foreground">· {stat.subject}</span>
                    </p>
                    <p className="shrink-0 text-sm font-semibold text-foreground">
                      {pct}% <span className="font-normal text-muted-foreground">({stat.correct}/{stat.questions})</span>
                    </p>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>

          {misses.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-foreground">Recent misses</h3>
              <ul className="mt-2 space-y-2">
                {misses.slice(0, 5).map((miss, i) => (
                  <li key={i} className="rounded-2xl border border-border bg-card px-4 py-3 text-sm">
                    <p className="font-medium leading-relaxed text-foreground">{miss.question}</p>
                    <p className="mt-0.5 text-muted-foreground">
                      You answered: <span className="text-foreground">{miss.chosen || '(skipped)'}</span>
                      {' · '}Correct: <span className="text-foreground">{miss.correctAnswer}</span>
                      <span className="text-muted-foreground"> · {miss.topic}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                onClick={() => void skill.send(weakSpotsPrompt(stats))}
                disabled={skill.isLoading}
              >
                <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {asked ? 'Ask Gia again' : 'Ask Gia what to revise first'}
              </Button>
              <p className="text-sm text-muted-foreground">
                Gia reads this same data and turns it into a revision plan.
              </p>
            </div>
            {asked && (
              <GiaTranscript
                chatId={skill.chatId}
                userId={uid}
                inFlight={skill.inFlight}
                isLoading={skill.isLoading}
                maxHeightClass="max-h-96"
              />
            )}
            {skill.error && (
              <p className="text-sm text-destructive">Gia couldn't be reached ({skill.error.message}).</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
