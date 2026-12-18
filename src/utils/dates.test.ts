import { describe, expect, it } from "vitest"
import type { Task } from "../types"
import {
  addDays,
  daysBetween,
  formatDisplayDate,
  getProjectRange,
  projectProgress,
  taskDuration,
} from "./dates"

function makeTask(startDate: string, endDate: string): Task {
  return { id: startDate, name: "T", startDate, endDate, progress: 0 }
}

describe("daysBetween", () => {
  it("counts whole days", () => {
    expect(daysBetween("2026-07-01", "2026-07-05")).toBe(4)
    expect(daysBetween("2026-07-05", "2026-07-01")).toBe(-4)
    expect(daysBetween("2026-07-01", "2026-07-01")).toBe(0)
  })

  it("works across months, years and leap days", () => {
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1)
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2)
  })
})

describe("addDays", () => {
  it("adds and subtracts days", () => {
    expect(addDays("2026-07-30", 3)).toBe("2026-08-02")
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31")
  })
})

describe("taskDuration", () => {
  it("treats the end date as exclusive", () => {
    expect(taskDuration(makeTask("2026-07-01", "2026-07-02"))).toBe(1)
    expect(taskDuration(makeTask("2026-07-24", "2026-07-27"))).toBe(3)
  })
})

describe("getProjectRange", () => {
  it("returns null for no tasks", () => {
    expect(getProjectRange([])).toBeNull()
  })

  it("finds the earliest start and latest end", () => {
    const tasks = [
      makeTask("2026-07-10", "2026-07-20"),
      makeTask("2026-07-01", "2026-07-05"),
      makeTask("2026-07-15", "2026-08-01"),
    ]
    expect(getProjectRange(tasks)).toEqual({
      start: "2026-07-01",
      end: "2026-08-01",
    })
  })
})

describe("formatDisplayDate", () => {
  it("writes the day, short month and year", () => {
    expect(formatDisplayDate("2026-07-24")).toBe("24 Jul 2026")
    expect(formatDisplayDate("2027-01-05")).toBe("5 Jan 2027")
  })
})

describe("projectProgress", () => {
  const task = (startDate: string, endDate: string, progress: number) => ({
    id: startDate,
    name: "t",
    startDate,
    endDate,
    progress,
  })

  it("weighs each task by its length", () => {
    // 1 day at 100% and 3 days at 0%: 1 of 4 days done
    const tasks = [
      task("2026-01-01", "2026-01-02", 100),
      task("2026-01-02", "2026-01-05", 0),
    ]
    expect(projectProgress(tasks)).toBe(25)
  })

  it("is 0 for a project without tasks", () => {
    expect(projectProgress([])).toBe(0)
  })
})
