import type { Task } from "../types"

type TaskListProps = {
  tasks: Task[]
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

function TaskList({ tasks, onEdit, onDelete }: TaskListProps) {
  if (tasks.length === 0) {
    return <p>No tasks yet. Add your first task below.</p>
  }

  return (
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Start Date</th>
          <th>End Date</th>
          <th>Progress</th>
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
