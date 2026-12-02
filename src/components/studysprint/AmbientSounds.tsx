/**
 * Ambient focus sounds (Phase 2) — generated live with WebAudio, so
 * there are no audio files to buy, license, or ship. Each sound is a
 * looped noise buffer shaped by filters (rain = bright filtered noise,
 * waves = slow-breathing brown noise, …). Strictly per-user: playback
 * happens only on this device, is never recorded anywhere, and can't
 * be heard by — or affect — anyone else in the room. Never autoplays;
 * the student presses play.
 */

import { useEffect, useRef, useState } from 'react'
import { Button } from '../ui'

type SoundKind = 'rain' | 'waves' | 'focus' | 'hush'

const SOUNDS: { kind: SoundKind; label: string; emoji: string }[] = [
  { kind: 'rain', label: 'Rain', emoji: '🌧️' },
  { kind: 'waves', label: 'Ocean waves', emoji: '🌊' },
  { kind: 'focus', label: 'Deep focus', emoji: '🎧' },
  { kind: 'hush', label: 'Soft hush', emoji: '🍃' },
]

const STORAGE_KEY = 'studysprint-ambient'

/** One-pole filtered noise buffers, generated once per kind. */
function makeNoiseBuffer(ctx: AudioContext, kind: SoundKind): AudioBuffer {
  const seconds = 4
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1
    if (kind === 'waves' || kind === 'focus') {
      // Brown-ish: integrate and leak — deep, rumbly.
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.2
    } else if (kind === 'hush') {
      // Pink-ish: gentle low-passed noise.
      last = last * 0.94 + white * 0.06
      data[i] = last * 2.4
    } else {
      data[i] = white * 0.5
    }
  }
  return buffer
}

interface Chain {
  source: AudioBufferSourceNode
  gain: GainNode
  lfo?: OscillatorNode
}

export default function AmbientSounds() {
  const [playing, setPlaying] = useState<SoundKind | null>(null)
  const [volume, setVolume] = useState(0.6)
  const ctxRef = useRef<AudioContext | null>(null)
  const chainRef = useRef<Chain | null>(null)
  const buffersRef = useRef<Map<SoundKind, AudioBuffer>>(new Map())

  // Restore the student's own preference (this device only).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const saved = JSON.parse(raw) as { volume?: number }
        if (typeof saved.volume === 'number') setVolume(saved.volume)
      }
    } catch {
      // Private mode etc. — preferences are a nicety, not a dependency.
    }
  }, [])

  useEffect(() => {
    if (chainRef.current) {
      chainRef.current.gain.gain.value = volume * 0.5
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ volume }))
    } catch {
      // ignore
    }
  }, [volume])

  // Stop everything when the card unmounts.
  useEffect(() => {
    return () => {
      chainRef.current?.source.stop()
      void ctxRef.current?.close()
      chainRef.current = null
      ctxRef.current = null
    }
  }, [])

  function stop() {
    const chain = chainRef.current
    if (chain && ctxRef.current) {
      const now = ctxRef.current.currentTime
      chain.gain.gain.cancelScheduledValues(now)
      chain.gain.gain.setValueAtTime(chain.gain.gain.value, now)
      chain.gain.gain.linearRampToValueAtTime(0, now + 0.15)
      const source = chain.source
      window.setTimeout(() => {
        try {
          source.stop()
        } catch {
          // already stopped
        }
      }, 200)
      chain.lfo?.stop()
    }
    chainRef.current = null
    setPlaying(null)
  }

  function play(kind: SoundKind) {
    if (playing === kind) {
      stop()
      return
    }
    stop()
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const ctx = ctxRef.current ?? new Ctor()
    ctxRef.current = ctx
    void ctx.resume()

    let buffer = buffersRef.current.get(kind)
    if (!buffer) {
      buffer = makeNoiseBuffer(ctx, kind)
      buffersRef.current.set(kind, buffer)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value =
      kind === 'rain' ? 1100 : kind === 'hush' ? 700 : kind === 'waves' ? 480 : 320

    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.gain.linearRampToValueAtTime(volume * 0.5, ctx.currentTime + 0.4)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    source.start()

    let lfo: OscillatorNode | undefined
    if (kind === 'waves') {
      // Slow swell so the "waves" breathe in and out.
      lfo = ctx.createOscillator()
      lfo.frequency.value = 0.09
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = volume * 0.22
      lfo.connect(lfoGain)
      lfoGain.connect(gain.gain)
      lfo.start()
    }

    chainRef.current = { source, gain, lfo }
    setPlaying(kind)
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        {SOUNDS.map(({ kind, label, emoji }) => (
          <Button
            key={kind}
            variant={playing === kind ? 'default' : 'outline'}
            size="sm"
            onClick={() => play(kind)}
            aria-pressed={playing === kind}
          >
            {emoji} {label}
            {playing === kind ? ' · on' : ''}
          </Button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <label htmlFor="ambient-volume" className="text-xs text-muted-foreground">
          Volume
        </label>
        <input
          id="ambient-volume"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          className="w-full accent-primary"
        />
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Focus sounds play only on your device — nobody else in the room
        hears them, and nothing is recorded. Sounds are generated in your
        browser; no audio files, no cost.
      </p>
    </div>
  )
}
