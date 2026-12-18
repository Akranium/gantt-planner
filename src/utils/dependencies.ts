import type { Task } from "../types"

// A dependency means "this task can't start until that one has ended".
// Each task lists the ids of the tasks it depends on in dependencyIds.

// Is `targetId` reachable from `fromId` by following dependencies?
// (Depth-first search, remembering visited tasks so each is checked once.)
export function dependsOn(tasks: Task[], fromId: string, targetId: string) {
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const visited = new Set<string>()
  const stack = [...(byId.get(fromId)?.dependencyIds ?? [])]

  while (stack.length > 0) {
    const id = stack.pop()!
    if (id === targetId) return true
    if (visited.has(id)) continue
    visited.add(id)
    stack.push(...(byId.get(id)?.dependencyIds ?? []))
  }
  return false
}

// Could `taskId` depend on `candidateId` without creating a loop?
// A loop happens if the candidate already (directly or indirectly) depends
// on the task, e.g. A -> B -> A.
export function canDependOn(
  tasks: Task[],
  taskId: string,
  candidateId: string,
): boolean {
  return candidateId !== taskId && !dependsOn(tasks, candidateId, taskId)
}

// True if any task depends on itself through a chain of dependencies
export function hasCycle(tasks: Task[]): boolean {
  return tasks.some((task) => dependsOn(tasks, task.id, task.id))
}

// A dependency is broken when a task starts before the task it depends on
// has ended. End dates are exclusive, so starting on the end date is fine.
export function isDependencyBroken(task: Task, dependency: Task): boolean {
  return task.startDate < dependency.endDate
}
