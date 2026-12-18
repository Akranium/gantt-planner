import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react"
import type { Task } from "../types"
import { daysBetween, todayString } from "../utils/dates"
import { isDependencyBroken } from "../utils/dependencies"
import { prefersReducedMotion } from "../utils/motion"
import {
  PIXELS_PER_DAY,
  applyDrag,
  applyProgressDrag,
  estimateTextWidth,
  getTimelineLayout,
  getTimelineScale,
  labelFits,
  roundedPath,
  type DragMode,
  type Zoom,
} from "../utils/timeline"

// Layout sizes in pixels. The labels column uses the same row height.
const HEADER_HEIGHT = 44
const ROW_HEIGHT = 32
const BAR_HEIGHT = 20
const BAR_RADIUS = 5
const BAR_TEXT_PADDING = 8 // space between a bar's edge and its name
// Grab area at each end of a bar for resizing: wider for fingers than for a
// mouse, but never more than a third of the bar, so short bars can still move
const HANDLE_WIDTH = { mouse: 8, touch: 20 }
// Grab area of the progress grip, the small triangle under each bar
const GRIP_WIDTH = { mouse: 14, touch: 28 }
const GRIP_SIZE = 6 // the triangle's height in pixels
const ARROW_GAP = 10 // how far arrows stick out from a bar before turning
const ARROW_RADIUS = 4 // rounded corners on arrows

type TimelineProps = {
  tasks: Task[]
  zoom: Zoom
  onTaskChange: (task: Task) => void
  onEdit: (id: string) => void
}

// The drag in progress: which bar, which part of it, and how far the
// pointer moved in pixels. "progress" drags the progress grip.
type DragState = {
  taskId: string
  mode: DragMode | "progress"
  startX: number
  deltaX: number
}

function Timeline({ tasks, zoom, onTaskChange, onEdit }: TimelineProps) {
  // Hooks must run on every render, so they come before the early return
  const svgRef = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<DragState | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const labelsRef = useRef<HTMLDivElement>(null)

  // Width of the visible chart area (the scroll area minus the task-name
  // column), kept up to date as the window resizes: it decides whether the
  // project fits (centered) or scrolls
  const [visibleWidth, setVisibleWidth] = useState(0)
  // Height available for task rows (the fixed box minus the date header)
  const [visibleHeight, setVisibleHeight] = useState(0)

  const hasTasks = tasks.length > 0
  const today = todayString()
  const dayWidth = PIXELS_PER_DAY[zoom]
  const { range, fits } = getTimelineLayout(
    tasks,
    zoom,
    today,
    visibleWidth / dayWidth,
  )

  // A scrolling chart starts at the first task (the range begins just
  // before it). Reset to there whenever the zoom changes.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = 0
  }, [zoom, hasTasks])

  // A quick fade when the zoom changes, so the jump to a new scale reads
  // as one change instead of a flicker. Not on the first render.
  const firstZoom = useRef(true)
  useEffect(() => {
    if (firstZoom.current) {
      firstZoom.current = false
      return
    }
    if (prefersReducedMotion()) return
    scrollRef.current?.animate([{ opacity: 0.35 }, { opacity: 1 }], {
      duration: 200,
      easing: "ease-out",
    })
  }, [zoom])

  // When the range's start date moves (e.g. after dragging the earliest
  // task), every bar shifts on screen. In a scrolling chart, scroll by the
  // same amount so the bars stay where they were. useLayoutEffect runs
  // before the browser paints, so the jump is never visible.
  const previous = useRef<{ start: string; zoom: Zoom } | null>(null)
  useLayoutEffect(() => {
    const before = previous.current
    previous.current = { start: range.start, zoom }
    const scroller = scrollRef.current
    if (!scroller || !before || before.zoom !== zoom || fits) return
    const shift = daysBetween(before.start, range.start) * dayWidth
    if (shift !== 0) scroller.scrollLeft -= shift
  }, [range.start, zoom, fits, dayWidth])

  // On touch screens, a swipe that starts on a bar must drag the bar, not
  // scroll the chart. CSS touch-action is ignored inside SVG in Chrome, and
  // React's touch handlers are passive (they can't stop scrolling), so this
  // listener is added directly with passive: false.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    function blockScrollOnBars(e: TouchEvent) {
      if ((e.target as Element).closest(".timeline-bar-group")) {
        e.preventDefault()
      }
    }
    svg.addEventListener("touchstart", blockScrollOnBars, { passive: false })
    return () => svg.removeEventListener("touchstart", blockScrollOnBars)
  }, []) // the timeline is always shown, so attach once

  useEffect(() => {
    const scroller = scrollRef.current
    if (!scroller) return
    const observer = new ResizeObserver(() => {
      setVisibleWidth(
        scroller.clientWidth - (labelsRef.current?.offsetWidth ?? 0),
      )
      setVisibleHeight(scroller.clientHeight - HEADER_HEIGHT)
    })
    observer.observe(scroller)
    return () => observer.disconnect()
  }, []) // the timeline is always shown, so attach once

  const isTouch = window.matchMedia("(pointer: coarse)").matches
  const handleBase = isTouch ? HANDLE_WIDTH.touch : HANDLE_WIDTH.mouse
  const gripWidth = isTouch ? GRIP_WIDTH.touch : GRIP_WIDTH.mouse

  const scale = getTimelineScale(range, zoom)
  const width = fits
    ? visibleWidth
    : daysBetween(range.start, range.end) * dayWidth
  const totalDays = width / dayWidth // days that are actually visible
  // The box has a fixed height, so the page below never moves. With few
  // tasks the remaining space shows empty rows; with many, it scrolls.
  const height = Math.max(tasks.length * ROW_HEIGHT, visibleHeight)
  const rowCount = Math.ceil(height / ROW_HEIGHT) // including empty rows
  const todayOffset = daysBetween(range.start, today)
  const showToday = todayOffset >= 0 && todayOffset * dayWidth < width

  // Converts a date to an x position in pixels
  const xOf = (date: string) => daysBetween(range.start, date) * dayWidth

  // The task as it would be if the drag ended now. Dates move in whole
  // days; progress moves with the pointer as a share of the bar's width.
  function dragged(task: Task, drag: DragState): Task {
    if (drag.mode === "progress") {
      const barWidth = daysBetween(task.startDate, task.endDate) * dayWidth
      const progress = applyProgressDrag(task.progress, drag.deltaX, barWidth)
      return { ...task, progress }
    }
    return applyDrag(task, drag.mode, Math.round(drag.deltaX / dayWidth))
  }

  // Tasks as currently shown: the dragged one at its preview position
  const shownTasks = tasks.map((task) =>
    drag?.taskId === task.id ? dragged(task, drag) : task,
  )
  const rowCenter = (row: number) => row * ROW_HEIGHT + ROW_HEIGHT / 2

  // An arrow from the end of `from` (in row fromRow) to the start of `to`
  function arrowPath(from: Task, fromRow: number, to: Task, toRow: number) {
    const sx = xOf(from.endDate)
    const sy = rowCenter(fromRow)
    const tx = xOf(to.startDate)
    const ty = rowCenter(toRow)
    if (tx >= sx + 2 * ARROW_GAP) {
      // Enough room: out, down (or up), and into the next bar
      return roundedPath(
        [
          [sx, sy],
          [sx + ARROW_GAP, sy],
          [sx + ARROW_GAP, ty],
          [tx, ty],
        ],
        ARROW_RADIUS,
      )
    }
    // The next task starts too early: go around between the two rows
    const between = ty > sy ? ty - ROW_HEIGHT / 2 : ty + ROW_HEIGHT / 2
    return roundedPath(
      [
        [sx, sy],
        [sx + ARROW_GAP, sy],
        [sx + ARROW_GAP, between],
        [tx - ARROW_GAP, between],
        [tx - ARROW_GAP, ty],
        [tx, ty],
      ],
      ARROW_RADIUS,
    )
  }

  function startDrag(e: PointerEvent, task: Task, mode: DragState["mode"]) {
    if (e.button !== 0) return // left mouse button, touch or pen only
    e.stopPropagation() // a handle sits on top of the bar: don't start twice
    e.preventDefault() // no text selection or native browser drag
    // Send all further pointer events to the svg, even outside it
    svgRef.current?.setPointerCapture(e.pointerId)
    setDrag({ taskId: task.id, mode, startX: e.clientX, deltaX: 0 })
  }

  function handlePointerMove(e: PointerEvent) {
    if (!drag) return
    const deltaX = e.clientX - drag.startX
    if (deltaX !== drag.deltaX) setDrag({ ...drag, deltaX })
  }

  function handlePointerUp() {
    if (!drag) return
    const task = tasks.find((t) => t.id === drag.taskId)
    if (task) {
      const result = dragged(task, drag)
      const changed =
        drag.mode === "progress"
          ? result.progress !== task.progress
          : Math.round(drag.deltaX / dayWidth) !== 0
      if (changed) {
        onTaskChange(result)
      } else if (drag.mode === "move") {
        onEdit(task.id) // a click without dragging opens the edit form
      }
    }
    setDrag(null)
  }

  // One scroll area for both directions, laid out as a 2x2 grid:
  //   corner       | date header (sticks to the top)
  //   task names   | task rows
  //   (stick left) |
  // position: sticky only works inside the element that scrolls, which is
  // why the header and the rows are separate SVGs in the same scroll area.
  return (
    <div className="timeline">
      <div className="timeline-scroll" ref={scrollRef}>
        <div
          className="timeline-grid"
          style={{ gridTemplateColumns: `var(--labels-width) ${width}px` }}
        >
          <div className="timeline-corner" style={{ height: HEADER_HEIGHT }} />

          <svg
            className="timeline-header"
            width={width}
            height={HEADER_HEIGHT}
            aria-hidden="true"
          >
            {/* Bottom row (days / weeks / months) */}
            {scale.minor.map((tick, index) => (
              <g key={tick.offset}>
                <line
                  className="timeline-grid-line"
                  x1={tick.offset * dayWidth}
                  x2={tick.offset * dayWidth}
                  y1={HEADER_HEIGHT / 2}
                  y2={HEADER_HEIGHT}
                />
                {labelFits(scale.minor, index, totalDays, dayWidth) && (
                  <text
                    className="timeline-tick"
                    x={tick.offset * dayWidth + 4}
                    y={HEADER_HEIGHT - 8}
                  >
                    {tick.label}
                  </text>
                )}
              </g>
            ))}

            {/* Top row (months, or years at month zoom) */}
            {scale.major.map((tick, index) => (
              <g key={tick.offset}>
                <line
                  className="timeline-major-line"
                  x1={tick.offset * dayWidth}
                  x2={tick.offset * dayWidth}
                  y1={0}
                  y2={HEADER_HEIGHT / 2}
                />
                {labelFits(scale.major, index, totalDays, dayWidth) && (
                  <text
                    className="timeline-major-tick"
                    x={tick.offset * dayWidth + 4}
                    y={HEADER_HEIGHT / 2 - 7}
                  >
                    {tick.label}
                  </text>
                )}
              </g>
            ))}

            <line
              className="timeline-header-line"
              x1={0}
              x2={width}
              y1={HEADER_HEIGHT - 0.5}
              y2={HEADER_HEIGHT - 0.5}
            />
          </svg>

          {/* Same height as the chart: the last empty row is cut, as in the
              chart, instead of making the box scroll */}
          <div
            className="timeline-labels"
            ref={labelsRef}
            style={{ height, overflow: "hidden" }}
          >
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
            {/* Empty rows, matching the chart's empty rows */}
            {Array.from({ length: rowCount - tasks.length }, (_, i) => (
              <div
                key={`empty-${i}`}
                className="timeline-label"
                style={{ height: ROW_HEIGHT }}
              />
            ))}
          </div>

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
                  y={0}
                  width={dayWidth}
                  height={height}
                />
              ))}

            {/* Row separators, for empty rows too */}
            {Array.from({ length: rowCount }, (_, row) => (
              <line
                key={row}
                className="timeline-row-line"
                x1={0}
                x2={width}
                y1={(row + 1) * ROW_HEIGHT}
                y2={(row + 1) * ROW_HEIGHT}
              />
            ))}

            {/* Grid lines continuing the header's columns */}
            {scale.minor.map((tick) => (
              <line
                key={tick.offset}
                className="timeline-grid-line"
                x1={tick.offset * dayWidth}
                x2={tick.offset * dayWidth}
                y1={0}
                y2={height}
              />
            ))}
            {scale.major.map((tick) => (
              <line
                key={tick.offset}
                className="timeline-major-line"
                x1={tick.offset * dayWidth}
                x2={tick.offset * dayWidth}
                y1={0}
                y2={height}
              />
            ))}

            {showToday && (
              <line
                className="timeline-today"
                x1={(todayOffset + 0.5) * dayWidth}
                x2={(todayOffset + 0.5) * dayWidth}
                y1={0}
                y2={height}
              />
            )}

            {/* Arrowheads, used by the dependency lines below */}
            <defs>
              {["arrow", "arrow-broken"].map((id) => (
                <marker
                  key={id}
                  id={id}
                  className={id}
                  viewBox="0 0 8 8"
                  refX="8"
                  refY="4"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto"
                >
                  <path d="M 0 0 L 8 4 L 0 8 z" />
                </marker>
              ))}
            </defs>

            {/* Dependency arrows; red when a task starts too early */}
            {shownTasks.flatMap((task, row) =>
              (task.dependencyIds ?? []).map((depId) => {
                const depRow = shownTasks.findIndex((t) => t.id === depId)
                if (depRow === -1) return null
                const dep = shownTasks[depRow]
                const broken = isDependencyBroken(task, dep)
                return (
                  <path
                    key={`${depId}->${task.id}`}
                    className={
                      broken ? "timeline-arrow is-broken" : "timeline-arrow"
                    }
                    d={arrowPath(dep, depRow, task, row)}
                    markerEnd={broken ? "url(#arrow-broken)" : "url(#arrow)"}
                  />
                )
              }),
            )}

            {/* Task bars: full length, then the finished part on top.
              While dragging, the bar shows where it would land. */}
            {tasks.map((original, row) => {
              const task = shownTasks[row]
              const x = xOf(task.startDate)
              const barWidth = xOf(task.endDate) - x
              const y = row * ROW_HEIGHT + (ROW_HEIGHT - BAR_HEIGHT) / 2
              const handleWidth = Math.min(handleBase, barWidth / 3)
              const progressX = x + (barWidth * task.progress) / 100
              const barBottom = y + BAR_HEIGHT
              const draggingProgress =
                drag?.taskId === task.id && drag.mode === "progress"
              const done = task.progress >= 100
              // The name goes inside the bar only if it fits. Not after the
              // bar: arrows leave from there, and the name column already
              // labels every row.
              const nameInside =
                estimateTextWidth(task.name) + 2 * BAR_TEXT_PADDING <= barWidth
              const clipId = `progress-clip-${task.id}`
              return (
                <g
                  key={task.id}
                  className={
                    done ? "timeline-bar-group is-done" : "timeline-bar-group"
                  }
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
                    rx={BAR_RADIUS}
                  />
                  {/* The finished part: the full bar's shape, clipped to
                      the progress, so its right end is square, not rounded
                      in the middle of the bar */}
                  <clipPath id={clipId}>
                    <rect
                      x={x}
                      y={y}
                      width={progressX - x}
                      height={BAR_HEIGHT}
                    />
                  </clipPath>
                  <rect
                    className="timeline-bar-progress"
                    x={x}
                    y={y}
                    width={barWidth}
                    height={BAR_HEIGHT}
                    rx={BAR_RADIUS}
                    clipPath={`url(#${clipId})`}
                  />
                  {/* Name on the bar, drawn twice: in the bar's text color,
                      then in the finished part's text color, clipped to the
                      finished part. Each half stays readable. */}
                  {nameInside && (
                    <>
                      <text
                        className="timeline-bar-text"
                        x={x + BAR_TEXT_PADDING}
                        y={y + BAR_HEIGHT / 2}
                        dominantBaseline="central"
                      >
                        {task.name}
                      </text>
                      <text
                        className="timeline-bar-text on-progress"
                        x={x + BAR_TEXT_PADDING}
                        y={y + BAR_HEIGHT / 2}
                        dominantBaseline="central"
                        clipPath={`url(#${clipId})`}
                      >
                        {task.name}
                      </text>
                    </>
                  )}

                  <rect
                    className="timeline-handle"
                    x={x - handleWidth / 2}
                    y={y}
                    width={handleWidth}
                    height={BAR_HEIGHT}
                    onPointerDown={(e) =>
                      startDrag(e, original, "resize-start")
                    }
                  />
                  <rect
                    className="timeline-handle"
                    x={x + barWidth - handleWidth / 2}
                    y={y}
                    width={handleWidth}
                    height={BAR_HEIGHT}
                    onPointerDown={(e) => startDrag(e, original, "resize-end")}
                  />
                  {/* Progress grip: a small triangle under the bar at the
                      edge of the finished part. Its grab area also covers
                      the lower part of the bar, and it comes last so it
                      wins over the resize handles there. */}
                  <g
                    className={
                      draggingProgress
                        ? "timeline-progress-grip is-active"
                        : "timeline-progress-grip"
                    }
                    onPointerDown={(e) => startDrag(e, original, "progress")}
                  >
                    <rect
                      className="timeline-grip-area"
                      x={progressX - gripWidth / 2}
                      y={y + (isTouch ? BAR_HEIGHT / 2 : BAR_HEIGHT - 4)}
                      width={gripWidth}
                      height={
                        (row + 1) * ROW_HEIGHT -
                        (y + (isTouch ? BAR_HEIGHT / 2 : BAR_HEIGHT - 4))
                      }
                    />
                    <path
                      className="timeline-grip"
                      d={`M ${progressX} ${barBottom} l ${GRIP_SIZE} ${GRIP_SIZE} h ${-2 * GRIP_SIZE} z`}
                    />
                  </g>
                  {/* While dragging the grip, show the percentage */}
                  {draggingProgress && (
                    <text
                      className="timeline-progress-label"
                      x={x + barWidth + 6}
                      y={y + BAR_HEIGHT / 2}
                      dominantBaseline="central"
                    >
                      {task.progress}%
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        </div>
      </div>
    </div>
  )
}

export default Timeline
