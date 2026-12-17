import { describe, expect, it } from "vitest"
import type { Task } from "../types"
import {
  canDependOn,
  dependsOn,
  hasCycle,
  isDependencyBroken,
} from "./dependencies"

function makeTask(id: string, dependencyIds: string[] = []): Task {
  return {
    id,
    name: id,
    startDate: "2026-07-01",
    endDate: "2026-07-05",
    progress: 0,
    dependencyIds,
  }
}

// C depends on B, B depends on A
const chain = [makeTask("A"), makeTask("B", ["A"]), makeTask("C", ["B"])]

describe("dependsOn", () => {
  it("follows direct and indirect dependencies", () => {
    expect(dependsOn(chain, "B", "A")).toBe(true)
    expect(dependsOn(chain, "C", "A")).toBe(true)
    expect(dependsOn(chain, "A", "C")).toBe(false)
  })

  it("works for tasks without dependencyIds", () => {
    const tasks = [{ ...makeTask("A"), dependencyIds: undefined }]
    expect(dependsOn(tasks, "A", "B")).toBe(false)
  })
})

describe("canDependOn", () => {
  it("allows dependencies that don't create a loop", () => {
    expect(canDependOn(chain, "C", "A")).toBe(true)
  })

  it("rejects depending on itself or creating a loop", () => {
    expect(canDependOn(chain, "A", "A")).toBe(false)
    expect(canDependOn(chain, "A", "C")).toBe(false) // C -> B -> A already
  })
})

describe("hasCycle", () => {
  it("finds loops", () => {
    expect(hasCycle(chain)).toBe(false)
    expect(hasCycle([makeTask("A", ["B"]), makeTask("B", ["A"])])).toBe(true)
    expect(hasCycle([makeTask("A", ["A"])])).toBe(true)
  })
})

describe("isDependencyBroken", () => {
  const before = makeTask("before") // ends 2026-07-05
  it("allows starting on or after the end date", () => {
    expect(
      isDependencyBroken({ ...before, startDate: "2026-07-05" }, before),
    ).toBe(false)
  })

  it("flags starting before the end date", () => {
    expect(
      isDependencyBroken({ ...before, startDate: "2026-07-04" }, before),
    ).toBe(true)
  })
})
