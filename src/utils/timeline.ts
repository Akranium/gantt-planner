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
