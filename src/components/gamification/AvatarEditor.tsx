/**
 * Avatar editor — pick skin tone, hair, accessory/hat, outfit colour
 * and background, with a live preview. Purely presentational: the
 * parent owns the config and persists it (profiles.avatarConfig).
 */

import {
  ACCESSORIES,
  AVATAR_BGS,
  HAIR_STYLES,
  OUTFIT_COLORS,
  SKIN_TONES,
  type AvatarConfig,
} from '../../lib/avatar'
import AvatarView from './AvatarView'

const ACCESSORY_LABELS: Record<string, string> = {
  none: 'None',
  glasses: 'Glasses',
  headphones: 'Headphones',
  cap: 'Cap',
  star: 'Star clip',
}

const HAIR_LABELS: Record<string, string> = {
  short: 'Short',
  curly: 'Curly',
  puffs: 'Puffs',
  long: 'Long',
  none: 'Bald',
}

function SwatchRow({
  label,
  options,
  value,
  onPick,
  renderLabel,
}: {
  label: string
  options: readonly string[]
  value: string
  onPick: (v: string) => void
  renderLabel?: (v: string) => string
}) {
  const isColor = options.every((o) => o.startsWith('#'))
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map((option) =>
          isColor ? (
            <button
              key={option}
              type="button"
              aria-label={`${label}: ${option}`}
              aria-pressed={value === option}
              onClick={() => onPick(option)}
              className={`h-7 w-7 rounded-full border-2 transition-transform ${
                value === option ? 'scale-110 border-primary' : 'border-border'
              }`}
              style={{ backgroundColor: option }}
            />
          ) : (
            <button
              key={option}
              type="button"
              aria-pressed={value === option}
              onClick={() => onPick(option)}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                value === option
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input bg-background hover:bg-accent'
              }`}
            >
              {renderLabel ? renderLabel(option) : option}
            </button>
          ),
        )}
      </div>
    </div>
  )
}

export default function AvatarEditor({
  config,
  onChange,
}: {
  config: AvatarConfig
  onChange: (next: AvatarConfig) => void
}) {
  const set = (patch: Partial<AvatarConfig>) => onChange({ ...config, ...patch })
  return (
    <div className="flex flex-wrap gap-5">
      <div className="flex flex-col items-center gap-2">
        <AvatarView config={config} size={112} />
        <p className="text-xs text-muted-foreground">Live preview</p>
      </div>
      <div className="min-w-56 flex-1 space-y-3">
        <SwatchRow label="Skin tone" options={SKIN_TONES} value={config.skin} onPick={(v) => set({ skin: v })} />
        <SwatchRow
          label="Hair"
          options={HAIR_STYLES}
          value={config.hair}
          onPick={(v) => set({ hair: v })}
          renderLabel={(v) => HAIR_LABELS[v] ?? v}
        />
        <SwatchRow
          label="Accessory / hat"
          options={ACCESSORIES}
          value={config.accessory}
          onPick={(v) => set({ accessory: v })}
          renderLabel={(v) => ACCESSORY_LABELS[v] ?? v}
        />
        <SwatchRow label="Outfit colour" options={OUTFIT_COLORS} value={config.color} onPick={(v) => set({ color: v })} />
        <SwatchRow label="Background" options={AVATAR_BGS} value={config.bg} onPick={(v) => set({ bg: v })} />
      </div>
    </div>
  )
}
