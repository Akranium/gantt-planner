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

function alignStart(date: string, zoom: Zoom): string {
  if (zoom === "week") {
    return toDateString(startOfWeek(toDate(date), { weekStartsOn: 1 }))
  }
  if (zoom === "month") return toDateString(startOfMonth(toDate(date)))
  return date
}

// The range end is exclusive, so round up to the next boundary
function alignEnd(date: string, zoom: Zoom): string {
  const aligned = alignStart(date, zoom)
  if (aligned === date) return date
  if (zoom === "week") return addDays(aligned, 7)
  return toDateString(addMonths(toDate(aligned), 1))
}

// The visible part of the calendar: all tasks plus some padding, snapped to
// whole weeks or months. With no tasks, shows the next month from today.
export function getTimelineRange(
  tasks: Task[],
  zoom: Zoom,
  today: string,
): DateRange {
  const base = getProjectRange(tasks) ?? {
    start: today,
    end: addDays(today, 30),
  }
  const padding = PADDING_DAYS[zoom]
  return {
    start: alignStart(addDays(base.start, -padding), zoom),
    end: alignEnd(addDays(base.end, padding), zoom),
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
