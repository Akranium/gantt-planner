import { useState, type SubmitEvent } from "react"
import type { Task } from "../types"
import { canDependOn } from "../utils/dependencies"
import { validateTask } from "../utils/validateTask"

type TaskFormProps = {
  // When given, the form edits this task; otherwise it creates a new one
  initialTask?: Task
  allTasks: Task[] // to choose dependencies from
  onSubmit: (task: Task) => void
  onCancel: () => void
}

function TaskForm({
  initialTask,
  allTasks,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const isEditing = initialTask !== undefined

  // Initial values are read only on the first render. App gives this form a
  // different `key` per task, so switching tasks creates a fresh form.
  const [name, setName] = useState(initialTask?.name ?? "")
  const [startDate, setStartDate] = useState(initialTask?.startDate ?? "")
  const [endDate, setEndDate] = useState(initialTask?.endDate ?? "")
  const [progress, setProgress] = useState(
    initialTask ? String(initialTask.progress) : "",
  )
  const [dependencyIds, setDependencyIds] = useState<string[]>(
    initialTask?.dependencyIds ?? [],
  )
  const [error, setError] = useState("")

  // Every task except this one can be a dependency, unless choosing it would
  // create a loop. (A brand-new task has no dependents yet, so no loops.)
  const otherTasks = allTasks.filter((t) => t.id !== initialTask?.id)

  function toggleDependency(id: string, checked: boolean) {
    setDependencyIds((current) =>
      checked ? [...current, id] : current.filter((d) => d !== id),
    )
  }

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
      // Keep only ids that still exist, in case a task was deleted meanwhile
      dependencyIds: dependencyIds.filter((id) =>
        otherTasks.some((t) => t.id === id),
      ),
    }

    const validationError = validateTask(task)
    if (validationError) {
      setError(validationError)
      return
    }

    setError("")
    onSubmit(task) // App closes the pop-up, so there's no need to clear fields
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <h3>{isEditing ? "Edit task" : "Add task"}</h3>
        <button
          type="button"
          className="ghost icon-button"
          aria-label="Close"
          onClick={onCancel}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
      <label className="span-2">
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
      {otherTasks.length > 0 && (
        <fieldset>
          <legend>Depends on</legend>
          {otherTasks.map((t) => {
            const allowed =
              !initialTask || canDependOn(allTasks, initialTask.id, t.id)
            return (
              <label
                key={t.id}
                className="chip-option"
                title={allowed ? undefined : "This would create a loop"}
              >
                <input
                  type="checkbox"
                  className="chip-checkbox"
                  checked={dependencyIds.includes(t.id)}
                  disabled={!allowed}
                  onChange={(e) => toggleDependency(t.id, e.target.checked)}
                />
                {t.name}
              </label>
            )
          })}
        </fieldset>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit">{isEditing ? "Save" : "Add task"}</button>
      </div>
    </form>
  )
}

export default TaskForm
