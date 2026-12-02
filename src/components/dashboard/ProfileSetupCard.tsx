/**
 * "Complete your profile" — the dashboard prompt that collects the two
 * facts the rest of the dashboard runs on: which exam track the student
 * is on and when their exam is. Saving creates the student's `profiles`
 * record plus their starting `progress` record (all zeros — XP and
 * streaks only grow from real study sessions) and logs the moment in
 * their activity feed.
 */

import { useState } from 'react'
import { useMutations } from 'deepspace'
import type { StudentProfile } from '../../schemas/profiles-schema'
import type { StudentProgress } from '../../schemas/progress-schema'
import type { ActivityEvent } from '../../schemas/activity-schema'
import { Button, Input, Label } from '../ui'
import GiaMascot from '../brand/GiaMascot'

const TRACKS = [
  { value: 'Regents', label: 'New York Regents' },
  { value: 'CSEC', label: 'CSEC (Caribbean)' },
  { value: 'CAPE', label: 'CAPE (Caribbean)' },
]

const GOALS = [15, 25, 45, 60]

export default function ProfileSetupCard({
  userId,
  defaultName,
}: {
  userId: string
  defaultName: string
}) {
  const profiles = useMutations<StudentProfile>('profiles')
  const progress = useMutations<StudentProgress>('progress')
  const activity = useMutations<ActivityEvent>('activity')

  const [displayName, setDisplayName] = useState(defaultName)
  const [examTrack, setExamTrack] = useState(TRACKS[0].value)
  const [examDate, setExamDate] = useState('')
  const [region, setRegion] = useState('')
  const [dailyGoal, setDailyGoal] = useState(25)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await profiles.createConfirmed({
        userId,
        displayName: displayName.trim(),
        examTrack,
        examDate,
        region: region.trim(),
        avatarConfig: '',
        // Age-appropriate defaults (Phase 6): the leaderboard is
        // opt-in and starts OFF, and no relay region is chosen until
        // the student picks one in Settings.
        leaderboardOptIn: 0,
        relayRegion: '',
      })
      await progress.createConfirmed({
        userId,
        xp: 0,
        level: 1,
        streakDays: 0,
        lastStudyDate: '',
        totalSprints: 0,
        totalMinutes: 0,
        dailyGoalMinutes: dailyGoal,
      })
      // The feed entry is a nicety — never fail the setup over it.
      try {
        await activity.createConfirmed({
          userId,
          kind: 'profile',
          label: `Set up a study profile — ${examTrack} track`,
          xpAwarded: 0,
          minutes: 0,
        })
      } catch {
        /* feed write failed; profile + progress are what matter */
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not save your profile — please try again.',
      )
      setSaving(false)
    }
  }

  const selectClass =
    'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

  return (
    <section
      aria-label="Complete your profile"
      className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      <div className="flex items-start gap-4">
        <GiaMascot size={64} variant="face" className="hidden shrink-0 sm:block" />
        <div>
          <h2 className="text-xl font-bold tracking-tight">Tell Gia about your exam</h2>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Your exam track and date power your countdown, your recommended
            rooms, and your revision plan. You can change them later in
            Settings.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="profile-name">What should we call you?</Label>
          <Input
            id="profile-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your first name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="profile-track">Exam track</Label>
          <select
            id="profile-track"
            value={examTrack}
            onChange={(e) => setExamTrack(e.target.value)}
            className={selectClass}
          >
            {TRACKS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="profile-date">Exam date</Label>
          <Input
            id="profile-date"
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="profile-goal">Daily study goal</Label>
          <select
            id="profile-goal"
            value={dailyGoal}
            onChange={(e) => setDailyGoal(Number(e.target.value))}
            className={selectClass}
          >
            {GOALS.map((g) => (
              <option key={g} value={g}>
                {g} minutes a day
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="profile-region">Where are you studying from? (optional)</Label>
          <Input
            id="profile-region"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder="e.g. Queens, New York · Kingston, Jamaica · Port of Spain, Trinidad"
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive sm:col-span-2">
            {error}
          </p>
        )}
        <div className="sm:col-span-2">
          <Button type="submit" disabled={saving || !profiles.ready}>
            {saving ? 'Saving…' : 'Save my profile'}
          </Button>
        </div>
      </form>
    </section>
  )
}
