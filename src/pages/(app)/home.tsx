/**
 * Student dashboard (/home) — Phase 1 rebuild.
 *
 * Personalized from the student's real records: greeting + exam
 * countdown (profiles), XP / level / streak / daily goal (progress),
 * recommended rooms on their exam track (study-rooms), recent activity
 * and weekly minutes (activity). A student with no profile yet gets the
 * setup card; every other block shows an honest empty state — nothing
 * here is seeded or faked.
 */

import { Link } from 'react-router-dom'
import { useAuth, useAuthProfileReady, useQuery } from 'deepspace'
import { ArrowRight, CalendarClock } from 'lucide-react'
import type { StudentProfile } from '../../schemas/profiles-schema'
import type { StudentProgress } from '../../schemas/progress-schema'
import type { ActivityEvent } from '../../schemas/activity-schema'
import type { StudyRoom } from '../../schemas/study-rooms-schema'
import { daysBetween, todayISO } from '../../lib/rooms'
import GiaMascot from '../../components/brand/GiaMascot'
import ProfileSetupCard from '../../components/dashboard/ProfileSetupCard'
import ProgressCard from '../../components/dashboard/ProgressCard'
import WeeklyProgress from '../../components/dashboard/WeeklyProgress'
import ActivityFeed from '../../components/dashboard/ActivityFeed'
import RecommendedRooms from '../../components/dashboard/RecommendedRooms'
import ReadinessCard from '../../components/academy/ReadinessCard'
import DailyChallengePanel from '../../components/gamification/DailyChallengePanel'
import BadgesCard from '../../components/gamification/BadgesCard'
import AvatarCard from '../../components/gamification/AvatarCard'
import { useBadgeEngine } from '../../components/gamification/useAwardBadge'
import { useStandingsSync } from '../../components/gamification/useStandingsSync'

function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function Home() {
  const { userId } = useAuth()
  const { user, isSignedIn } = useAuthProfileReady({ requireUser: true })
  const uid = userId ?? '__none__'

  const { records: profiles, status: profileStatus } = useQuery<StudentProfile>(
    'profiles',
    { where: { userId: uid } },
  )
  const { records: progressRows } = useQuery<StudentProgress>('progress', {
    where: { userId: uid },
  })
  const { records: activity } = useQuery<ActivityEvent>('activity', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 40,
  })
  const { records: rooms } = useQuery<StudyRoom>('study-rooms', {
    orderBy: 'createdAt',
  })
  // Phase 5: award any badges the student's records have earned, and
  // keep their weekly leaderboard row fresh while they're opted in.
  const { myBadges } = useBadgeEngine()
  useStandingsSync()

  if (!isSignedIn) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-[var(--shadow-card)]">
          <div className="flex justify-center">
            <GiaMascot size={96} animated />
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">
            Welcome to StudySprint
          </h1>
          <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">
            Live study rooms for Regents, CSEC and CAPE students — shared
            notes, 25-minute focus sprints, and Gia, your AI study buddy.
          </p>
          <p className="mt-5 text-sm text-muted-foreground">
            Use <strong className="text-foreground">Sign in</strong> (top
            right) to create your free account — it takes under a minute.
            Your dashboard, XP and streaks live here once you're in.
          </p>
          <Link
            to="/rooms"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Browse study rooms
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    )
  }

  const profileRecord = profiles[0] ?? null
  const profile = profileRecord?.data ?? null
  const progress = progressRows[0]?.data ?? null
  const name = profile?.displayName?.trim() || user?.name || 'there'
  const firstName = name.split(' ')[0]
  const today = todayISO()
  const todayMinutes = activity
    .filter((a) => a.createdAt.slice(0, 10) === today)
    .reduce((sum, a) => sum + (a.data.minutes || 0), 0)
  const daysLeft = profile?.examDate ? daysBetween(today, profile.examDate) : null

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {greetingForHour(new Date().getHours())}, {firstName}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {profile
              ? `You're on the ${profile.examTrack} track${profile.region ? ` · studying from ${profile.region}` : ''}. One sprint at a time.`
              : 'Your study home base — rooms, streaks, and Gia are all here.'}
          </p>
        </div>
        {profile?.examDate && daysLeft !== null && (
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-[var(--shadow-card)]">
            <CalendarClock className="h-8 w-8 text-primary" aria-hidden />
            <div>
              <p className="text-xl font-bold leading-none tabular-nums">
                {daysLeft > 0
                  ? `${daysLeft} day${daysLeft === 1 ? '' : 's'}`
                  : daysLeft === 0
                    ? "Today's the day"
                    : 'Date passed'}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {daysLeft >= 0
                  ? `until your ${profile.examTrack} exam · ${profile.examDate}`
                  : 'Set a new exam date in Settings'}
              </p>
            </div>
          </div>
        )}
      </header>

      {!profile && profileStatus === 'loading' && (
        <p className="text-sm text-muted-foreground">Loading your dashboard…</p>
      )}
      {!profile && profileStatus === 'ready' && (
        <ProfileSetupCard userId={uid} defaultName={user?.name ?? ''} />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <ProgressCard progress={progress} todayMinutes={todayMinutes} />
        <WeeklyProgress activity={activity} />
      </div>

      <ReadinessCard userId={uid} examTrack={profile?.examTrack ?? ''} />

      <RecommendedRooms rooms={rooms} examTrack={profile?.examTrack ?? ''} />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <ActivityFeed activity={activity} />
        <DailyChallengePanel />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <BadgesCard badges={myBadges} />
        {profileRecord ? (
          <AvatarCard profile={profileRecord} />
        ) : (
          <section
            aria-label="Your avatar"
            className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
          >
            <h2 className="font-semibold">Your avatar</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Finish your profile above and you'll be able to build the avatar
              that represents you in rooms, battles and the leaderboard.
            </p>
          </section>
        )}
      </div>

      <nav aria-label="Quick access" className="grid gap-4 pb-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/rooms"
          className="rounded-3xl border border-border bg-card p-5 font-medium shadow-[var(--shadow-card)] transition-colors hover:bg-accent"
        >
          Find a study room
          <span className="mt-1 block text-sm font-normal text-muted-foreground">
            Join a live room or open your own
          </span>
        </Link>
        <Link
          to="/assistant"
          className="rounded-3xl border border-border bg-card p-5 font-medium shadow-[var(--shadow-card)] transition-colors hover:bg-accent"
        >
          Ask Gia
          <span className="mt-1 block text-sm font-normal text-muted-foreground">
            Explanations, quizzes and revision plans
          </span>
        </Link>
        <Link
          to="/academy"
          className="rounded-3xl border border-border bg-card p-5 font-medium shadow-[var(--shadow-card)] transition-colors hover:bg-accent"
        >
          Examination Academy
          <span className="mt-1 block text-sm font-normal text-muted-foreground">
            Syllabus checklists, timed assessments and analytics
          </span>
        </Link>
        <Link
          to="/leaderboard"
          className="rounded-3xl border border-border bg-card p-5 font-medium shadow-[var(--shadow-card)] transition-colors hover:bg-accent"
        >
          Weekly leaderboard
          <span className="mt-1 block text-sm font-normal text-muted-foreground">
            This week's XP race — opt in to appear
          </span>
        </Link>
        <Link
          to="/relay"
          className="rounded-3xl border border-border bg-card p-5 font-medium shadow-[var(--shadow-card)] transition-colors hover:bg-accent"
        >
          Global Study Relay
          <span className="mt-1 block text-sm font-normal text-muted-foreground">
            Your minutes push a worldwide team goal
          </span>
        </Link>
        <Link
          to="/settings"
          className="rounded-3xl border border-border bg-card p-5 font-medium shadow-[var(--shadow-card)] transition-colors hover:bg-accent"
        >
          Settings
          <span className="mt-1 block text-sm font-normal text-muted-foreground">
            Profile, exam date and preferences
          </span>
        </Link>
      </nav>
    </div>
  )
}
