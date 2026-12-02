/**
 * Study plan studio — Gia builds a revision plan from the student's
 * exam date and subjects; the student checks sessions off.
 *
 * Generation follows the same pattern as the other studios: a prompt
 * into a real Gia chat, Gia saves with gia_save_study_plan, the studio
 * watches `study-plans`. Checking a session off rewrites the plan's
 * sessionsJson on the student's own record — the plan is theirs to
 * edit, and nothing is pre-filled or faked: without an exam date Gia
 * is told to spread the plan over the next two weeks.
 */

import { useEffect, useRef, useState } from 'react'
import { CalendarRange, Sparkles, Trash2 } from 'lucide-react'
import { useAuth, useMutations, useQuery, type RecordData } from 'deepspace'
import type { StudyPlan } from '../../schemas/gia-schema'
import type { StudentProfile } from '../../schemas/profiles-schema'
import type { StudentProgress } from '../../schemas/progress-schema'
import { parsePlanSessions, studyPlanPrompt, trackSubjects, type StudyPlanSession } from '../../lib/gia'
import { useGiaSkillChat } from './useGiaSkillChat'
import GiaTranscript from './GiaTranscript'
import { Button, Input, Label } from '../ui'

const SELECT_CLASS =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

export default function PlanStudio() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const skill = useGiaSkillChat()

  const { records: profiles } = useQuery<StudentProfile>('profiles', {
    where: { userId: uid },
    limit: 1,
  })
  const { records: progressRows } = useQuery<StudentProgress>('progress', {
    where: { userId: uid },
    limit: 1,
  })
  const { records: plans } = useQuery<StudyPlan>('study-plans', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 10,
  })
  const plansMut = useMutations<StudyPlan>('study-plans')
  const plansRef = useRef(plans)
  plansRef.current = plans

  const profile = profiles[0]?.data ?? null
  const examTrack = profile?.examTrack ?? ''
  const subjectOptions = trackSubjects(examTrack)

  const [examDate, setExamDate] = useState('')
  const [minutesPerDay, setMinutesPerDay] = useState(30)
  const [chosenSubjects, setChosenSubjects] = useState<string[]>([])
  const [formSeeded, setFormSeeded] = useState(false)

  // Seed the form from the profile once it loads (real data only).
  useEffect(() => {
    if (formSeeded || !profile) return
    setExamDate(profile.examDate ?? '')
    setChosenSubjects(subjectOptions.slice(0, 3))
    const goal = progressRows[0]?.data.dailyGoalMinutes
    if (goal && goal > 0) setMinutesPerDay(goal)
    setFormSeeded(true)
    // subjectOptions derives from the profile's track; seeding is one-shot.
  }, [profile, formSeeded])

  const [genSince, setGenSince] = useState<number | null>(null)
  const [genFailed, setGenFailed] = useState(false)
  const baselineIds = useRef<Set<string>>(new Set())
  const streamEndTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [openPlanId, setOpenPlanId] = useState<string | null>(null)

  function generate() {
    baselineIds.current = new Set(plansRef.current.map((p) => p.recordId))
    setGenFailed(false)
    setGenSince(Date.now())
    void skill.send(
      studyPlanPrompt({
        examTrack,
        examDate,
        subjects: chosenSubjects,
        minutesPerDay,
      }),
    )
  }

  useEffect(() => {
    if (genSince === null) return
    const fresh = plans.find(
      (p) =>
        !baselineIds.current.has(p.recordId) &&
        (Date.parse(p.createdAt ?? '') || 0) >= genSince - 10_000,
    )
    if (fresh) {
      setGenSince(null)
      setGenFailed(false)
      setOpenPlanId(fresh.recordId)
    }
  }, [plans, genSince])

  useEffect(() => {
    if (genSince === null || skill.isLoading) return
    streamEndTimer.current = setTimeout(() => setGenFailed(true), 5_000)
    return () => {
      if (streamEndTimer.current) clearTimeout(streamEndTimer.current)
    }
  }, [genSince, skill.isLoading])

  async function toggleSession(plan: RecordData<StudyPlan>, sessions: StudyPlanSession[], idx: number) {
    const next = sessions.map((s, i) => (i === idx ? { ...s, done: !s.done } : s))
    try {
      await plansMut.put(plan.recordId, { ...plan.data, sessionsJson: JSON.stringify(next) })
    } catch {
      // The checkbox state syncs back from the record either way.
    }
  }

  function toggleSubject(subject: string) {
    setChosenSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject],
    )
  }

  return (
    <div className="space-y-5">
      <form
        className="space-y-3 rounded-2xl border border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault()
          generate()
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="plan-exam-date">Exam date</Label>
            <Input
              id="plan-exam-date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-minutes">Minutes a day</Label>
            <select
              id="plan-minutes"
              value={minutesPerDay}
              onChange={(e) => setMinutesPerDay(parseInt(e.target.value, 10))}
              className={SELECT_CLASS}
            >
              {[15, 20, 30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Subjects to cover{examTrack ? ` (${examTrack})` : ''}</Label>
          <div className="flex flex-wrap gap-1.5">
            {subjectOptions.map((s) => {
              const active = chosenSubjects.includes(s)
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSubject(s)}
                  aria-pressed={active}
                  className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input bg-background text-foreground hover:bg-accent'
                  }`}
                >
                  {s}
                </button>
              )
            })}
          </div>
          {!profile && (
            <p className="text-xs text-muted-foreground">
              Tip: completing your profile on the dashboard sets your track and exam date here automatically.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={genSince !== null || skill.isLoading}>
            <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {genSince !== null ? 'Gia is building your plan…' : 'Build my plan with Gia'}
          </Button>
          {genFailed && (
            <p className="text-sm text-destructive">
              Gia didn't save a plan that time — check her reply below, then try again.
              <button
                type="button"
                className="ml-2 underline underline-offset-4"
                onClick={() => {
                  setGenSince(null)
                  setGenFailed(false)
                }}
              >
                Dismiss
              </button>
            </p>
          )}
        </div>
        {(genSince !== null || genFailed) && (
          <GiaTranscript chatId={skill.chatId} userId={uid} inFlight={skill.inFlight} isLoading={skill.isLoading} />
        )}
        {skill.error && (
          <p className="text-sm text-destructive">
            Gia couldn't be reached ({skill.error.message}). Check your connection and try again.
          </p>
        )}
      </form>

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <CalendarRange className="h-4 w-4" aria-hidden="true" /> Your plans
        </h3>
        {plans.length === 0 ? (
          <p className="text-sm text-muted-foreground">No plans yet — build your first one above.</p>
        ) : (
          plans.map((plan) => {
            const sessions = parsePlanSessions(plan.data.sessionsJson)
            const done = sessions.filter((s) => s.done).length
            const open = openPlanId === plan.recordId
            return (
              <div key={plan.recordId} className="rounded-2xl border border-border bg-card">
                <div className="flex items-center gap-3 px-4 py-3">
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => setOpenPlanId(open ? null : plan.recordId)}
                    aria-expanded={open}
                  >
                    <p className="truncate text-sm font-medium text-foreground">{plan.data.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {sessions.length} sessions · {done} done
                      {plan.data.examDate ? ` · exam ${plan.data.examDate}` : ''}
                    </p>
                  </button>
                  <div className="h-2 w-24 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div
                      className="h-full rounded-full bg-secondary"
                      style={{ width: `${sessions.length ? Math.round((100 * done) / sessions.length) : 0}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete plan ${plan.data.title}`}
                    onClick={() => {
                      void plansMut.remove(plan.recordId).catch(() => {})
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {open && (
                  <ul className="space-y-1 border-t border-border px-4 py-3">
                    {sessions.map((session, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 py-1">
                        <input
                          type="checkbox"
                          checked={session.done}
                          onChange={() => void toggleSession(plan, sessions, idx)}
                          className="mt-1 h-4 w-4 shrink-0 accent-primary"
                          aria-label={`Mark session done: ${session.subject} ${session.topic}`}
                        />
                        <div className={`min-w-0 text-sm ${session.done ? 'opacity-60' : ''}`}>
                          <p className={`font-medium text-foreground ${session.done ? 'line-through' : ''}`}>
                            {session.date || 'Any day'} · {session.subject}
                            {session.topic ? ` — ${session.topic}` : ''} · {session.minutes} min
                          </p>
                          {session.focus && (
                            <p className="leading-relaxed text-muted-foreground">{session.focus}</p>
                          )}
                        </div>
                      </li>
                    ))}
                    {sessions.length === 0 && (
                      <li className="text-sm text-muted-foreground">This plan has no readable sessions.</li>
                    )}
                  </ul>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
