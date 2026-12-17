import "./App.css"
import TaskList from "./components/TaskList"
import TaskForm from "./components/TaskForm"
import Toolbar from "./components/Toolbar"
import Timeline from "./components/Timeline"
import ZoomControl from "./components/ZoomControl"
import { sampleProject } from "./data/sampleProject"
import { useEffect, useReducer, useState } from "react"
import projectReducer from "./state/projectReducer"
import { loadProject, saveProject } from "./storage/projectStorage"
import type { Zoom } from "./utils/timeline"

function App() {
  // The third argument runs once on startup: use saved data if there is any
  const [project, dispatch] = useReducer(
    projectReducer,
    sampleProject,
    (fallback) => loadProject() ?? fallback,
  )
  const [editingId, setEditingId] = useState<string | null>(null)
  const [zoom, setZoom] = useState<Zoom>("week")

  // Save after every change to the project
  useEffect(() => {
    saveProject(project)
  }, [project])

  // Look the task up from state, so the form always edits the current version
  const editingTask = project.tasks.find((t) => t.id === editingId)

  function handleDelete(id: string) {
    dispatch({ type: "removeTask", id })
    if (id === editingId) setEditingId(null)
  }

  return (
    <>
      <header className="app-header">
        <h1>Mapplan</h1>
        <Toolbar
          project={project}
          onReplace={(next) => {
            dispatch({ type: "replaceProject", project: next })
            setEditingId(null)
          }}
        />
      </header>

      <div className="project-bar">
        <input
          className="project-name"
          aria-label="Project name"
          value={project.name}
          onChange={(e) =>
            dispatch({ type: "renameProject", name: e.target.value })
          }
        />
        <ZoomControl zoom={zoom} onChange={setZoom} />
      </div>

      <Timeline
        tasks={project.tasks}
        zoom={zoom}
        onTaskChange={(task) => dispatch({ type: "updateTask", task })}
        onEdit={setEditingId}
      />

      <TaskList
        tasks={project.tasks}
        onEdit={setEditingId}
        onDelete={handleDelete}
      />
      <TaskForm
        key={editingTask?.id ?? "new"}
        initialTask={editingTask}
        allTasks={project.tasks}
        onSubmit={(task) => {
          if (editingTask) {
            dispatch({ type: "updateTask", task })
            setEditingId(null)
          } else {
            dispatch({ type: "addTask", task })
          }
        }}
        onCancel={() => setEditingId(null)}
      />
    </>
  )
}

export default App
