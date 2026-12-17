import type { Project, Task } from "../types"
import { hasCycle } from "../utils/dependencies"
import { validateTask } from "../utils/validateTask"

export const CURRENT_VERSION = 1
const STORAGE_KEY = "mapplan:project"

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function parseTask(value: unknown): Task | null {
  if (!isObject(value)) return null
  const { id, name, startDate, endDate, progress, dependencyIds } = value
  if (
    typeof id !== "string" ||
    typeof name !== "string" ||
    typeof startDate !== "string" ||
    typeof endDate !== "string" ||
    typeof progress !== "number"
  ) {
    return null
  }
  const task: Task = { id, name, startDate, endDate, progress }

  // Optional: data saved before dependencies existed simply doesn't have it
  if (dependencyIds !== undefined) {
    if (
      !Array.isArray(dependencyIds) ||
      !dependencyIds.every((d) => typeof d === "string")
    ) {
      return null
    }
    task.dependencyIds = dependencyIds
  }

  return validateTask(task) === null ? task : null
}

// Checks that unknown data (from localStorage or an imported file) really is
// a Project. Returns null instead of throwing, so callers can fall back.
export function parseProject(value: unknown): Project | null {
  if (!isObject(value)) return null
  const { id, name, version, tasks } = value
  if (typeof id !== "string" || typeof name !== "string") return null
  if (typeof version !== "number" || !Array.isArray(tasks)) return null

  // Data saved by a newer version of the app can't be read safely.
  // When the format changes, convert older versions here before parsing.
  if (version > CURRENT_VERSION) return null

  const parsedTasks: Task[] = []
  for (const item of tasks) {
    const task = parseTask(item)
    if (task === null) return null
    parsedTasks.push(task)
  }

  // Drop links to tasks that don't exist, and refuse impossible loops
  const ids = new Set(parsedTasks.map((t) => t.id))
  if (ids.size !== parsedTasks.length) return null // duplicate ids
  for (const task of parsedTasks) {
    if (task.dependencyIds) {
      task.dependencyIds = task.dependencyIds.filter((d) => ids.has(d))
    }
  }
  if (hasCycle(parsedTasks)) return null

  return { id, name, version: CURRENT_VERSION, tasks: parsedTasks }
}

export function loadProject(): Project | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return null
    return parseProject(JSON.parse(raw))
  } catch {
    // Broken JSON or storage blocked by the browser
    return null
  }
}

export function saveProject(project: Project): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project))
  } catch {
    // Storage full or blocked: keep working in memory
  }
}
