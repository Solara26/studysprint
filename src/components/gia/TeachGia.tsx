/**
 * Teach Gia — the student teaches, Gia learns (and quietly assesses).
 *
 * The student picks a topic and explains it in a Gia chat framed as a
 * teach-back: Gia's persona makes her a curious student who asks
 * follow-ups and surfaces misconceptions as questions. When the student
 * says they're done, Gia gives rubric feedback and saves it with
 * gia_save_teach_session; this page watches `teach-sessions` for the
 * score, shows it, and awards the teach-back XP once (refId-guarded).
 */

import { useEffect, useRef, useState } from 'react'
import { GraduationCap, Sparkles } from 'lucide-react'
import { useAuth, useQuery, type RecordData } from 'deepspace'
import type { TeachSession } from '../../schemas/gia-schema'
import { SUBJECT_GROUPS } from '../../lib/subjects'
import { TEACH_FINISH_PROMPT, XP_FOR_TEACH_SESSION, teachAnnouncement } from '../../lib/gia'
import { useGiaSkillChat } from './useGiaSkillChat'
import { useAwardXp } from './useAwardXp'
import GiaTranscript from './GiaTranscript'
import { Button, Input, Label } from '../ui'

const SELECT_CLASS =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

export default function TeachGia() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const skill = useGiaSkillChat()
  const { awardXp } = useAwardXp()

  const { records: sessions } = useQuery<TeachSession>('teach-sessions', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 20,
  })

  const [subject, setSubject] = useState('CSEC Mathematics')
  const [topic, setTopic] = useState('')
  const [phase, setPhase] = useState<'setup' | 'teaching' | 'scoring'>('setup')
  const [reply, setReply] = useState('')
  const [result, setResult] = useState<RecordData<TeachSession> | null>(null)
  const baselineIds = useRef<Set<string>>(new Set())
  const startedAt = useRef(0)
  const activeTopic = useRef('')

  function start() {
    const cleanTopic = topic.trim()
    if (!cleanTopic) return
    baselineIds.current = new Set(sessions.map((s) => s.recordId))
    startedAt.current = Date.now()
    activeTopic.current = cleanTopic
    setResult(null)
    setPhase('teaching')
    void skill.send(teachAnnouncement({ subject, topic: cleanTopic }))
  }

  function sendReply() {
    const text = reply.trim()
    if (!text || skill.isLoading) return
    setReply('')
    void skill.send(text)
  }

  function finish() {
    setPhase('scoring')
    void skill.send(TEACH_FINISH_PROMPT)
  }

  // Adopt Gia's saved score when it lands; award the XP exactly once.
  useEffect(() => {
    if (phase !== 'scoring' || result) return
    const fresh = sessions.find(
      (s) =>
        !baselineIds.current.has(s.recordId) &&
        (Date.parse(s.createdAt ?? '') || 0) >= startedAt.current - 10_000,
    )
    if (fresh) {
      setResult(fresh)
      setPhase('setup')
      void awardXp({
        xp: XP_FOR_TEACH_SESSION,
        kind: 'teach',
        label: `Taught Gia about ${fresh.data.topic} (${fresh.data.subject}) — scored ${fresh.data.score}/10`,
        refId: `teach:${fresh.recordId}`,
      })
    }
  }, [sessions, phase, result, awardXp])

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <GraduationCap className="h-4 w-4" aria-hidden="true" /> How Teach Gia works
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Explaining a topic out loud is one of the fastest ways to find the gaps in your own understanding.
          Pick a topic, teach it to Gia in your own words, and answer her questions. When you're done, she'll
          score your explanation and flag anything to revisit. A saved teach-back earns {XP_FOR_TEACH_SESSION} XP.
        </p>
      </div>

      {phase === 'setup' && (
        <form
          className="space-y-3 rounded-2xl border border-border bg-card p-4"
          onSubmit={(e) => {
            e.preventDefault()
            start()
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="teach-subject">Subject</Label>
              <select
                id="teach-subject"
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
              <Label htmlFor="teach-topic">Topic you'll teach</Label>
              <Input
                id="teach-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Photosynthesis"
              />
            </div>
          </div>
          <Button type="submit" disabled={!topic.trim() || skill.isLoading}>
            <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" /> Start teaching
          </Button>
        </form>
      )}

      {(phase === 'teaching' || phase === 'scoring') && (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-medium text-foreground">
            You're teaching: {activeTopic.current} <span className="font-normal text-muted-foreground">· {subject}</span>
          </p>
          <GiaTranscript
            chatId={skill.chatId}
            userId={uid}
            inFlight={skill.inFlight}
            isLoading={skill.isLoading}
            emptyText="Gia is getting her notebook ready…"
            maxHeightClass="max-h-96"
          />
          {skill.error && (
            <p className="text-sm text-destructive">Gia couldn't be reached ({skill.error.message}).</p>
          )}
          <div className="flex gap-2">
            <Input
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  sendReply()
                }
              }}
              placeholder="Explain in your own words — or answer Gia's question…"
              aria-label="Your explanation"
              disabled={phase === 'scoring'}
            />
            <Button type="button" onClick={sendReply} disabled={!reply.trim() || skill.isLoading || phase === 'scoring'}>
              Send
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={finish} disabled={skill.isLoading || phase === 'scoring'}>
              {phase === 'scoring' ? 'Gia is scoring…' : "I'm done — score my explanation"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPhase('setup')}
              disabled={phase === 'scoring'}
            >
              Abandon this teach-back
            </Button>
          </div>
          {phase === 'scoring' && (
            <p className="text-sm text-muted-foreground">
              Waiting for Gia to save your score — it will appear below as soon as it lands.
            </p>
          )}
        </div>
      )}

      {result && (
        <div className="rounded-2xl border border-secondary bg-secondary/15 p-4">
          <p className="text-sm font-semibold text-foreground">
            Teach-back saved: {result.data.topic} — {result.data.score}/10 · +{XP_FOR_TEACH_SESSION} XP
          </p>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
            {result.data.feedback}
          </p>
        </div>
      )}

      {sessions.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Teach-backs done', value: String(sessions.length) },
            {
              label: 'Best score',
              value: `${Math.max(...sessions.map((s) => s.data.score || 0))}/10`,
            },
            {
              label: 'Average score',
              value: `${(sessions.reduce((sum, s) => sum + (s.data.score || 0), 0) / sessions.length).toFixed(1)}/10`,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-border bg-card px-4 py-3 text-center"
            >
              <p className="text-xl font-bold tabular-nums text-foreground">{stat.value}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-foreground">Your past teach-backs</h3>
        {sessions.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">None yet — your first one could be today.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {sessions.map((s) => (
              <li key={s.recordId} className="rounded-2xl border border-border bg-card px-4 py-3">
                <p className="text-sm font-medium text-foreground">
                  {s.data.topic} <span className="font-normal text-muted-foreground">· {s.data.subject}</span>
                  <span className="float-right font-semibold">{s.data.score}/10</span>
                </p>
                <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{s.data.feedback}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
