import type { Task } from "../types"
import { useState } from "react"
import type { SubmitEvent } from "react"

type TaskFormProps = {
  onAdd: (task: Task) => void
}

function TaskForm({ onAdd }: TaskFormProps) {
  const [name, setName] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [progress, setProgress] = useState("")
  function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    const task: Task = {
      id: crypto.randomUUID(),
      name: name,
      startDate: startDate,
      endDate: endDate,
      progress: Number(progress),
    }
    onAdd(task)
    setName("")
    setStartDate("")
    setEndDate("")
    setProgress("")
  }
  return (
    <form onSubmit={handleSubmit}>
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Start Date
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
      </label>
      <label>
        End Date
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
      </label>
      <label>
        Progress
        <input
          type="number"
          min="0"
          max="100"
          value={progress}
          onChange={(e) => setProgress(e.target.value)}
        />
      </label>
      <button type="submit">Add</button>
    </form>
  )
}

export default TaskForm
