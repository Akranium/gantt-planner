import "./App.css"
import { useEffect, useReducer } from "react"
import { sampleProject } from "./data/sampleProject"
import HomePage from "./pages/HomePage"
import ProjectPage from "./pages/ProjectPage"
import { useHashRoute } from "./state/useHashRoute"
import workspaceReducer from "./state/workspaceReducer"
import { loadProjects, saveProjects } from "./storage/projectStorage"
import { HOME_HASH } from "./utils/route"

function App() {
  // The third argument runs once on startup: use saved projects if there
  // are any, otherwise start with the sample project
  const [projects, dispatch] = useReducer(
    workspaceReducer,
    [sampleProject],
    (fallback) => loadProjects() ?? fallback,
  )
  const route = useHashRoute()
  const project =
    route.page === "project"
      ? projects.find((p) => p.id === route.projectId)
      : undefined

  // Save after every change
  useEffect(() => {
    saveProjects(projects)
  }, [projects])

  // An address for a project that doesn't exist (deleted, or a typo):
  // go to the homepage. replace() keeps it out of the back-button history.
  const missing = route.page === "project" && !project
  useEffect(() => {
    if (missing) window.location.replace(HOME_HASH)
  }, [missing])

  // The browser tab shows the project's name
  const title = project ? `${project.name || "Untitled"} – Mapplan` : "Mapplan"
  useEffect(() => {
    document.title = title
  }, [title])

  // Each page starts at the top
  const pageKey = project?.id ?? "home"
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pageKey])

  if (project) {
    return (
      <ProjectPage
        key={project.id} // a fresh page (zoom, pop-up) for each project
        project={project}
        dispatch={(action) =>
          dispatch({ type: "updateProject", id: project.id, action })
        }
      />
    )
  }

  return (
    <HomePage
      projects={projects}
      onAdd={(newProject) =>
        dispatch({ type: "addProject", project: newProject })
      }
      onDelete={(id) => dispatch({ type: "removeProject", id })}
    />
  )
}

export default App
