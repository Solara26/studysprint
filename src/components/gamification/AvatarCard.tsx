/**
 * Dashboard avatar card — shows the student's avatar big, with the
 * editor one tap away. Saving writes profiles.avatarConfig (the
 * student's own record); the avatar then shows up in room presence,
 * on the leaderboard and in Brain Battle from their snapshots.
 */

import { useState } from 'react'
import { useMutations, type RecordData } from 'deepspace'
import type { StudentProfile } from '../../schemas/profiles-schema'
import { parseAvatarConfig, stringifyAvatarConfig, type AvatarConfig } from '../../lib/avatar'
import AvatarView from './AvatarView'
import AvatarEditor from './AvatarEditor'
import { Button } from '../ui'

export default function AvatarCard({ profile }: { profile: RecordData<StudentProfile> }) {
  const saved = parseAvatarConfig(profile.data.avatarConfig)
  const [draft, setDraft] = useState<AvatarConfig | null>(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const { put } = useMutations<StudentProfile>('profiles')

  const current = draft ?? saved
  const dirty = draft !== null && stringifyAvatarConfig(draft) !== (profile.data.avatarConfig ?? '')

  async function save() {
    if (!draft) return
    setSaving(true)
    try {
      await put(profile.recordId, { avatarConfig: stringifyAvatarConfig(draft) })
      setEditing(false)
      setDraft(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section
      aria-label="Your avatar"
      className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <h2 className="flex items-center gap-2 font-semibold">
        <AvatarView config={saved} size={32} />
        Your avatar
        {!editing && (
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() => {
              setDraft(saved)
              setEditing(true)
            }}
          >
            Customize
          </Button>
        )}
      </h2>
      {editing ? (
        <div className="mt-4 space-y-4">
          <AvatarEditor config={current} onChange={setDraft} />
          <div className="flex gap-2">
            <Button onClick={() => void save()} disabled={!dirty || saving}>
              {saving ? 'Saving…' : 'Save avatar'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setEditing(false)
                setDraft(null)
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          This is how you show up in study rooms, on the weekly leaderboard and in
          Brain Battle. Make it yours — skin tone, hair, a hat, your colours.
        </p>
      )}
    </section>
  )
}
