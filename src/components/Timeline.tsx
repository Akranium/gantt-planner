import { useRef, useState, type PointerEvent } from "react"
import type { Task } from "../types"
import { daysBetween, todayString } from "../utils/dates"
import {
  PIXELS_PER_DAY,
  applyDrag,
  getTimelineRange,
  getTimelineScale,
  type DragMode,
  type Zoom,
} from "../utils/timeline"

// Layout sizes in pixels. The labels column uses the same row height.
const HEADER_HEIGHT = 44
const ROW_HEIGHT = 32
const BAR_HEIGHT = 18
const HANDLE_WIDTH = 8 // grab area at each end of a bar for resizing

type TimelineProps = {
  tasks: Task[]
  zoom: Zoom
  onTaskChange: (task: Task) => void
  onEdit: (id: string) => void
}

// The drag in progress: which bar, which part of it, and how far it moved
type DragState = {
  taskId: string
  mode: DragMode
  startX: number
  deltaDays: number
}

function Timeline({ tasks, zoom, onTaskChange, onEdit }: TimelineProps) {
  // Hooks must run on every render, so they come before the early return
  const svgRef = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<DragState | null>(null)

  if (tasks.length === 0) return null

  const today = todayString()
  const range = getTimelineRange(tasks, zoom, today)
  const scale = getTimelineScale(range, zoom)
  const dayWidth = PIXELS_PER_DAY[zoom]

  const width = daysBetween(range.start, range.end) * dayWidth
  const height = HEADER_HEIGHT + tasks.length * ROW_HEIGHT
  const todayOffset = daysBetween(range.start, today)
  const showToday = todayOffset >= 0 && todayOffset * dayWidth < width

  // Converts a date to an x position in pixels
  const xOf = (date: string) => daysBetween(range.start, date) * dayWidth

  function startDrag(e: PointerEvent, task: Task, mode: DragMode) {
    if (e.button !== 0) return // left mouse button, touch or pen only
    e.stopPropagation() // a handle sits on top of the bar: don't start twice
    e.preventDefault() // no text selection or native browser drag
    // Send all further pointer events to the svg, even outside it
    svgRef.current?.setPointerCapture(e.pointerId)
    setDrag({ taskId: task.id, mode, startX: e.clientX, deltaDays: 0 })
  }

  function handlePointerMove(e: PointerEvent) {
    if (!drag) return
    const deltaDays = Math.round((e.clientX - drag.startX) / dayWidth)
    if (deltaDays !== drag.deltaDays) setDrag({ ...drag, deltaDays })
  }

  function handlePointerUp() {
    if (!drag) return
    const task = tasks.find((t) => t.id === drag.taskId)
    if (task) {
      if (drag.deltaDays !== 0) {
        onTaskChange(applyDrag(task, drag.mode, drag.deltaDays))
      } else if (drag.mode === "move") {
        onEdit(task.id) // a click without dragging opens the edit form
      }
    }
    setDrag(null)
  }

  return (
    <div className="timeline">
      <div className="timeline-labels">
        <div style={{ height: HEADER_HEIGHT }} />
        {tasks.map((task) => (
          <div
            key={task.id}
            className="timeline-label"
            style={{ height: ROW_HEIGHT }}
            title={task.name}
          >
            {task.name}
          </div>
        ))}
      </div>

      <div className="timeline-scroll">
        <svg
          ref={svgRef}
          className={drag ? "is-dragging" : undefined}
          width={width}
          height={height}
          role="img"
          aria-label="Gantt chart"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => setDrag(null)}
        >
          {/* Weekend shading, hidden when zoomed out too far to see it */}
          {zoom !== "month" &&
            scale.weekends.map((offset) => (
              <rect
                key={offset}
                className="timeline-weekend"
                x={offset * dayWidth}
                y={HEADER_HEIGHT}
                width={dayWidth}
                height={height - HEADER_HEIGHT}
              />
            ))}

          {/* Row separators */}
          {tasks.map((task, row) => (
            <line
              key={task.id}
              className="timeline-row-line"
              x1={0}
              x2={width}
              y1={HEADER_HEIGHT + (row + 1) * ROW_HEIGHT}
              y2={HEADER_HEIGHT + (row + 1) * ROW_HEIGHT}
            />
          ))}

          {/* Header: bottom row (days / weeks / months) with grid lines */}
          {scale.minor.map((tick) => (
            <g key={tick.offset}>
              <line
                className="timeline-grid-line"
                x1={tick.offset * dayWidth}
                x2={tick.offset * dayWidth}
                y1={HEADER_HEIGHT / 2}
                y2={height}
              />
              <text
                className="timeline-tick"
                x={tick.offset * dayWidth + 4}
                y={HEADER_HEIGHT - 8}
              >
                {tick.label}
              </text>
            </g>
          ))}

          {/* Header: top row (months, or years at month zoom) */}
          {scale.major.map((tick) => (
            <g key={tick.offset}>
              {/* Two segments, skipping the bottom header row's labels */}
              <line
                className="timeline-major-line"
                x1={tick.offset * dayWidth}
                x2={tick.offset * dayWidth}
                y1={0}
                y2={HEADER_HEIGHT / 2}
              />
              <line
                className="timeline-major-line"
                x1={tick.offset * dayWidth}
                x2={tick.offset * dayWidth}
                y1={HEADER_HEIGHT}
                y2={height}
              />
              <text
                className="timeline-major-tick"
                x={tick.offset * dayWidth + 4}
                y={HEADER_HEIGHT / 2 - 7}
              >
                {tick.label}
              </text>
            </g>
          ))}

          <line
            className="timeline-header-line"
            x1={0}
            x2={width}
            y1={HEADER_HEIGHT}
            y2={HEADER_HEIGHT}
          />

          {showToday && (
            <line
              className="timeline-today"
              x1={(todayOffset + 0.5) * dayWidth}
              x2={(todayOffset + 0.5) * dayWidth}
              y1={HEADER_HEIGHT}
              y2={height}
            />
          )}

          {/* Task bars: full length, then the finished part on top.
              While dragging, the bar shows where it would land. */}
          {tasks.map((original, row) => {
            const task =
              drag?.taskId === original.id
                ? applyDrag(original, drag.mode, drag.deltaDays)
                : original
            const x = xOf(task.startDate)
            const barWidth = xOf(task.endDate) - x
            const y =
              HEADER_HEIGHT + row * ROW_HEIGHT + (ROW_HEIGHT - BAR_HEIGHT) / 2
            return (
              <g
                key={task.id}
                className="timeline-bar-group"
                onPointerDown={(e) => startDrag(e, original, "move")}
              >
                <title>
                  {`${task.name}: ${task.startDate} → ${task.endDate} (${task.progress}%)`}
                </title>
                <rect
                  className="timeline-bar"
                  x={x}
                  y={y}
                  width={barWidth}
                  height={BAR_HEIGHT}
                  rx={4}
                />
                <rect
                  className="timeline-bar-progress"
                  x={x}
                  y={y}
                  width={(barWidth * task.progress) / 100}
                  height={BAR_HEIGHT}
                  rx={4}
                />
                <rect
                  className="timeline-handle"
                  x={x - HANDLE_WIDTH / 2}
                  y={y}
                  width={HANDLE_WIDTH}
                  height={BAR_HEIGHT}
                  onPointerDown={(e) => startDrag(e, original, "resize-start")}
                />
                <rect
                  className="timeline-handle"
                  x={x + barWidth - HANDLE_WIDTH / 2}
                  y={y}
                  width={HANDLE_WIDTH}
                  height={BAR_HEIGHT}
                  onPointerDown={(e) => startDrag(e, original, "resize-end")}
                />
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export default Timeline
