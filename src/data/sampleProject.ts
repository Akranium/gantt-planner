import type { Project } from "../types"

export const sampleProject: Project = {
  id: "sample-project-1",
  name: "Sample Project",
  version: 1,
  tasks: [
    {
      id: "task-1",
      name: "Research",
      startDate: "2026-07-24",
      endDate: "2026-07-27",
      progress: 100,
    },
    {
      id: "task-2",
      name: "Building the app",
      startDate: "2026-07-27",
      endDate: "2027-02-12",
      progress: 59,
      dependencyIds: ["task-1"],
    },
    {
      id: "task-3",
      name: "Testing the app",
      startDate: "2026-09-08",
      endDate: "2027-03-16",
      progress: 21,
      dependencyIds: ["task-1"],
    },
  ],
}
