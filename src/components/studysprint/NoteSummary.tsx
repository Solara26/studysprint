/**
 * Gia actions for a room's shared notes — "Summarize with Gia" and
 * "Make flashcards from notes".
 *
 * Both send the current notes text into a real Gia chat with an
 * instruction to save the result (gia_save_note_summary /
 * gia_save_flashcards). Summaries are room-shared records, so they
 * appear here for everyone in the room; decks are the requesting
 * student's own and land in their Flashcards studio (this panel just
 * confirms when one arrives). The notes themselves are never modified.
 */

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Layers, NotebookText, Sparkles } from 'lucide-react'
import { useAuth, useQuery } from 'deepspace'
import type { FlashcardDeck, NoteSummary as NoteSummaryRecord } from '../../schemas/gia-schema'
import { flashcardsNotesPrompt, noteSummaryPrompt, parseStringArray } from '../../lib/gia'
import { useGiaSkillChat } from '../gia/useGiaSkillChat'
import GiaTranscript from '../gia/GiaTranscript'
import { Button } from '../ui'

const MIN_NOTES_CHARS = 40

export default function NoteSummary({
  roomId,
  subject,
  notesText,
}: {
  roomId: string
  subject: string
  notesText: string
}) {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const skill = useGiaSkillChat()

  const { records: summaries } = useQuery<NoteSummaryRecord>('note-summaries', {
    where: { roomId },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 10,
  })
  const { records: myDecks } = useQuery<FlashcardDeck>('flashcard-decks', {
    where: { userId: uid },
    limit: 30,
  })

  const [pendingSummary, setPendingSummary] = useState<number | null>(null)
  const [pendingDeck, setPendingDeck] = useState<number | null>(null)
  const [summaryMissed, setSummaryMissed] = useState(false)
  const [deckReady, setDeckReady] = useState(false)
  const summaryBaseline = useRef<Set<string>>(new Set())
  const deckBaseline = useRef<Set<string>>(new Set())
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([])

  const summariesRef = useRef(summaries)
  summariesRef.current = summaries
  const decksRef = useRef(myDecks)
  decksRef.current = myDecks

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const notesReady = notesText.trim().length >= MIN_NOTES_CHARS
  const busy = skill.isLoading || pendingSummary !== null || pendingDeck !== null

  function summarize() {
    summaryBaseline.current = new Set(summariesRef.current.map((s) => s.recordId))
    setSummaryMissed(false)
    setPendingSummary(Date.now())
    void skill.send(noteSummaryPrompt({ subject, roomId, notesText }))
  }

  function makeFlashcards() {
    deckBaseline.current = new Set(decksRef.current.map((d) => d.recordId))
    setDeckReady(false)
    setPendingDeck(Date.now())
    void skill.send(flashcardsNotesPrompt({ subject, roomId, notesText }))
  }

  // Adopt results as they sync in.
  useEffect(() => {
    if (pendingSummary !== null) {
      const fresh = summaries.find(
        (s) =>
          !summaryBaseline.current.has(s.recordId) &&
          (Date.parse(s.createdAt ?? '') || 0) >= pendingSummary - 10_000,
      )
      if (fresh) setPendingSummary(null)
    }
    if (pendingDeck !== null) {
      const fresh = myDecks.find(
        (d) =>
          d.data.roomId === roomId &&
          !deckBaseline.current.has(d.recordId) &&
          (Date.parse(d.createdAt ?? '') || 0) >= pendingDeck - 10_000,
      )
      if (fresh) {
        setPendingDeck(null)
        setDeckReady(true)
      }
    }
  }, [summaries, myDecks, pendingSummary, pendingDeck, roomId])

  // If Gia's turn ends without a summary appearing, say so honestly.
  useEffect(() => {
    if (pendingSummary === null || skill.isLoading) return
    const t = setTimeout(() => {
      setSummaryMissed(true)
      setPendingSummary(null)
    }, 5_000)
    timers.current.push(t)
    return () => clearTimeout(t)
  }, [pendingSummary, skill.isLoading])

  useEffect(() => {
    if (pendingDeck === null || skill.isLoading) return
    const t = setTimeout(() => setPendingDeck(null), 5_000)
    timers.current.push(t)
    return () => clearTimeout(t)
  }, [pendingDeck, skill.isLoading])

  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={summarize} disabled={!notesReady || busy}>
          <NotebookText className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {pendingSummary !== null ? 'Gia is summarising…' : 'Summarize with Gia'}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={makeFlashcards} disabled={!notesReady || busy}>
          <Layers className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {pendingDeck !== null ? 'Gia is making cards…' : 'Make flashcards from notes'}
        </Button>
        {!notesReady && (
          <span className="text-xs text-muted-foreground">
            Add a bit more to the notes and Gia can work with them.
          </span>
        )}
      </div>

      {summaryMissed && (
        <p className="text-xs text-destructive">
          Gia didn't save a summary that time — her reply is in the transcript below.
        </p>
      )}
      {deckReady && (
        <p className="text-xs text-secondary-foreground">
          Flashcards are ready — find the deck in your{' '}
          <Link to="/assistant" className="font-medium underline underline-offset-4">
            Gia hub
          </Link>
          .
        </p>
      )}
      {skill.error && (
        <p className="text-xs text-destructive">Gia couldn't be reached ({skill.error.message}).</p>
      )}

      {(pendingSummary !== null || pendingDeck !== null || summaryMissed) && (
        <details className="rounded-xl border border-border bg-background px-3 py-2">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
            <Sparkles className="mr-1 inline h-3 w-3" aria-hidden="true" />
            Gia's reply
          </summary>
          <div className="pt-2">
            <GiaTranscript
              chatId={skill.chatId}
              userId={uid}
              inFlight={skill.inFlight}
              isLoading={skill.isLoading}
              maxHeightClass="max-h-56"
            />
          </div>
        </details>
      )}

      {summaries.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Gia's summaries of these notes
          </h4>
          {summaries.map((record) => {
            const points = parseStringArray(record.data.keyPointsJson)
            return (
              <article key={record.recordId} className="rounded-xl border border-border bg-card p-3">
                <p className="text-sm font-medium text-foreground">{record.data.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{record.data.summary}</p>
                {points.length > 0 && (
                  <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-muted-foreground">
                    {points.map((point, i) => (
                      <li key={i}>{point}</li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-[11px] text-muted-foreground">
                  AI-generated summary — check it against the notes before your exam.
                </p>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
