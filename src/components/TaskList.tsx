import type { Task } from "../types"

type TaskListProps = {
  tasks: Task[]
  onDelete: (id: string) => void
}

function TaskList({ tasks, onDelete }: TaskListProps) {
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
              <button onClick={() => onDelete(task.id)}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default TaskList
