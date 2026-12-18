import { describe, expect, it } from "vitest"
import { parseRoute, projectHash } from "./route"

describe("parseRoute", () => {
  it("reads the homepage", () => {
    expect(parseRoute("")).toEqual({ page: "home" })
    expect(parseRoute("#/")).toEqual({ page: "home" })
  })

  it("reads a project id", () => {
    expect(parseRoute("#/p/abc-123")).toEqual({
      page: "project",
      projectId: "abc-123",
    })
  })

  it("goes home for addresses it doesn't know", () => {
    expect(parseRoute("#/settings")).toEqual({ page: "home" })
    expect(parseRoute("#/p/")).toEqual({ page: "home" })
    expect(parseRoute("#/p/%E0%A4%A")).toEqual({ page: "home" })
  })
})

describe("projectHash", () => {
  it("round-trips any id through parseRoute", () => {
    const id = "my project/1"
    expect(parseRoute(projectHash(id))).toEqual({
      page: "project",
      projectId: id,
    })
  })
})
