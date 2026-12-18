import type { Task } from "../types"

type TaskListProps = {
  tasks: Task[]
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

function TaskList({ tasks, onEdit, onDelete }: TaskListProps) {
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
            <td>{task.name}</td>
            <td>{task.startDate}</td>
            <td>{task.endDate}</td>
            <td>{task.progress}%</td>
            <td>
              {(task.dependencyIds ?? [])
                .map((id) => tasks.find((t) => t.id === id)?.name)
                .filter(Boolean)
                .join(", ")}
            </td>
            <td>
              <button onClick={() => onEdit(task.id)}>Edit</button>
              <button onClick={() => onDelete(task.id)}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default TaskList
