import { describe, expect, it } from "vitest"
import type { Project, Task } from "../types"
import projectReducer from "./projectReducer"

const taskA: Task = {
  id: "a",
  name: "A",
  startDate: "2026-07-01",
  endDate: "2026-07-03",
  progress: 0,
}
const taskB: Task = { ...taskA, id: "b", name: "B" }
const project: Project = { id: "p", name: "P", version: 1, tasks: [taskA] }

describe("projectReducer", () => {
  it("adds a task at the end", () => {
    const next = projectReducer(project, { type: "addTask", task: taskB })
    expect(next.tasks).toEqual([taskA, taskB])
  })

  it("updates only the task with the matching id", () => {
    const start = { ...project, tasks: [taskA, taskB] }
    const changed = { ...taskB, name: "B2" }
    const next = projectReducer(start, { type: "updateTask", task: changed })
    expect(next.tasks).toEqual([taskA, changed])
  })

  it("removes the task with the matching id", () => {
    const start = { ...project, tasks: [taskA, taskB] }
    const next = projectReducer(start, { type: "removeTask", id: "a" })
    expect(next.tasks).toEqual([taskB])
  })

  it("removes references to a deleted task from other tasks", () => {
    const dependent = { ...taskB, dependencyIds: ["a"] }
    const start = { ...project, tasks: [taskA, dependent] }
    const next = projectReducer(start, { type: "removeTask", id: "a" })
    expect(next.tasks).toEqual([{ ...dependent, dependencyIds: [] }])
  })

  it("renames the project", () => {
    const next = projectReducer(project, { type: "renameProject", name: "X" })
    expect(next.name).toBe("X")
  })

  it("never changes the previous state", () => {
    const frozen = structuredClone(project)
    projectReducer(project, { type: "addTask", task: taskB })
    projectReducer(project, { type: "removeTask", id: "a" })
    expect(project).toEqual(frozen)
  })
})
