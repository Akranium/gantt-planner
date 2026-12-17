export type Task = {
  id: string
  name: string
  startDate: string // Date, "YYYY-MM-DD" format
  endDate: string // Date, "YYYY-MM-DD" format
  progress: number // 0-100, progress as a percent
  dependencyIds?: string[] // ids of tasks that must end before this one starts
}

export type Project = {
  id: string
  name: string
  tasks: Task[]
  version: number
}
