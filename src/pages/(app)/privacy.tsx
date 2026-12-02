/**
 * Privacy & Safety — a plain-language page for students and parents.
 *
 * Deliberately written without legal jargon, and deliberately honest:
 * everything stated here matches the collection permissions in
 * src/schemas/ and the behaviour of the features as built. If a
 * feature changes what it shares, this page must change with it.
 * Reachable without signing in (it lives outside the (protected)
 * group) so a parent can read it before their child joins.
 */

import { Link } from 'react-router-dom'
import GiaMascot from '../../components/brand/GiaMascot'

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  )
}

export default function PrivacyPage() {
  return (
    <div className="min-h-full text-foreground">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <header className="flex items-start gap-4">
          <GiaMascot size={64} variant="face" className="hidden shrink-0 sm:block" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Privacy &amp; safety</h1>
            <p className="mt-1 leading-relaxed text-muted-foreground">
              The short version, in plain language — for students, parents, and
              teachers. StudySprint is a study app, not a social network, and it
              is built to collect as little as possible.
            </p>
          </div>
        </header>

        <div className="mt-8 space-y-4">
          <Section title="What StudySprint stores">
            <p>
              <strong className="text-foreground">Your account:</strong> the name
              and email from your sign-in. That's how the app knows the study
              rooms and records belong to you.
            </p>
            <p>
              <strong className="text-foreground">Your study profile (only if you
              create one):</strong> a display name you choose, your exam track
              (Regents, CSEC, or CAPE), your exam date, and — only if you type
              one — a general region like "Queens, New York". Your profile is
              private: other students cannot read it.
            </p>
            <p>
              <strong className="text-foreground">Your study records:</strong>{' '}
              XP, streaks, study minutes, practice answers and scores,
              flashcards, study plans, and syllabus checkmarks. These are yours —
              other students cannot read them.
            </p>
            <p>
              <strong className="text-foreground">What you post in a room:</strong>{' '}
              chat messages, shared notes, whiteboard drawings, and poll votes
              are visible to the other students in that room — that's what makes
              them shared study tools. Please don't post personal information
              (phone numbers, addresses, passwords) in a room.
            </p>
            <p>
              <strong className="text-foreground">Chats with Gia:</strong> your
              conversations with the AI study buddy are stored in your account so
              you can pick them up later. Gia's answers are AI-generated study
              help, not official exam material.
            </p>
          </Section>

          <Section title="What other students can see — and what they can't">
            <p>
              By default, almost nothing. Other students see your display name
              and avatar in rooms you join together, and whatever you post there.
            </p>
            <p>
              <strong className="text-foreground">The weekly leaderboard is OFF
              unless you turn it on</strong> in Settings. If you turn it on, the
              board shows only your display name, your avatar, and this week's
              XP and study minutes. Turning it off removes you from the board.
            </p>
            <p>
              <strong className="text-foreground">The Global Study Relay</strong>{' '}
              only counts you if you pick a region in Settings (Caribbean, New
              York, or Other — never an exact location). Your display name and
              study minutes then count toward your region's weekly total.
            </p>
            <p>
              StudySprint never collects your precise location, your contacts,
              or anything else from your device, and it does not sell data or
              show ads.
            </p>
          </Section>

          <Section title="Reporting and blocking">
            <p>
              Every chat message has a <strong className="text-foreground">•••</strong>{' '}
              menu. From there you can:
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong className="text-foreground">Delete</strong> your own
                messages.
              </li>
              <li>
                <strong className="text-foreground">Report</strong> a message
                that is mean, unsafe, or spam. The report — including a copy of
                the message, saved exactly as written — goes to the app's
                admin, an adult moderator, who reviews it and can remove the
                message for everyone.
              </li>
              <li>
                <strong className="text-foreground">Block</strong> a student.
                Their messages disappear for you right away, and if they host a
                private room, the block works both ways there too. Nobody is
                told that you blocked them. You can unblock in Settings at any
                time.
              </li>
            </ul>
            <p>
              Room hosts can also remove messages in their own rooms. If
              something ever makes you feel unsafe, tell a parent, teacher, or
              another trusted adult as well — reporting in the app is one step,
              not the only one.
            </p>
          </Section>

          <Section title="Your controls">
            <p>
              In <Link to="/settings" className="font-medium text-primary underline">Settings</Link>{' '}
              you can change your display name, exam track and date, pick or
              clear your relay region, turn the leaderboard on or off, and see
              and undo your blocks. New accounts start with the leaderboard off
              and no region chosen.
            </p>
            <p>
              Parents and teachers: if you have a question about your child's
              data, or want it removed, contact the app's admin through the
              school or teacher who invited your child to StudySprint.
            </p>
          </Section>
        </div>
      </div>
    </div>
  )
}
