import { describe, expect, it } from "vitest"
import { sampleProject } from "../data/sampleProject"
import {
  loadProjects,
  parseProject,
  parseProjectList,
  saveProjects,
} from "./projectStorage"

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

describe("parseProjectList", () => {
  it("keeps valid projects and leaves out damaged ones", () => {
    const other = { ...sampleProject, id: "other" }
    expect(parseProjectList([sampleProject, { broken: true }, other])).toEqual([
      sampleProject,
      other,
    ])
  })

  it("leaves out a second project with the same id", () => {
    const sameId = { ...sampleProject, name: "Copy" }
    expect(parseProjectList([sampleProject, sameId])).toEqual([sampleProject])
  })

  it("returns an empty list for anything that isn't a list", () => {
    expect(parseProjectList({ projects: [] })).toEqual([])
  })
})

// A stand-in for localStorage
function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

describe("loadProjects and saveProjects", () => {
  it("returns null when nothing has been saved", () => {
    expect(loadProjects(fakeStorage())).toBeNull()
  })

  it("loads what was saved", () => {
    const storage = fakeStorage()
    saveProjects([sampleProject], storage)
    expect(loadProjects(storage)).toEqual([sampleProject])
  })

  it("moves a project saved the old way into the list", () => {
    const storage = fakeStorage({
      "mapplan:project": JSON.stringify(sampleProject),
    })
    expect(loadProjects(storage)).toEqual([sampleProject])
    saveProjects([sampleProject], storage)
    expect(storage.data.has("mapplan:project")).toBe(false)
  })

  it("returns null for broken JSON", () => {
    expect(loadProjects(fakeStorage({ "mapplan:projects": "{" }))).toBeNull()
  })
})
