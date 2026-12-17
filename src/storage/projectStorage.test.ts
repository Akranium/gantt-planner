import { describe, expect, it } from "vitest"
import { sampleProject } from "../data/sampleProject"
import { parseProject } from "./projectStorage"

describe("parseProject", () => {
  it("accepts a project that went through JSON", () => {
    const roundTrip = JSON.parse(JSON.stringify(sampleProject))
    expect(parseProject(roundTrip)).toEqual(sampleProject)
  })

  it("rejects things that aren't projects", () => {
    expect(parseProject(null)).toBeNull()
    expect(parseProject("hello")).toBeNull()
    expect(parseProject([])).toBeNull()
    expect(parseProject({ name: "No id or tasks" })).toBeNull()
  })

  it("rejects a project with an invalid task", () => {
    const broken = {
      ...sampleProject,
      tasks: [{ ...sampleProject.tasks[0], endDate: "2000-01-01" }],
    }
    expect(parseProject(broken)).toBeNull()
  })

  it("rejects data from a newer app version", () => {
    expect(parseProject({ ...sampleProject, version: 99 })).toBeNull()
  })

  it("keeps valid dependencies and drops links to missing tasks", () => {
    const [a, b] = sampleProject.tasks
    const data = {
      ...sampleProject,
      tasks: [a, { ...b, dependencyIds: [a.id, "missing"] }],
    }
    expect(parseProject(data)?.tasks[1].dependencyIds).toEqual([a.id])
  })

  it("rejects dependency loops and duplicate ids", () => {
    const [a, b] = sampleProject.tasks
    const loop = {
      ...sampleProject,
      tasks: [
        { ...a, dependencyIds: [b.id] },
        { ...b, dependencyIds: [a.id] },
      ],
    }
    expect(parseProject(loop)).toBeNull()
    expect(parseProject({ ...sampleProject, tasks: [a, a] })).toBeNull()
  })

  it("drops unknown extra fields", () => {
    const withExtra = { ...sampleProject, extra: true }
    expect(parseProject(withExtra)).toEqual(sampleProject)
  })
})
