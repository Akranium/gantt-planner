import type { Task } from "../types"

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

// A real calendar day in "YYYY-MM-DD" format (rejects "2026-02-30")
export function isValidDateString(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

// Returns an error message for the first broken rule, or null if the task is valid.
// End dates are exclusive, so a task must end at least one day after it starts.
export function validateTask(task: Task): string | null {
  if (task.name.trim() === "") return "Name is required."
  if (task.startDate === "" || task.endDate === "") {
    return "Start and end dates are required."
  }
  if (!isValidDateString(task.startDate) || !isValidDateString(task.endDate)) {
    return "Dates must be valid and in YYYY-MM-DD format."
  }
  if (task.endDate <= task.startDate) {
    return "End date must be after the start date."
  }
  if (!Number.isFinite(task.progress)) return "Progress must be a number."
  if (task.progress < 0 || task.progress > 100) {
    return "Progress must be between 0 and 100."
  }
  return null
}
