import { format, getDate, getDay, getMonth, isWeekend } from "date-fns"
import type { Task } from "../types"
import {
  addDays,
  daysBetween,
  getProjectRange,
  toDate,
  type DateRange,
} from "./dates"

export type Zoom = "day" | "week" | "month"

export const ZOOM_LEVELS: Zoom[] = ["day", "week", "month"]

// How wide one day is on screen at each zoom level
export const PIXELS_PER_DAY: Record<Zoom, number> = {
  day: 32,
  week: 12,
  month: 4,
}

// Empty space before the first task and after the last one, when the
// project is too long to fit and the chart scrolls
const PADDING_DAYS: Record<Zoom, number> = { day: 3, week: 7, month: 14 }

export type TimelineLayout = {
  range: DateRange
  fits: boolean // true: the chart is exactly as wide as the box, no scrolling
}

// Chooses the dates to draw, given how many days fit in the box
// (`visibleDays`, which can be fractional, e.g. 30.4):
// - A project that fits is centered, with equal space before and after,
//   and the range fills the box exactly (no scrolling).
// - A longer project gets fixed padding on both sides and scrolls.
// With no tasks, today is centered.
export function getTimelineLayout(
  tasks: Task[],
  zoom: Zoom,
  today: string,
  visibleDays: number,
): TimelineLayout {
  const project = getProjectRange(tasks) ?? {
    start: today,
    end: addDays(today, 1),
  }
  const projectDays = daysBetween(project.start, project.end)

  if (visibleDays > 0 && projectDays <= visibleDays) {
    // Days are whole, so the two sides can differ by up to one day
    const before = Math.round((visibleDays - projectDays) / 2)
    const start = addDays(project.start, -before)
    // Round up so a partly visible day at the right edge is drawn too
    const end = addDays(start, Math.ceil(visibleDays))
    return { range: { start, end }, fits: true }
  }

  const padding = PADDING_DAYS[zoom]
  return {
    range: {
      start: addDays(project.start, -padding),
      end: addDays(project.end, padding),
    },
    fits: false,
  }
}

// A labelled position on the timeline, measured in days from the range start
export type Tick = { offset: number; label: string }

export type TimelineScale = {
  major: Tick[] // top header row: months (or years when zoomed out)
  minor: Tick[] // bottom header row: days, weeks or months
  weekends: number[] // offsets of Saturdays and Sundays
}

export function getTimelineScale(range: DateRange, zoom: Zoom): TimelineScale {
  const scale: TimelineScale = { major: [], minor: [], weekends: [] }
  const totalDays = daysBetween(range.start, range.end)

  for (let offset = 0; offset < totalDays; offset++) {
    const date = toDate(addDays(range.start, offset))
    const isFirstDay = offset === 0

    if (isWeekend(date)) scale.weekends.push(offset)

    if (zoom === "day") {
      scale.minor.push({ offset, label: String(getDate(date)) })
    } else if (zoom === "week" && getDay(date) === 1) {
      scale.minor.push({ offset, label: format(date, "d MMM") })
    } else if (zoom === "month" && getDate(date) === 1) {
      scale.minor.push({ offset, label: format(date, "MMM") })
    }

    if (zoom === "month") {
      if (isFirstDay || (getMonth(date) === 0 && getDate(date) === 1)) {
        scale.major.push({ offset, label: format(date, "yyyy") })
      }
    } else if (isFirstDay || getDate(date) === 1) {
      scale.major.push({ offset, label: format(date, "MMMM yyyy") })
    }
  }

  return scale
}

// What part of a bar is being dragged
export type DragMode = "move" | "resize-start" | "resize-end"

// The task after dragging by `deltaDays`. Resizing never makes a task
// shorter than one day (end dates are exclusive).
export function applyDrag(task: Task, mode: DragMode, deltaDays: number): Task {
  if (mode === "move") {
    return {
      ...task,
      startDate: addDays(task.startDate, deltaDays),
      endDate: addDays(task.endDate, deltaDays),
    }
  }
  if (mode === "resize-start") {
    const latestStart = addDays(task.endDate, -1)
    const startDate = addDays(task.startDate, deltaDays)
    return {
      ...task,
      startDate: startDate < latestStart ? startDate : latestStart,
    }
  }
  const earliestEnd = addDays(task.startDate, 1)
  const endDate = addDays(task.endDate, deltaDays)
  return { ...task, endDate: endDate > earliestEnd ? endDate : earliestEnd }
}

// Progress is set in steps of this many percent when dragged
export const PROGRESS_STEP = 5

// The progress after dragging the progress grip by `deltaPx` pixels on a bar
// `barWidth` pixels wide: the whole bar is 100%. Rounded to PROGRESS_STEP
// and kept between 0 and 100.
export function applyProgressDrag(
  progress: number,
  deltaPx: number,
  barWidth: number,
): number {
  if (barWidth <= 0) return progress
  const raw = progress + (deltaPx / barWidth) * 100
  const stepped = Math.round(raw / PROGRESS_STEP) * PROGRESS_STEP
  return Math.min(100, Math.max(0, stepped))
}

// Rough width of a header label in pixels (12px text, plus 4px padding on
// each side). Exact text measuring isn't needed to avoid overlaps.
const CHAR_WIDTH = 7.5
const LABEL_PADDING = 8

// Does the label at ticks[index] fit before the next tick (or the chart end)?
// When the chart starts a day before a new month, the first month's label
// has no room and would overlap the next one, so it gets hidden.
export function labelFits(
  ticks: Tick[],
  index: number,
  totalDays: number,
  dayWidth: number,
): boolean {
  const tick = ticks[index]
  const nextOffset = ticks[index + 1]?.offset ?? totalDays
  const room = (nextOffset - tick.offset) * dayWidth
  return tick.label.length * CHAR_WIDTH + LABEL_PADDING <= room
}

// Rough width in pixels of 12px text, the size used in the chart. Exact
// measuring would need the DOM; this is close enough to decide whether a
// label fits.
export function estimateTextWidth(text: string): number {
  return text.length * CHAR_WIDTH
}

export type Point = [x: number, y: number]

// An SVG path through `points` with rounded corners. Each corner is cut by
// up to `radius` pixels (less on short segments) and replaced by a curve.
export function roundedPath(points: Point[], radius: number): string {
  if (points.length === 0) return ""
  const [first, ...rest] = points
  let d = `M ${first[0]} ${first[1]}`
  for (let i = 0; i < rest.length; i++) {
    const corner = rest[i]
    const next = rest[i + 1]
    if (!next) {
      d += ` L ${corner[0]} ${corner[1]}`
      break
    }
    const prev = i === 0 ? first : rest[i - 1]
    const r = Math.min(
      radius,
      distance(prev, corner) / 2,
      distance(corner, next) / 2,
    )
    const [ax, ay] = towards(corner, prev, r)
    const [bx, by] = towards(corner, next, r)
    d += ` L ${ax} ${ay} Q ${corner[0]} ${corner[1]} ${bx} ${by}`
  }
  return d
}

function distance(a: Point, b: Point): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1])
}

// The point `length` pixels from `from` in the direction of `to`
function towards(from: Point, to: Point, length: number): Point {
  const d = distance(from, to)
  if (d === 0) return from
  return [
    from[0] + ((to[0] - from[0]) * length) / d,
    from[1] + ((to[1] - from[1]) * length) / d,
  ]
}
