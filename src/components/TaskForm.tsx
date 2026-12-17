import { useState, type SubmitEvent } from "react"
import type { Task } from "../types"
import { validateTask } from "../utils/validateTask"

type TaskFormProps = {
  // When given, the form edits this task; otherwise it creates a new one
  initialTask?: Task
  onSubmit: (task: Task) => void
  onCancel?: () => void
}

function TaskForm({ initialTask, onSubmit, onCancel }: TaskFormProps) {
  const isEditing = initialTask !== undefined

  // Initial values are read only on the first render. App gives this form a
  // different `key` per task, so switching tasks creates a fresh form.
  const [name, setName] = useState(initialTask?.name ?? "")
  const [startDate, setStartDate] = useState(initialTask?.startDate ?? "")
  const [endDate, setEndDate] = useState(initialTask?.endDate ?? "")
  const [progress, setProgress] = useState(
    initialTask ? String(initialTask.progress) : "",
  )
  const [error, setError] = useState("")

  function handleSubmit(e: SubmitEvent) {
    e.preventDefault()

    const task: Task = {
      // Keep any fields this form doesn't edit, and the id when editing
      ...initialTask,
      id: initialTask?.id ?? crypto.randomUUID(),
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
    onSubmit(task)

    if (!isEditing) {
      setName("")
      setStartDate("")
      setEndDate("")
      setProgress("")
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>{isEditing ? "Edit task" : "Add task"}</h3>
      <label>
        Name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          // Jump to the form when editing starts (e.g. from a bar click)
          autoFocus={isEditing}
        />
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
      <button type="submit">{isEditing ? "Save" : "Add"}</button>
      {isEditing && onCancel && (
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </form>
  )
}

export default TaskForm
