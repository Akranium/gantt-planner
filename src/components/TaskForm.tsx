import { useState, type SubmitEvent } from "react"
import type { Task } from "../types"
import { validateTask } from "../utils/validateTask"

type TaskFormProps = {
  onAdd: (task: Task) => void
}

function TaskForm({ onAdd }: TaskFormProps) {
  const [name, setName] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [progress, setProgress] = useState("")
  const [error, setError] = useState("")

  function handleSubmit(e: SubmitEvent) {
    e.preventDefault()

    const task: Task = {
      id: crypto.randomUUID(),
      name: name.trim(),
      startDate,
      endDate,
      progress: Number(progress),
    }

    const validationError = validateTask(task)
    if (validationError) {
      setError(validationError)
      return
    }

    setError("")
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
      {error && <p role="alert">{error}</p>}
    </form>
  )
}

export default TaskForm
