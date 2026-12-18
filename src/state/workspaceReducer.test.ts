import { describe, expect, it } from "vitest"
import type { Project } from "../types"
import workspaceReducer from "./workspaceReducer"

const a: Project = { id: "a", name: "A", version: 1, tasks: [] }
const b: Project = { id: "b", name: "B", version: 1, tasks: [] }

describe("workspaceReducer", () => {
  it("adds a new project at the top", () => {
    expect(workspaceReducer([a], { type: "addProject", project: b })).toEqual([
      b,
      a,
    ])
  })

  it("removes a project by id", () => {
    expect(
      workspaceReducer([a, b], { type: "removeProject", id: "a" }),
    ).toEqual([b])
  })

  it("passes changes to the right project only", () => {
    const next = workspaceReducer([a, b], {
      type: "updateProject",
      id: "b",
      action: { type: "renameProject", name: "Renamed" },
    })
    expect(next[0]).toBe(a) // untouched, same object
    expect(next[1].name).toBe("Renamed")
  })
})
