/**
 * StudySprint landing page — a STATIC page (no providers, prerendered).
 * The live app (sign-in, rooms, chat) sits behind the links below.
 *
 * Phase 1 redesign: brand theme tokens throughout (no hardcoded palette,
 * so the page follows light/dark like the rest of the app), Gia mascot,
 * exam-category cards, a date-rotating daily challenge, live room
 * previews (client island — real records), and starter rooms.
 *
 * Prerender rule: nothing date-, random-, or window-dependent may render
 * here — the daily challenge and live rooms fill in after mount.
 */

import { Link } from 'react-router-dom'
import { ArrowRight, NotebookPen, Sparkles, Timer } from 'lucide-react'
import { Seo } from '../components/Seo'
import { seo } from '../seo'
import { EXAMPLE_ROOMS, SUBJECT_GROUPS } from '../lib/subjects'
import GiaMascot from '../components/brand/GiaMascot'
import DailyChallengeCard from '../components/landing/DailyChallengeCard'
import LiveRooms from '../components/landing/LiveRooms'

const ALL_SUBJECTS = SUBJECT_GROUPS.flatMap((g) => g.subjects)
const EXAM_CARDS = [
  {
    id: 'regents',
    title: 'New York Regents',
    blurb: 'Diploma exams across New York State — from Algebra I to Living Environment.',
    subjects: ALL_SUBJECTS.filter((s) => s.startsWith('Regents')),
    chipClass: 'bg-secondary text-secondary-foreground',
  },
  {
    id: 'csec',
    title: 'CSEC (Caribbean)',
    blurb: 'CXC secondary exams — Mathematics, English A, sciences and more.',
    subjects: ALL_SUBJECTS.filter((s) => s.startsWith('CSEC')),
    chipClass: 'bg-accent text-accent-foreground',
  },
  {
    id: 'cape',
    title: 'CAPE (Caribbean)',
    blurb: 'Advanced proficiency for sixth form — Biology, Pure Maths, Communication Studies.',
    subjects: ALL_SUBJECTS.filter((s) => s.startsWith('CAPE')),
    chipClass: 'bg-muted text-muted-foreground',
  },
]

const FEATURES = [
  {
    icon: Timer,
    title: '25-minute sprints',
    body: 'One timer for the whole room. Set a goal, start the sprint, and feel the whole group focus with you.',
  },
  {
    icon: NotebookPen,
    title: 'One notebook, every brain',
    body: 'Shared notes sync live as you type — the formulas and tricks your room collects stay for everyone.',
  },
  {
    icon: Sparkles,
    title: 'Gia, AI study buddy',
    body: 'Step-by-step explanations, practice quizzes and revision plans, in every room, any hour.',
  },
]

export default function Landing() {
  return (
    <>
      <Seo {...seo} path="/" />
      <div data-testid="static-landing" className="min-h-screen bg-background text-foreground">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
          <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <GiaMascot size={34} variant="face" />
            StudySprint
          </span>
          <div className="flex items-center gap-2">
            <Link
              to="/home"
              className="inline-flex items-center rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
            <Link
              to="/rooms"
              className="inline-flex items-center rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Enter the app
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-6">
          <section className="py-12 text-center sm:py-16">
            <div className="flex justify-center">
              <GiaMascot size={150} animated />
            </div>
            <p className="mb-3 mt-6 text-sm font-semibold uppercase tracking-widest text-primary">
              Regents · CSEC · CAPE
            </p>
            <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
              Don't study alone. <span className="text-primary">Sprint together.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl leading-relaxed text-muted-foreground">
              StudySprint puts you in a live room with students revising the same
              exam: real-time chat, shared notes you build together, a 25-minute
              focus sprint timer, and Gia — an AI study buddy who never sleeps.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/rooms"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Find your study room
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                to="/home"
                className="inline-flex items-center rounded-full border border-input bg-card px-6 py-3 text-sm font-medium transition-colors hover:bg-accent"
              >
                Create a free account
              </Link>
            </div>
          </section>

          <section className="grid gap-4 pb-14 lg:grid-cols-2">
            <LiveRooms />
            <DailyChallengeCard />
          </section>

          <section aria-label="Exam categories" className="grid gap-4 pb-14 md:grid-cols-3">
            {EXAM_CARDS.map((card) => (
              <div
                key={card.id}
                className="flex flex-col rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
              >
                <h2 className="font-semibold">{card.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{card.blurb}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {card.subjects.slice(0, 7).map((s) => (
                    <span
                      key={s}
                      className={`rounded-full px-3 py-1 text-xs font-medium ${card.chipClass}`}
                    >
                      {s.replace(/^(Regents|CSEC|CAPE)\s+/, '')}
                    </span>
                  ))}
                  {card.subjects.length > 7 && (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                      +{card.subjects.length - 7} more
                    </span>
                  )}
                </div>
                <div className="mt-auto flex flex-wrap gap-x-5 gap-y-1 pt-5">
                  <Link
                    to="/rooms"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline"
                  >
                    Browse {card.title} rooms
                  </Link>
                  <Link
                    to="/academy"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline"
                  >
                    Explore the Examination Academy
                  </Link>
                </div>
              </div>
            ))}
          </section>

          <section className="grid gap-4 pb-14 sm:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                  <f.icon className="h-5 w-5" aria-hidden />
                </span>
                <h2 className="mt-3 font-semibold">{f.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </div>
            ))}
          </section>

          <section aria-label="Starter rooms" className="pb-16">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="text-lg font-semibold">Starter rooms</h2>
              <p className="text-sm text-muted-foreground">
                Open any of these in the lobby with one click
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {EXAMPLE_ROOMS.map((room) => (
                <li
                  key={room.name}
                  className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"
                >
                  <h3 className="font-semibold leading-snug">{room.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {room.subject} · {room.topic}
                  </p>
                  <Link
                    to="/rooms"
                    className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-primary underline"
                  >
                    Start this room
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
            Made with care for students everywhere. You've got this — one sprint at a time.
            <div className="mt-3">
              <a
                href="https://islandexamgenius.org"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[hsl(var(--accent))] hover:underline"
              >
                🧠 Need past papers & AI tutoring? Try Island Exam Genius →
              </a>
            </div>
          </footer>
        </main>
      </div>
    </>
  )
}
