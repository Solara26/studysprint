/**
 * Flashcards studio — Gia-generated decks with a flip-card study mode.
 *
 * Generation works like the Practice studio: a prompt goes into a real
 * Gia chat, Gia saves the deck with gia_save_flashcards, and the studio
 * watches `flashcard-decks` for it. Decks can also arrive from the room
 * notes panel ("Make flashcards from notes") — they land in the same
 * list, tagged with their source. Studying flips each card's `status`
 * between 'learning' and 'known' on the student's own records.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { Layers, RotateCcw, Shuffle, Sparkles, Trash2 } from 'lucide-react'
import { useAuth, useMutations, useQuery, type RecordData } from 'deepspace'
import type { Flashcard, FlashcardDeck } from '../../schemas/gia-schema'
import { SUBJECT_GROUPS } from '../../lib/subjects'
import { flashcardsTopicPrompt } from '../../lib/gia'
import { useGiaSkillChat } from './useGiaSkillChat'
import GiaTranscript from './GiaTranscript'
import { Button, Input, Label } from '../ui'

const SELECT_CLASS =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

export default function FlashcardStudio() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const skill = useGiaSkillChat()

  const { records: decks } = useQuery<FlashcardDeck>('flashcard-decks', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 30,
  })
  const { records: allCards } = useQuery<Flashcard>('flashcards', {
    where: { userId: uid },
    limit: 500,
  })
  const decksMut = useMutations<FlashcardDeck>('flashcard-decks')
  const cardsMut = useMutations<Flashcard>('flashcards')
  const decksRef = useRef(decks)
  decksRef.current = decks

  const [subject, setSubject] = useState('CSEC Mathematics')
  const [topic, setTopic] = useState('')
  const [count, setCount] = useState(10)

  const [genSince, setGenSince] = useState<number | null>(null)
  const [genFailed, setGenFailed] = useState(false)
  const baselineIds = useRef<Set<string>>(new Set())
  const streamEndTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [studyDeckId, setStudyDeckId] = useState<string | null>(null)
  const [order, setOrder] = useState<string[]>([])
  const [pos, setPos] = useState(0)
  const [flipped, setFlipped] = useState(false)

  const cardsByDeck = useMemo(() => {
    const map = new Map<string, Array<RecordData<Flashcard>>>()
    for (const card of allCards) {
      const list = map.get(card.data.deckId) ?? []
      list.push(card)
      map.set(card.data.deckId, list)
    }
    return map
  }, [allCards])

  const studyDeck = decks.find((d) => d.recordId === studyDeckId) ?? null
  const studyCards = useMemo(() => {
    if (!studyDeckId) return []
    const byId = new Map((cardsByDeck.get(studyDeckId) ?? []).map((c) => [c.recordId, c]))
    return order.map((id) => byId.get(id)).filter((c): c is RecordData<Flashcard> => Boolean(c))
  }, [cardsByDeck, studyDeckId, order])
  const currentCard = studyCards[pos] ?? null
  const knownCount = studyCards.filter((c) => c.data.status === 'known').length

  function openDeck(deckId: string, shuffle = false) {
    const cards = cardsByDeck.get(deckId) ?? []
    const ids = cards.map((c) => c.recordId)
    if (shuffle) {
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[ids[i], ids[j]] = [ids[j], ids[i]]
      }
    }
    setStudyDeckId(deckId)
    setOrder(ids)
    setPos(0)
    setFlipped(false)
  }

  function generate() {
    baselineIds.current = new Set(decksRef.current.map((d) => d.recordId))
    setGenFailed(false)
    setGenSince(Date.now())
    void skill.send(
      flashcardsTopicPrompt({
        subject,
        topic: topic.trim() || 'General revision',
        count,
      }),
    )
  }

  useEffect(() => {
    if (genSince === null) return
    const fresh = decks.find(
      (d) =>
        !baselineIds.current.has(d.recordId) &&
        (Date.parse(d.createdAt ?? '') || 0) >= genSince - 10_000,
    )
    if (fresh) {
      setGenSince(null)
      setGenFailed(false)
      // Cards stream in just after the deck — open it once they land.
      setStudyDeckId(fresh.recordId)
      setOrder([])
      setPos(0)
      setFlipped(false)
    }
  }, [decks, genSince])

  // When a freshly opened deck's cards arrive, seed the study order.
  useEffect(() => {
    if (!studyDeckId || order.length > 0) return
    const cards = cardsByDeck.get(studyDeckId) ?? []
    if (cards.length > 0) setOrder(cards.map((c) => c.recordId))
  }, [cardsByDeck, studyDeckId, order.length])

  useEffect(() => {
    if (genSince === null || skill.isLoading) return
    streamEndTimer.current = setTimeout(() => setGenFailed(true), 5_000)
    return () => {
      if (streamEndTimer.current) clearTimeout(streamEndTimer.current)
    }
  }, [genSince, skill.isLoading])

  async function markCard(card: RecordData<Flashcard>, status: 'known' | 'learning') {
    try {
      await cardsMut.put(card.recordId, { ...card.data, status })
    } catch {
      // The flip still advances; sync will reconcile the status.
    }
    setFlipped(false)
    setPos((p) => Math.min(p + 1, Math.max(0, studyCards.length - 1)))
  }

  async function resetDeck(deckId: string) {
    const cards = cardsByDeck.get(deckId) ?? []
    for (const card of cards) {
      if (card.data.status !== 'learning') {
        try {
          await cardsMut.put(card.recordId, { ...card.data, status: 'learning' })
        } catch {
          // Keep going — remaining cards still reset.
        }
      }
    }
    setPos(0)
    setFlipped(false)
  }

  async function deleteDeck(deck: RecordData<FlashcardDeck>) {
    const cards = cardsByDeck.get(deck.recordId) ?? []
    for (const card of cards) {
      try {
        await cardsMut.remove(card.recordId)
      } catch {
        // Continue deleting the rest.
      }
    }
    try {
      await decksMut.remove(deck.recordId)
    } catch {
      // Already gone or refused — the list syncs either way.
    }
    if (studyDeckId === deck.recordId) setStudyDeckId(null)
  }

  if (studyDeck) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-medium text-foreground">{studyDeck.data.title}</p>
            <p className="text-sm text-muted-foreground">
              {studyDeck.data.subject} · {knownCount} of {studyCards.length} known
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => openDeck(studyDeck.recordId, true)}>
              <Shuffle className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Shuffle
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => void resetDeck(studyDeck.recordId)}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Reset
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setStudyDeckId(null)}>
              All decks
            </Button>
          </div>
        </div>

        {currentCard ? (
          <>
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              aria-pressed={flipped}
              aria-label={flipped ? 'Show the front of the card' : 'Flip the card to see the answer'}
              className="flex min-h-56 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-6 text-center shadow-sm transition-colors hover:bg-accent/40"
            >
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {flipped ? 'Answer' : `Card ${pos + 1} of ${studyCards.length} — tap to flip`}
              </span>
              <span className="text-lg font-medium leading-relaxed text-foreground">
                {flipped ? currentCard.data.back : currentCard.data.front}
              </span>
              <span className="text-xs text-muted-foreground">
                {currentCard.data.status === 'known' ? 'Marked as known' : 'Still learning'}
              </span>
            </button>
            {flipped ? (
              <div className="flex justify-center gap-2">
                <Button type="button" variant="outline" onClick={() => void markCard(currentCard, 'learning')}>
                  Still learning
                </Button>
                <Button type="button" onClick={() => void markCard(currentCard, 'known')}>
                  Got it ✓
                </Button>
              </div>
            ) : (
              <div className="flex justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={pos === 0}
                  onClick={() => {
                    setPos((p) => Math.max(0, p - 1))
                    setFlipped(false)
                  }}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pos >= studyCards.length - 1}
                  onClick={() => {
                    setPos((p) => Math.min(studyCards.length - 1, p + 1))
                    setFlipped(false)
                  }}
                >
                  Next
                </Button>
              </div>
            )}
            {pos >= studyCards.length - 1 && flipped && knownCount === studyCards.length && (
              <p className="text-center text-sm font-medium text-secondary-foreground">
                Deck complete — every card known. 🎉
              </p>
            )}
          </>
        ) : (
          <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            This deck's cards are still arriving — give it a second.
          </p>
        )}
      </div>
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
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="cards-subject">Subject</Label>
            <select
              id="cards-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className={SELECT_CLASS}
            >
              {SUBJECT_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.subjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cards-topic">Topic</Label>
            <Input
              id="cards-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Cell structure"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cards-count">Cards</Label>
            <select
              id="cards-count"
              value={count}
              onChange={(e) => setCount(parseInt(e.target.value, 10))}
              className={SELECT_CLASS}
            >
              {[6, 10, 15, 20].map((n) => (
                <option key={n} value={n}>
                  About {n} cards
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={genSince !== null || skill.isLoading}>
            <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {genSince !== null ? 'Gia is making your deck…' : 'Generate with Gia'}
          </Button>
          {genFailed && (
            <p className="text-sm text-destructive">
              Gia didn't save a deck that time — check her reply below, then try again.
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

      <div>
        <h3 className="text-sm font-semibold text-foreground">Your decks</h3>
        {decks.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">
            No decks yet — generate one above, or make one from a study room's shared notes.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {decks.map((deck) => {
              const cards = cardsByDeck.get(deck.recordId) ?? []
              const known = cards.filter((c) => c.data.status === 'known').length
              return (
                <li
                  key={deck.recordId}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3"
                >
                  <Layers className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{deck.data.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {deck.data.subject} · {cards.length} card{cards.length === 1 ? '' : 's'} · {known} known
                      {deck.data.source === 'notes' ? ' · made from room notes' : ''}
                    </p>
                  </div>
                  <Button type="button" size="sm" onClick={() => openDeck(deck.recordId)}>
                    Study
                  </Button>
                  <button
                    type="button"
                    aria-label={`Delete deck ${deck.data.title}`}
                    onClick={() => void deleteDeck(deck)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
