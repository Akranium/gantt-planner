import { describe, expect, it } from "vitest"
import type { Task } from "../types"
import {
  applyDrag,
  applyProgressDrag,
  estimateTextWidth,
  getTimelineLayout,
  getTimelineScale,
  labelFits,
  roundedPath,
} from "./timeline"

const task: Task = {
  id: "t",
  name: "T",
  startDate: "2026-07-15", // a Wednesday
  endDate: "2026-07-20",
  progress: 0,
}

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

describe("applyProgressDrag", () => {
  // A 200px bar: 2px is 1%
  it("adds the dragged distance as a share of the bar", () => {
    expect(applyProgressDrag(20, 60, 200)).toBe(50)
    expect(applyProgressDrag(50, -40, 200)).toBe(30)
  })

  it("rounds to steps of 5%", () => {
    expect(applyProgressDrag(0, 13, 200)).toBe(5) // 6.5%
    expect(applyProgressDrag(0, 16, 200)).toBe(10) // 8%
  })

  it("stays between 0 and 100", () => {
    expect(applyProgressDrag(90, 500, 200)).toBe(100)
    expect(applyProgressDrag(10, -500, 200)).toBe(0)
  })

  it("leaves progress alone on a bar with no width", () => {
    expect(applyProgressDrag(40, 30, 0)).toBe(40)
  })
})

describe("getTimelineLayout", () => {
  // `task` runs Jul 15 - Jul 20: 5 days

  it("centers a project that fits, filling the box", () => {
    // 15 visible days: 10 spare, 5 before and 5 after
    expect(getTimelineLayout([task], "day", "2026-01-01", 15)).toEqual({
      range: { start: "2026-07-10", end: "2026-07-25" },
      fits: true,
    })
  })

  it("splits fractional space as evenly as whole days allow", () => {
    // 15.6 visible days: 10.6 spare, 5.3 each side -> 5 days before
    const { range } = getTimelineLayout([task], "day", "2026-01-01", 15.6)
    expect(range.start).toBe("2026-07-10")
    expect(range.end).toBe("2026-07-26") // the partly visible 16th day
  })

  it("fits a project exactly as long as the box, with no space", () => {
    const { range, fits } = getTimelineLayout([task], "day", "2026-01-01", 5)
    expect(fits).toBe(true)
    expect(range.start).toBe("2026-07-15")
  })

  it("pads by a fixed amount per zoom and scrolls when it doesn't fit", () => {
    expect(getTimelineLayout([task], "day", "2026-01-01", 4)).toEqual({
      range: { start: "2026-07-12", end: "2026-07-23" }, // 3 days
      fits: false,
    })
    expect(getTimelineLayout([task], "week", "2026-01-01", 4).range).toEqual({
      start: "2026-07-08", // 7 days
      end: "2026-07-27",
    })
    expect(getTimelineLayout([task], "month", "2026-01-01", 4).range).toEqual({
      start: "2026-07-01", // 14 days
      end: "2026-08-03",
    })
  })

  it("uses the padded range before the box has been measured", () => {
    expect(getTimelineLayout([task], "day", "2026-01-01", 0).fits).toBe(false)
  })

  it("centers today when there are no tasks", () => {
    const { range } = getTimelineLayout([], "day", "2026-07-15", 11)
    expect(range.start).toBe("2026-07-10") // today is a 1-day "project"
  })
})

describe("estimateTextWidth", () => {
  it("grows with the number of characters", () => {
    expect(estimateTextWidth("")).toBe(0)
    expect(estimateTextWidth("abcd")).toBe(2 * estimateTextWidth("ab"))
  })
})

describe("roundedPath", () => {
  it("draws a straight line without curves", () => {
    expect(
      roundedPath(
        [
          [0, 0],
          [10, 0],
        ],
        4,
      ),
    ).toBe("M 0 0 L 10 0")
  })

  it("rounds a corner with a curve", () => {
    expect(
      roundedPath(
        [
          [0, 0],
          [10, 0],
          [10, 10],
        ],
        4,
      ),
    ).toBe("M 0 0 L 6 0 Q 10 0 10 4 L 10 10")
  })

  it("uses a smaller radius on short segments", () => {
    // The first segment is only 4px long, so the corner cuts 2px
    expect(
      roundedPath(
        [
          [0, 0],
          [4, 0],
          [4, 20],
        ],
        6,
      ),
    ).toBe("M 0 0 L 2 0 Q 4 0 4 2 L 4 20")
  })

  it("returns nothing for no points", () => {
    expect(roundedPath([], 4)).toBe("")
  })
})
