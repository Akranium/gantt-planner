import type { Project, Task } from "../types"

export type ProjectAction =
  | { type: "addTask"; task: Task }
  | { type: "updateTask"; task: Task }
  | { type: "removeTask"; id: string }
  | { type: "renameProject"; name: string }
  | { type: "replaceProject"; project: Project }

function projectReducer(state: Project, action: ProjectAction): Project {
  switch (action.type) {
    case "addTask":
      return { ...state, tasks: [...state.tasks, action.task] }
    case "removeTask":
      return {
        ...state,
        tasks: state.tasks
          .filter((t) => t.id !== action.id)
          // Other tasks can no longer depend on the removed one
          .map((t) =>
            t.dependencyIds?.includes(action.id)
              ? {
                  ...t,
                  dependencyIds: t.dependencyIds.filter(
                    (id) => id !== action.id,
                  ),
                }
              : t,
          ),
      }
    case "updateTask":
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.task.id ? action.task : t,
        ),
      }
    case "renameProject":
      return { ...state, name: action.name }
    case "replaceProject":
      return action.project
  }
}

export default projectReducer
