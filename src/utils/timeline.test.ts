import { describe, expect, it } from "vitest"
import type { Task } from "../types"
import { getTimelineRange, getTimelineScale } from "./timeline"

const task: Task = {
  id: "t",
  name: "T",
  startDate: "2026-07-15", // a Wednesday
  endDate: "2026-07-20",
  progress: 0,
}

describe("getTimelineRange", () => {
  it("pads by a few days at day zoom", () => {
    expect(getTimelineRange([task], "day", "2026-01-01")).toEqual({
      start: "2026-07-12",
      end: "2026-07-23",
    })
  })

  it("snaps to Mondays at week zoom", () => {
    expect(getTimelineRange([task], "week", "2026-01-01")).toEqual({
      start: "2026-07-06",
      end: "2026-07-27",
    })
  })

  it("snaps to whole months at month zoom", () => {
    expect(getTimelineRange([task], "month", "2026-01-01")).toEqual({
      start: "2026-07-01",
      end: "2026-09-01",
    })
  })

  it("shows the month after today when there are no tasks", () => {
    expect(getTimelineRange([], "day", "2026-07-01")).toEqual({
      start: "2026-06-28",
      end: "2026-08-03",
    })
  })
})

describe("getTimelineScale", () => {
  it("labels every day at day zoom", () => {
    const range = { start: "2026-07-30", end: "2026-08-02" }
    const scale = getTimelineScale(range, "day")
    expect(scale.minor.map((t) => t.label)).toEqual(["30", "31", "1"])
    expect(scale.major).toEqual([
      { offset: 0, label: "July 2026" },
      { offset: 2, label: "August 2026" },
    ])
  })

  it("labels Mondays at week zoom", () => {
    const range = { start: "2026-07-06", end: "2026-07-20" }
    const scale = getTimelineScale(range, "week")
    expect(scale.minor).toEqual([
      { offset: 0, label: "6 Jul" },
      { offset: 7, label: "13 Jul" },
    ])
  })

  it("finds weekends", () => {
    const range = { start: "2026-07-06", end: "2026-07-13" }
    expect(getTimelineScale(range, "day").weekends).toEqual([5, 6])
  })
})
