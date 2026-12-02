/**
 * Settings — account, study profile, privacy controls, and safety.
 *
 * Rebuilt in Phase 6 from the scaffold stub into the real preferences
 * surface the rest of the app points at:
 *  - Study profile: display name, exam track/date, region, daily goal
 *    (the profile itself stays own-read private — see schemas).
 *  - Privacy & sharing: the leaderboard opt-in (Phase 5 — OFF by
 *    default for new profiles) and the Global Study Relay region,
 *    surfaced here so a student can change their mind in one place.
 *  - Blocked students: the student's own block list, with unblock.
 *  - Appearance (theme) and the Privacy & Safety page link.
 */

import { Link } from 'react-router-dom'
import { signOut, useAuth, useMutations, useQuery, useUser } from 'deepspace'
import type { StudentProfile } from '../../../schemas/profiles-schema'
import type { StudentProgress } from '../../../schemas/progress-schema'
import type { UserBlock } from '../../../schemas/safety-schema'
import { Button, Input, Label, Switch } from '../../../components/ui'
import ThemeToggle from '../../../components/ThemeToggle'
import ProfileSetupCard from '../../../components/dashboard/ProfileSetupCard'
import { useState } from 'react'

const TRACKS = [
  { value: 'Regents', label: 'New York Regents' },
  { value: 'CSEC', label: 'CSEC (Caribbean)' },
  { value: 'CAPE', label: 'CAPE (Caribbean)' },
]

const GOALS = [15, 25, 45, 60]

const RELAY_REGIONS = [
  { value: '', label: 'Not taking part' },
  { value: 'Caribbean', label: 'Caribbean' },
  { value: 'New York', label: 'New York' },
  { value: 'Other', label: 'Other' },
]

const selectClass =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

function Card({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function ProfileForm({
  profileRecord,
  progressRecord,
}: {
  profileRecord: { recordId: string; data: StudentProfile }
  progressRecord: { recordId: string; data: StudentProgress } | null
}) {
  const profilesMut = useMutations<StudentProfile>('profiles')
  const progressMut = useMutations<StudentProgress>('progress')
  const profile = profileRecord.data

  const [displayName, setDisplayName] = useState(profile.displayName ?? '')
  const [examTrack, setExamTrack] = useState(profile.examTrack ?? 'Regents')
  const [examDate, setExamDate] = useState(profile.examDate ?? '')
  const [region, setRegion] = useState(profile.region ?? '')
  const [dailyGoal, setDailyGoal] = useState(progressRecord?.data.dailyGoalMinutes ?? 25)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const optedIn = profile.leaderboardOptIn === 1
  const relayRegion = profile.relayRegion ?? ''

  async function handleSave(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setSaved(false)
    try {
      await profilesMut.put(profileRecord.recordId, {
        displayName: displayName.trim(),
        examTrack,
        examDate,
        region: region.trim(),
      })
      if (progressRecord) {
        await progressMut.put(progressRecord.recordId, {
          dailyGoalMinutes: dailyGoal,
        })
      }
      setSaved(true)
    } finally {
      setSaving(false)
    }
  }

  async function setLeaderboard(next: boolean) {
    await profilesMut.put(profileRecord.recordId, {
      leaderboardOptIn: next ? 1 : 0,
    })
  }

  async function setRelayRegion(next: string) {
    await profilesMut.put(profileRecord.recordId, { relayRegion: next })
  }

  return (
    <div className="space-y-4">
      <Card title="Study profile">
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="settings-name">Display name</Label>
            <Input
              id="settings-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your first name"
            />
            <p className="text-xs text-muted-foreground">
              This is the name other students see in rooms — and on the
              leaderboard, but only if you opt in below.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-track">Exam track</Label>
            <select
              id="settings-track"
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
            <Label htmlFor="settings-date">Exam date</Label>
            <Input
              id="settings-date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-goal">Daily study goal</Label>
            <select
              id="settings-goal"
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
            <Label htmlFor="settings-region">Where are you studying from? (optional)</Label>
            <Input
              id="settings-region"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="e.g. Queens, New York · Kingston, Jamaica"
            />
            <p className="text-xs text-muted-foreground">
              Private — only you can see this. It never appears on the
              leaderboard or relay.
            </p>
          </div>
          <div className="flex items-center gap-3 sm:col-span-2">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
            {saved && (
              <span aria-live="polite" className="text-sm text-muted-foreground">
                Saved ✓
              </span>
            )}
          </div>
        </form>
      </Card>

      <Card title="Privacy & sharing">
        <div className="space-y-5">
          <div className="flex min-h-11 items-center gap-3">
            <div className="min-w-0 flex-1">
              <Label htmlFor="settings-leaderboard">Weekly leaderboard</Label>
              <p className="text-sm text-muted-foreground">
                {optedIn
                  ? "You're on the board: your display name, avatar, and this week's XP and minutes are visible to other students."
                  : "You're not on the board. Opt in to race other students under your display name and avatar — nothing else is shown."}{' '}
                <Link to="/leaderboard" className="font-medium text-primary underline">
                  See the board
                </Link>
              </p>
            </div>
            <Switch
              id="settings-leaderboard"
              checked={optedIn}
              onCheckedChange={(checked) => void setLeaderboard(checked)}
              aria-label="Appear on the weekly leaderboard"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-relay-region">Global Study Relay region</Label>
            <select
              id="settings-relay-region"
              value={relayRegion}
              onChange={(e) => void setRelayRegion(e.target.value)}
              className={selectClass}
            >
              {RELAY_REGIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              Only a broad region — never an exact location. If you take
              part, your display name and study minutes count toward your
              region's weekly total.{' '}
              <Link to="/relay" className="font-medium text-primary underline">
                See the relay
              </Link>
            </p>
          </div>

          <p className="text-sm text-muted-foreground">
            Everything else about you — your profile, progress, practice
            scores, flashcards, and plans — is private to your account.
            Read the full{' '}
            <Link to="/privacy" className="font-medium text-primary underline">
              Privacy &amp; Safety page
            </Link>
            .
          </p>
        </div>
      </Card>
    </div>
  )
}

function BlockedStudents({ userId }: { userId: string }) {
  const { records: blocks, status } = useQuery<UserBlock>('blocks', {
    where: { userId },
    limit: 200,
  })
  const blocksMut = useMutations<UserBlock>('blocks')

  return (
    <Card title="Blocked students">
      {status === 'loading' ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : blocks.length === 0 ? (
        <p className="text-sm leading-relaxed text-muted-foreground">
          You haven't blocked anyone. When you block a student from a chat
          message's ••• menu, their messages disappear for you — and they'll
          be listed here so you can undo it.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {blocks.map((block) => (
            <li key={block.recordId} className="flex min-h-11 items-center gap-3 py-2">
              <span className="min-w-0 flex-1 truncate font-medium">
                {block.data.blockedName?.trim() || 'A student'}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void blocksMut.remove(block.recordId)}
              >
                Unblock
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

export default function SettingsPage() {
  const { user } = useUser()
  const { userId } = useAuth()
  const uid = userId ?? '__none__'

  const { records: profiles } = useQuery<StudentProfile>('profiles', {
    where: { userId: uid },
  })
  const { records: progressRows } = useQuery<StudentProgress>('progress', {
    where: { userId: uid },
  })
  const profileRecord = profiles[0] ?? null
  const progressRecord = progressRows[0] ?? null

  return (
    <div className="min-h-full text-foreground">
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">Settings</h1>

        {userId && profileRecord ? (
          <ProfileForm
            key={profileRecord.recordId}
            profileRecord={profileRecord}
            progressRecord={progressRecord}
          />
        ) : userId ? (
          <ProfileSetupCard userId={userId} defaultName={user?.name ?? ''} />
        ) : null}

        {userId && <BlockedStudents userId={userId} />}

        <Card title="Appearance">
          <div className="flex min-h-11 items-center gap-3">
            <p className="flex-1 text-sm text-muted-foreground">
              Light or dark — the toggle remembers your choice on this device.
            </p>
            <ThemeToggle />
          </div>
        </Card>

        <Card title="Safety">
          <p className="text-sm leading-relaxed text-muted-foreground">
            How reporting and blocking work, what other students can see, and
            what StudySprint stores — in plain language on the{' '}
            <Link to="/privacy" className="font-medium text-primary underline">
              Privacy &amp; Safety page
            </Link>
            .
            {user?.role === 'admin' && (
              <>
                {' '}As the admin, you also have the{' '}
                <Link to="/admin" className="font-medium text-primary underline">
                  moderation queue
                </Link>
                .
              </>
            )}
          </p>
        </Card>

        <Card title="Your account">
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Name</dt>
              <dd className="text-foreground">{user?.name ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="text-foreground">{user?.email ?? '—'}</dd>
            </div>
          </dl>
          <Button variant="secondary" className="mt-6" onClick={() => signOut()}>
            Sign out
          </Button>
        </Card>
      </div>
    </div>
  )
}
