import {
  addMonths,
  format,
  getDate,
  getDay,
  getMonth,
  isWeekend,
  startOfMonth,
  startOfWeek,
} from "date-fns"
import type { Task } from "../types"
import {
  addDays,
  daysBetween,
  getProjectRange,
  toDate,
  toDateString,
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

// Empty space added before the first task and after the last one
const PADDING_DAYS: Record<Zoom, number> = { day: 3, week: 7, month: 14 }

// The range snaps to these boundaries, so the chart only shifts when a task
// crosses one (not on every small drag of the earliest task)
const ALIGN_UNIT: Record<Zoom, "week" | "month"> = {
  day: "week",
  week: "month",
  month: "month",
}

function alignStart(date: string, zoom: Zoom): string {
  if (ALIGN_UNIT[zoom] === "week") {
    return toDateString(startOfWeek(toDate(date), { weekStartsOn: 1 }))
  }
  return toDateString(startOfMonth(toDate(date)))
}

// The range end is exclusive, so round up to the next boundary
function alignEnd(date: string, zoom: Zoom): string {
  const aligned = alignStart(date, zoom)
  if (aligned === date) return date
  if (ALIGN_UNIT[zoom] === "week") return addDays(aligned, 7)
  return toDateString(addMonths(toDate(aligned), 1))
}

// The visible part of the calendar: all tasks plus some padding, snapped to
// whole weeks (day zoom) or months. With no tasks, shows the next month from today.
// The project's dates plus padding on both sides, before any snapping.
// With no tasks, the month after today.
function getPaddedRange(tasks: Task[], zoom: Zoom, today: string): DateRange {
  const base = getProjectRange(tasks) ?? {
    start: today,
    end: addDays(today, 30),
  }
  const padding = PADDING_DAYS[zoom]
  return {
    start: addDays(base.start, -padding),
    end: addDays(base.end, padding),
  }
}

// The range of a project that's too long for the box (it scrolls): snapped
// to weeks or months, so the chart doesn't jump while dragging.
export function getTimelineRange(
  tasks: Task[],
  zoom: Zoom,
  today: string,
): DateRange {
  const padded = getPaddedRange(tasks, zoom, today)
  return {
    start: alignStart(padded.start, zoom),
    end: alignEnd(padded.end, zoom),
  }
}

function snapToStartOf(date: string, unit: "month" | "week" | "day") {
  if (unit === "month") return toDateString(startOfMonth(toDate(date)))
  if (unit === "week") {
    return toDateString(startOfWeek(toDate(date), { weekStartsOn: 1 }))
  }
  return date
}

export type TimelineLayout = {
  range: DateRange
  fits: boolean // true: the chart is exactly as wide as the box, no scrolling
}

// Chooses the dates to draw. A project that fits in the visible width
// (`visibleDays` whole days) fills the box exactly: its start is snapped to
// the coarsest boundary that still keeps the whole project in view (month,
// then week, then none), and the range runs to the right edge. A project
// that doesn't fit uses getTimelineRange and scrolls.
export function getTimelineLayout(
  tasks: Task[],
  zoom: Zoom,
  today: string,
  visibleDays: number,
): TimelineLayout {
  const padded = getPaddedRange(tasks, zoom, today)
  if (visibleDays > 0 && daysBetween(padded.start, padded.end) <= visibleDays) {
    for (const unit of ["month", "week", "day"] as const) {
      const start = snapToStartOf(padded.start, unit)
      if (daysBetween(start, padded.end) <= visibleDays) {
        // One extra day covers the partly visible day at the right edge
        return {
          range: { start, end: addDays(start, visibleDays + 1) },
          fits: true,
        }
      }
    }
  }
  return { range: getTimelineRange(tasks, zoom, today), fits: false }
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

// Where the chart should start scrolled to, in days from the range start:
// a little before the first task. The range itself starts earlier (it's
// snapped to whole weeks or months), which on a phone can leave the whole
// visible area empty.
export function getInitialScrollDays(
  tasks: Task[],
  zoom: Zoom,
  today: string,
): number {
  const projectRange = getProjectRange(tasks)
  if (projectRange === null) return 0
  const range = getTimelineRange(tasks, zoom, today)
  const lead = PADDING_DAYS[zoom]
  return Math.max(0, daysBetween(range.start, projectRange.start) - lead)
}

// Pixels per "line" when a mouse wheel reports lines (Firefox does)
const WHEEL_LINE_HEIGHT = 16

// Turns an up/down mouse wheel into left/right scrolling of the chart.
// Returns the new scrollLeft, or null to let the browser handle the wheel:
// sideways gestures (trackpads, Shift + wheel) already scroll sideways, and
// at either end of the chart the page should scroll as usual.
export function wheelToScrollLeft(
  wheel: { deltaX: number; deltaY: number; deltaMode: number },
  scrollLeft: number,
  maxScrollLeft: number,
): number | null {
  if (Math.abs(wheel.deltaX) >= Math.abs(wheel.deltaY)) return null
  const delta =
    wheel.deltaMode === 1 ? wheel.deltaY * WHEEL_LINE_HEIGHT : wheel.deltaY
  const atStart = scrollLeft <= 0 && delta < 0
  const atEnd = scrollLeft >= maxScrollLeft - 1 && delta > 0
  if (atStart || atEnd) return null
  return Math.min(maxScrollLeft, Math.max(0, scrollLeft + delta))
}
