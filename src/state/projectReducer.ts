import type { Project, Task } from "../types"

export type ProjectAction =
  | { type: "addTask"; task: Task }
  | { type: "updateTask"; task: Task }
  | { type: "removeTask"; id: string }
  // newId is made by the caller: a reducer must be pure, so it can't call
  // crypto.randomUUID() itself
  | { type: "copyTask"; id: string; newId: string }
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
    case "copyTask": {
      const index = state.tasks.findIndex((t) => t.id === action.id)
      if (index === -1) return state
      const original = state.tasks[index]
      const copy: Task = {
        ...original,
        id: action.newId,
        name: `${original.name} (copy)`,
      }
      // Insert the copy right after the original
      return {
        ...state,
        tasks: [
          ...state.tasks.slice(0, index + 1),
          copy,
          ...state.tasks.slice(index + 1),
        ],
      }
    }
    case "renameProject":
      return { ...state, name: action.name }
    case "replaceProject":
      return action.project
  }
}

export default projectReducer
