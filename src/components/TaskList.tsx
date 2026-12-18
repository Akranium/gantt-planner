import { useState } from "react"
import type { Task } from "../types"
import { formatDisplayDate } from "../utils/dates"
import { prefersReducedMotion } from "../utils/motion"

// Must match the row-out animation in App.css
const ROW_OUT_MS = 180

type TaskListProps = {
  tasks: Task[]
  onEdit: (id: string) => void
  onCopy: (id: string) => void
  onDelete: (id: string) => void
}

function TaskList({ tasks, onEdit, onCopy, onDelete }: TaskListProps) {
  // Rows fading out: they are deleted when the fade has finished
  const [leaving, setLeaving] = useState<string[]>([])

  function handleDelete(id: string) {
    if (prefersReducedMotion()) {
      onDelete(id)
      return
    }
    setLeaving((ids) => [...ids, id])
    setTimeout(() => {
      onDelete(id)
      setLeaving((ids) => ids.filter((other) => other !== id))
    }, ROW_OUT_MS)
  }

  if (tasks.length === 0) {
    return (
      <p className="empty-message">
        No tasks yet. Click “Add task” to create your first one.
      </p>
    )
  }

  return (
    // The wrapper draws the rounded border, which a table can't have
    <div className="task-table-wrap">
      <table className="task-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Start</th>
            <th>End</th>
            <th>Progress</th>
            <th>Depends on</th>
            <th>
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {tasks.map((task) => (
            <tr
              key={task.id}
              className={leaving.includes(task.id) ? "is-leaving" : undefined}
            >
              {/* data-label: on phones each row becomes a card, and CSS shows
                these as the labels the hidden header row would give */}
              <td data-label="Name">{task.name}</td>
              <td data-label="Start" className="date-cell">
                {formatDisplayDate(task.startDate)}
              </td>
              <td data-label="End" className="date-cell">
                {formatDisplayDate(task.endDate)}
              </td>
              <td data-label="Progress">
                <span className="progress-cell">
                  <span
                    className={
                      task.progress >= 100
                        ? "progress-track is-done"
                        : "progress-track"
                    }
                    aria-hidden="true"
                  >
                    <span
                      className="progress-fill"
                      style={{ width: `${task.progress}%` }}
                    />
                  </span>
                  {task.progress}%
                </span>
              </td>
              <td data-label="Depends on">
                <DependencyChips task={task} tasks={tasks} />
              </td>
              <td data-label="Actions" className="actions-cell">
                <button className="ghost" onClick={() => onEdit(task.id)}>
                  Edit
                </button>
                <button className="ghost" onClick={() => onCopy(task.id)}>
                  Copy
                </button>
                <button
                  className="ghost danger"
                  onClick={() => handleDelete(task.id)}
                  disabled={leaving.includes(task.id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// The names of the tasks this one depends on, as small chips
function DependencyChips({ task, tasks }: { task: Task; tasks: Task[] }) {
  const names = (task.dependencyIds ?? [])
    .map((id) => tasks.find((t) => t.id === id)?.name)
    .filter((name) => name !== undefined)
  if (names.length === 0) return <span className="muted">—</span>
  return (
    <span className="chips">
      {names.map((name, i) => (
        <span key={i} className="chip">
          {name}
        </span>
      ))}
    </span>
  )
}

export default TaskList
