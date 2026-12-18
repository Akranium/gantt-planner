import { describe, expect, it } from "vitest"
import type { Task } from "../types"
import { isValidDateString, validateTask } from "./validateTask"

const validTask: Task = {
  id: "t1",
  name: "Design",
  startDate: "2026-07-01",
  endDate: "2026-07-05",
  progress: 50,
}

describe("validateTask", () => {
  it("accepts a valid task", () => {
    expect(validateTask(validTask)).toBeNull()
  })

  it("rejects an empty or whitespace-only name", () => {
    expect(validateTask({ ...validTask, name: "" })).not.toBeNull()
    expect(validateTask({ ...validTask, name: "   " })).not.toBeNull()
  })

  it("rejects missing dates", () => {
    expect(validateTask({ ...validTask, startDate: "" })).not.toBeNull()
    expect(validateTask({ ...validTask, endDate: "" })).not.toBeNull()
  })

  it("rejects an end date on or before the start date (exclusive end)", () => {
    expect(validateTask({ ...validTask, endDate: "2026-07-01" })).not.toBeNull()
    expect(validateTask({ ...validTask, endDate: "2026-06-30" })).not.toBeNull()
  })

  it("accepts a one-day task", () => {
    expect(validateTask({ ...validTask, endDate: "2026-07-02" })).toBeNull()
  })

  it("rejects progress outside 0-100", () => {
    expect(validateTask({ ...validTask, progress: -1 })).not.toBeNull()
    expect(validateTask({ ...validTask, progress: 101 })).not.toBeNull()
    expect(validateTask({ ...validTask, progress: NaN })).not.toBeNull()
  })
})

describe("isValidDateString", () => {
  it("accepts real dates", () => {
    expect(isValidDateString("2028-02-29")).toBe(true)
  })

  it("rejects impossible dates and wrong formats", () => {
    expect(isValidDateString("2026-02-30")).toBe(false)
    expect(isValidDateString("2026-7-1")).toBe(false)
    expect(isValidDateString("01/07/2026")).toBe(false)
  })
})
