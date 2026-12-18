import { describe, expect, it } from "vitest"
import type { Task } from "../types"
import {
  applyDrag,
  getTimelineRange,
  getInitialScrollDays,
  getTimelineLayout,
  getTimelineScale,
  labelFits,
  wheelToScrollLeft,
} from "./timeline"

const task: Task = {
  id: "t",
  name: "T",
  startDate: "2026-07-15", // a Wednesday
  endDate: "2026-07-20",
  progress: 0,
}

describe("getTimelineRange", () => {
  it("pads and snaps to Mondays at day zoom", () => {
    expect(getTimelineRange([task], "day", "2026-01-01")).toEqual({
      start: "2026-07-06",
      end: "2026-07-27",
    })
  })

  it("snaps to whole months at week zoom", () => {
    expect(getTimelineRange([task], "week", "2026-01-01")).toEqual({
      start: "2026-07-01",
      end: "2026-08-01",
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
      start: "2026-06-22",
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

describe("applyDrag", () => {
  it("moves both dates", () => {
    expect(applyDrag(task, "move", 3)).toMatchObject({
      startDate: "2026-07-18",
      endDate: "2026-07-23",
    })
  })

  it("resizes from the start, keeping at least one day", () => {
    expect(applyDrag(task, "resize-start", -2).startDate).toBe("2026-07-13")
    expect(applyDrag(task, "resize-start", 10).startDate).toBe("2026-07-19")
  })

  it("resizes from the end, keeping at least one day", () => {
    expect(applyDrag(task, "resize-end", 2).endDate).toBe("2026-07-22")
    expect(applyDrag(task, "resize-end", -10).endDate).toBe("2026-07-16")
  })

  it("doesn't change the original task", () => {
    applyDrag(task, "move", 5)
    expect(task.startDate).toBe("2026-07-15")
  })
})

describe("labelFits", () => {
  it("hides a month label squeezed in before the next month", () => {
    // Chart starts Nov 30: "November 2026" has one day, then "December 2026"
    const range = { start: "2026-11-30", end: "2026-12-28" }
    const { major } = getTimelineScale(range, "day")
    expect(major.map((t) => t.label)).toEqual([
      "November 2026",
      "December 2026",
    ])
    expect(labelFits(major, 0, 28, 32)).toBe(false)
    expect(labelFits(major, 1, 28, 32)).toBe(true)
  })

  it("keeps labels that have enough room", () => {
    const range = { start: "2026-11-23", end: "2026-12-28" }
    const { major } = getTimelineScale(range, "day")
    expect(labelFits(major, 0, 35, 32)).toBe(true) // 8 days of November
  })
})

describe("getInitialScrollDays", () => {
  it("scrolls to just before the first task", () => {
    const late = { ...task, startDate: "2026-07-24", endDate: "2026-07-27" }
    // Week zoom: range starts Jul 1; 7 days of lead before Jul 24 is Jul 17
    expect(getInitialScrollDays([late], "week", "2026-01-01")).toBe(16)
  })

  it("never scrolls before the start, and is 0 with no tasks", () => {
    expect(getInitialScrollDays([task], "day", "2026-01-01")).toBe(6)
    expect(getInitialScrollDays([], "day", "2026-01-01")).toBe(0)
  })
})

describe("wheelToScrollLeft", () => {
  const down = { deltaX: 0, deltaY: 100, deltaMode: 0 }
  const up = { deltaX: 0, deltaY: -100, deltaMode: 0 }

  it("scrolls right on wheel down and left on wheel up", () => {
    expect(wheelToScrollLeft(down, 200, 1000)).toBe(300)
    expect(wheelToScrollLeft(up, 200, 1000)).toBe(100)
  })

  it("stops exactly at the ends", () => {
    expect(wheelToScrollLeft(down, 950, 1000)).toBe(1000)
    expect(wheelToScrollLeft(up, 50, 1000)).toBe(0)
  })

  it("lets the page scroll when already at an end", () => {
    expect(wheelToScrollLeft(down, 1000, 1000)).toBeNull()
    expect(wheelToScrollLeft(up, 0, 1000)).toBeNull()
  })

  it("leaves sideways gestures to the browser", () => {
    const sideways = { deltaX: 50, deltaY: 10, deltaMode: 0 }
    expect(wheelToScrollLeft(sideways, 200, 1000)).toBeNull()
  })

  it("converts line-based wheels to pixels", () => {
    const lines = { deltaX: 0, deltaY: 3, deltaMode: 1 }
    expect(wheelToScrollLeft(lines, 0, 1000)).toBe(48)
  })
})

describe("getTimelineLayout", () => {
  // Padded at week zoom: Jul 8 - Jul 27 (19 days)

  it("fills the box when the project fits, snapped to the month", () => {
    expect(getTimelineLayout([task], "week", "2026-01-01", 81)).toEqual({
      range: { start: "2026-07-01", end: "2026-09-21" },
      fits: true,
    })
  })

  it("snaps to the week when the month would push the end out of view", () => {
    const { range, fits } = getTimelineLayout([task], "week", "2026-01-01", 22)
    expect(fits).toBe(true)
    expect(range.start).toBe("2026-07-06") // Jul 1 -> Jul 27 needs 26 days
  })

  it("doesn't snap at all when only the exact range fits", () => {
    const { range } = getTimelineLayout([task], "week", "2026-01-01", 19)
    expect(range.start).toBe("2026-07-08")
  })

  it("scrolls with the normal range when the project doesn't fit", () => {
    expect(getTimelineLayout([task], "week", "2026-01-01", 10)).toEqual({
      range: getTimelineRange([task], "week", "2026-01-01"),
      fits: false,
    })
  })

  it("uses the normal range before the box has been measured", () => {
    expect(getTimelineLayout([task], "day", "2026-01-01", 0).fits).toBe(false)
  })
})
