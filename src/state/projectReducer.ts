import type { Project, Task } from "../types"

type ProjectAction =
  | { type: "addTask"; task: Task }
  | { type: "updateTask"; task: Task }
  | { type: "removeTask"; id: string }

function projectReducer(state: Project, action: ProjectAction): Project {
  switch (action.type) {
    case "addTask":
      return { ...state, tasks: [...state.tasks, action.task] }
    case "removeTask":
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) }
    case "updateTask":
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.task.id ? action.task : t,
        ),
      }
  }
}

export default projectReducer
