import type { Project, Task } from "../types"
import { hasCycle } from "../utils/dependencies"
import { validateTask } from "../utils/validateTask"

export const CURRENT_VERSION = 1
// All projects, as one JSON array
const PROJECTS_KEY = "mapplan:projects"
// Before the homepage, the app saved a single project under this key. It is
// read once, moved into the list, and then removed.
const OLD_PROJECT_KEY = "mapplan:project"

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

// Checks a stored list of projects. Projects that fail to parse are left
// out (one damaged project shouldn't lose the others), and so is any project
// whose id is already taken.
export function parseProjectList(value: unknown): Project[] {
  if (!Array.isArray(value)) return []
  const projects: Project[] = []
  const ids = new Set<string>()
  for (const item of value) {
    const project = parseProject(item)
    if (project && !ids.has(project.id)) {
      projects.push(project)
      ids.add(project.id)
    }
  }
  return projects
}

// The part of localStorage these functions use. Tests pass a fake.
type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">

// Returns the saved projects, or null if nothing has been saved yet (the
// app then starts with the sample project).
export function loadProjects(
  storage: KeyValueStorage = localStorage,
): Project[] | null {
  try {
    const raw = storage.getItem(PROJECTS_KEY)
    if (raw !== null) return parseProjectList(JSON.parse(raw))

    // Nothing in the new format: move over a project saved the old way
    const old = storage.getItem(OLD_PROJECT_KEY)
    if (old === null) return null
    const project = parseProject(JSON.parse(old))
    return project ? [project] : null
  } catch {
    // Broken JSON or storage blocked by the browser
    return null
  }
}

export function saveProjects(
  projects: Project[],
  storage: KeyValueStorage = localStorage,
): void {
  try {
    storage.setItem(PROJECTS_KEY, JSON.stringify(projects))
    // Saved in the new format, so the old single project isn't needed
    storage.removeItem(OLD_PROJECT_KEY)
  } catch {
    // Storage full or blocked: keep working in memory
  }
}
