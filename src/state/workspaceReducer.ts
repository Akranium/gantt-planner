import type { Project } from "../types"
import projectReducer, { type ProjectAction } from "./projectReducer"

// All the projects on the homepage. Changes inside one project are passed
// on to projectReducer, so that logic stays in one place.
export type WorkspaceAction =
  | { type: "addProject"; project: Project }
  | { type: "removeProject"; id: string }
  | { type: "updateProject"; id: string; action: ProjectAction }

function workspaceReducer(
  state: Project[],
  action: WorkspaceAction,
): Project[] {
  switch (action.type) {
    case "addProject":
      // Newest first, so a new project is at the top of the homepage
      return [action.project, ...state]
    case "removeProject":
      return state.filter((p) => p.id !== action.id)
    case "updateProject":
      return state.map((p) =>
        p.id === action.id ? projectReducer(p, action.action) : p,
      )
  }
}

export default workspaceReducer
