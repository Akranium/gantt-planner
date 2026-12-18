import {
  addDays as addDaysToDate,
  differenceInCalendarDays,
  format,
  parseISO,
} from "date-fns"
import type { Task } from "../types"

// Every date in the app is a "YYYY-MM-DD" string. These helpers are the only
// place that converts to and from Date objects.

const DATE_FORMAT = "yyyy-MM-dd"

export function toDate(date: string): Date {
  return parseISO(date) // local midnight, so no time zone shift
}

export function toDateString(date: Date): string {
  return format(date, DATE_FORMAT)
}

// A date for people to read, like "24 Jul 2026". Only for display: the
// stored format stays "YYYY-MM-DD".
export function formatDisplayDate(date: string): string {
  return format(toDate(date), "d MMM yyyy")
}

export function todayString(): string {
  return toDateString(new Date())
}

// Whole days from `from` to `to` (negative if `to` is earlier)
export function daysBetween(from: string, to: string): number {
  return differenceInCalendarDays(toDate(to), toDate(from))
}

export function addDays(date: string, days: number): string {
  return toDateString(addDaysToDate(toDate(date), days))
}

// Task length in days. End dates are exclusive, so Jul 1 -> Jul 2 is 1 day.
export function taskDuration(task: Task): number {
  return daysBetween(task.startDate, task.endDate)
}

export type DateRange = { start: string; end: string }

// Earliest start and latest end of all tasks, or null when there are none.
// "YYYY-MM-DD" strings sort correctly as text, so no parsing is needed.
export function getProjectRange(tasks: Task[]): DateRange | null {
  if (tasks.length === 0) return null
  let start = tasks[0].startDate
  let end = tasks[0].endDate
  for (const task of tasks) {
    if (task.startDate < start) start = task.startDate
    if (task.endDate > end) end = task.endDate
  }
  return { start, end }
}

// The whole project's progress: each task counts by its length, so a long
// task at 50% weighs more than a one-day task at 100%. 0 with no tasks.
export function projectProgress(tasks: Task[]): number {
  let days = 0
  let done = 0
  for (const task of tasks) {
    const length = taskDuration(task)
    days += length
    done += (length * task.progress) / 100
  }
  return days === 0 ? 0 : Math.round((done / days) * 100)
}
