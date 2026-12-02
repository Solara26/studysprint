/**
 * Collaborative whiteboard (Phase 2) — a real shared canvas, not a
 * picture of one. Built on the CanvasRoom Durable Object that was
 * already bound and routed in the worker (`useCanvas` → /ws/canvas/…):
 * every shape is a record in the room's canvas document, so a sketch
 * one student draws appears live on everyone's board and survives the
 * session. Tools: pen, rectangle, ellipse, text notes, move, delete,
 * undo/redo.
 */

import { useRef, useState } from 'react'
import { useCanvas, type CanvasShapeClient } from 'deepspace'
import { Button, Input } from '../ui'

const BOARD_W = 800
const BOARD_H = 500
const COLORS = ['#7c3aed', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#111827']

type Tool = 'select' | 'pen' | 'rect' | 'ellipse' | 'text'

interface DraftStroke {
  points: number[]
}
interface DraftBox {
  x: number
  y: number
  w: number
  h: number
}

function shapeColor(shape: CanvasShapeClient): string {
  return typeof shape.props?.color === 'string' ? shape.props.color : COLORS[0]
}

export default function Whiteboard({ roomId }: { roomId: string }) {
  const {
    shapes,
    connected,
    canWrite,
    addShape,
    moveShape,
    deleteShape,
    undo,
    redo,
  } = useCanvas(`whiteboard-${roomId}`)

  const svgRef = useRef<SVGSVGElement>(null)
  const [tool, setTool] = useState<Tool>('pen')
  const [color, setColor] = useState(COLORS[0])
  const [textDraft, setTextDraft] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [stroke, setStroke] = useState<DraftStroke | null>(null)
  const [box, setBox] = useState<DraftBox | null>(null)
  const dragRef = useRef<{ id: string; dx: number; dy: number; lastX: number; lastY: number } | null>(null)

  function toBoard(e: React.PointerEvent): { x: number; y: number } {
    const el = svgRef.current
    if (!el) return { x: 0, y: 0 }
    const rect = el.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * BOARD_W,
      y: ((e.clientY - rect.top) / rect.height) * BOARD_H,
    }
  }

  function handleDown(e: React.PointerEvent) {
    if (!canWrite) return
    const p = toBoard(e)
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
    if (tool === 'pen') {
      setStroke({ points: [p.x, p.y] })
    } else if (tool === 'rect' || tool === 'ellipse') {
      setBox({ x: p.x, y: p.y, w: 0, h: 0 })
    } else if (tool === 'text') {
      const text = textDraft.trim()
      if (!text) return
      addShape({
        type: 'text',
        x: p.x,
        y: p.y,
        width: Math.max(60, text.length * 9),
        height: 24,
        props: { text, color },
      })
      setTextDraft('')
    }
  }

  function handleMove(e: React.PointerEvent) {
    const p = toBoard(e)
    if (stroke) {
      const pts = stroke.points
      const lastX = pts[pts.length - 2]
      const lastY = pts[pts.length - 1]
      if (Math.hypot(p.x - lastX, p.y - lastY) > 3) {
        setStroke({ points: [...pts, p.x, p.y] })
      }
      return
    }
    if (box) {
      setBox({ ...box, w: p.x - box.x, h: p.y - box.y })
      return
    }
    const drag = dragRef.current
    if (drag) {
      if (Math.hypot(p.x - drag.lastX, p.y - drag.lastY) > 2) {
        drag.lastX = p.x
        drag.lastY = p.y
        moveShape(drag.id, Math.round(p.x - drag.dx), Math.round(p.y - drag.dy))
      }
    }
  }

  function handleUp(e: React.PointerEvent) {
    const p = toBoard(e)
    if (stroke) {
      const pts = stroke.points
      if (pts.length >= 4) {
        const xs = pts.filter((_, i) => i % 2 === 0)
        const ys = pts.filter((_, i) => i % 2 === 1)
        addShape({
          type: 'stroke',
          x: Math.min(...xs),
          y: Math.min(...ys),
          width: Math.max(...xs) - Math.min(...xs),
          height: Math.max(...ys) - Math.min(...ys),
          props: { points: pts, color, width: 3 },
        })
      }
      setStroke(null)
    }
    if (box) {
      const w = Math.abs(box.w)
      const h = Math.abs(box.h)
      if (w > 6 && h > 6) {
        addShape({
          type: tool === 'rect' ? 'rect' : 'ellipse',
          x: Math.min(box.x, box.x + box.w),
          y: Math.min(box.y, box.y + box.h),
          width: w,
          height: h,
          props: { color },
        })
      }
      setBox(null)
    }
    const drag = dragRef.current
    if (drag) {
      moveShape(drag.id, Math.round(p.x - drag.dx), Math.round(p.y - drag.dy))
      dragRef.current = null
    }
  }

  function beginDrag(e: React.PointerEvent, shape: CanvasShapeClient) {
    if (tool !== 'select' || !canWrite) return
    e.stopPropagation()
    const p = toBoard(e)
    setSelectedId(shape.id)
    dragRef.current = {
      id: shape.id,
      dx: p.x - shape.x,
      dy: p.y - shape.y,
      lastX: p.x,
      lastY: p.y,
    }
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
  }

  const selected = shapes.find((s) => s.id === selectedId) ?? null

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {(
          [
            ['pen', '✏️ Pen'],
            ['rect', '▭ Box'],
            ['ellipse', '◯ Circle'],
            ['text', 'T Text'],
            ['select', '↖ Move'],
          ] as [Tool, string][]
        ).map(([t, label]) => (
          <button
            key={t}
            type="button"
            disabled={!canWrite}
            aria-pressed={tool === t}
            onClick={() => setTool(t)}
            className={`min-h-9 rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
              tool === t
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-input bg-background hover:bg-accent'
            }`}
          >
            {label}
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-border" aria-hidden />
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            disabled={!canWrite}
            onClick={() => setColor(c)}
            aria-label={`Colour ${c}`}
            aria-pressed={color === c}
            className={`size-9 rounded-full border-2 disabled:opacity-50 ${
              color === c ? 'border-foreground' : 'border-transparent'
            }`}
            style={{ backgroundColor: c }}
          />
        ))}
        <span className="mx-1 h-5 w-px bg-border" aria-hidden />
        <Button variant="ghost" size="sm" disabled={!canWrite} onClick={() => undo()}>
          Undo
        </Button>
        <Button variant="ghost" size="sm" disabled={!canWrite} onClick={() => redo()}>
          Redo
        </Button>
        {selected && canWrite && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              deleteShape(selected.id)
              setSelectedId(null)
            }}
          >
            Delete shape
          </Button>
        )}
      </div>

      {tool === 'text' && (
        <Input
          value={textDraft}
          onChange={(e) => setTextDraft(e.target.value)}
          placeholder="Type a note, then click the board to place it"
          aria-label="Whiteboard text note"
          className="mb-2"
        />
      )}

      {/* Honest keyboard note (Phase 6): the toolbar is fully keyboard-
          operable, but drawing itself is pointer-driven — there is no
          keyboard drawing mode yet. The shared notes panel beside this
          board is the fully keyboard-accessible way to contribute. */}
      <p className="mb-2 text-xs text-muted-foreground">
        Tip: drawing uses a mouse, touch, or stylus. Prefer a keyboard?
        The shared notes next door do the same job, fully keyboard-friendly.
      </p>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
        className="w-full flex-1 touch-none rounded-xl border bg-white dark:bg-slate-900"
        style={{ minHeight: 280 }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        role="img"
        aria-label="Shared whiteboard — a drawing canvas shared with the room"
      >
        {shapes.map((shape) => {
          const c = shapeColor(shape)
          const common = {
            onPointerDown: (e: React.PointerEvent) => beginDrag(e, shape),
            style: { cursor: tool === 'select' && canWrite ? 'move' : 'default' },
          }
          if (shape.type === 'stroke') {
            const pts = Array.isArray(shape.props?.points)
              ? (shape.props.points as number[])
              : []
            return (
              <polyline
                key={shape.id}
                {...common}
                points={pts.join(' ')}
                fill="none"
                stroke={c}
                strokeWidth={typeof shape.props?.width === 'number' ? shape.props.width : 3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )
          }
          if (shape.type === 'rect') {
            return (
              <rect
                key={shape.id}
                {...common}
                x={shape.x}
                y={shape.y}
                width={shape.width}
                height={shape.height}
                fill="none"
                stroke={c}
                strokeWidth={3}
                rx={6}
              />
            )
          }
          if (shape.type === 'ellipse') {
            return (
              <ellipse
                key={shape.id}
                {...common}
                cx={shape.x + shape.width / 2}
                cy={shape.y + shape.height / 2}
                rx={shape.width / 2}
                ry={shape.height / 2}
                fill="none"
                stroke={c}
                strokeWidth={3}
              />
            )
          }
          if (shape.type === 'text') {
            const text = typeof shape.props?.text === 'string' ? shape.props.text : ''
            return (
              <text
                key={shape.id}
                {...common}
                x={shape.x}
                y={shape.y + 18}
                fill={c}
                fontSize={18}
                fontWeight={600}
              >
                {text}
              </text>
            )
          }
          return null
        })}

        {selected && (
          <rect
            x={selected.x - 4}
            y={selected.y - 4}
            width={selected.width + 8}
            height={selected.height + 8}
            fill="none"
            stroke="#94a3b8"
            strokeDasharray="5 4"
            pointerEvents="none"
          />
        )}
        {stroke && (
          <polyline
            points={stroke.points.join(' ')}
            fill="none"
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            pointerEvents="none"
          />
        )}
        {box && (
          <rect
            x={Math.min(box.x, box.x + box.w)}
            y={Math.min(box.y, box.y + box.h)}
            width={Math.abs(box.w)}
            height={Math.abs(box.h)}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeDasharray="5 4"
            pointerEvents="none"
          />
        )}
      </svg>

      <p className="pt-2 text-xs text-muted-foreground">
        {connected
          ? canWrite
            ? 'Everyone in the room draws on the same board, live — work the problem together.'
            : 'Live board — sign in as a member to draw.'
          : 'Connecting to the whiteboard…'}
      </p>
    </div>
  )
}
