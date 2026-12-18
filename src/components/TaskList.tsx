import type { Task } from "../types"

type TaskListProps = {
  tasks: Task[]
  onEdit: (id: string) => void
  onCopy: (id: string) => void
  onDelete: (id: string) => void
}

function TaskList({ tasks, onEdit, onCopy, onDelete }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <p className="empty-message">
        No tasks yet. Click “Add task” to create your first one.
      </p>
    )
  }

  return (
    <table className="task-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Start Date</th>
          <th>End Date</th>
          <th>Progress</th>
          <th>Depends on</th>
          <th>Actions</th>
        </tr>
      </thead>

      <tbody>
        {tasks.map((task) => (
          <tr key={task.id}>
            {/* data-label: on phones each row becomes a card, and CSS shows
                these as the labels the hidden header row would give */}
            <td data-label="Name">{task.name}</td>
            <td data-label="Start">{task.startDate}</td>
            <td data-label="End">{task.endDate}</td>
            <td data-label="Progress">{task.progress}%</td>
            <td data-label="Depends on">
              {(task.dependencyIds ?? [])
                .map((id) => tasks.find((t) => t.id === id)?.name)
                .filter(Boolean)
                .join(", ") || "—"}
            </td>
            <td data-label="Actions">
              <button onClick={() => onEdit(task.id)}>Edit</button>
              <button onClick={() => onCopy(task.id)}>Copy</button>
              <button onClick={() => onDelete(task.id)}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default TaskList
