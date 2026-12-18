import "./App.css"
import TaskList from "./components/TaskList"
import TaskForm from "./components/TaskForm"
import Toolbar from "./components/Toolbar"
import Timeline from "./components/Timeline"
import ZoomControl from "./components/ZoomControl"
import Modal from "./components/Modal"
import { sampleProject } from "./data/sampleProject"
import { useEffect, useReducer, useState } from "react"
import projectReducer from "./state/projectReducer"
import { loadProject, saveProject } from "./storage/projectStorage"
import type { Zoom } from "./utils/timeline"

// Which pop-up form is open, if any
type FormState = { mode: "add" } | { mode: "edit"; taskId: string } | null

function App() {
  // The third argument runs once on startup: use saved data if there is any
  const [project, dispatch] = useReducer(
    projectReducer,
    sampleProject,
    (fallback) => loadProject() ?? fallback,
  )
  const [form, setForm] = useState<FormState>(null)
  const [zoom, setZoom] = useState<Zoom>("week")

  // Save after every change to the project
  useEffect(() => {
    saveProject(project)
  }, [project])

  // Look the task up from state, so the form always edits the current version
  const editingTask =
    form?.mode === "edit"
      ? project.tasks.find((t) => t.id === form.taskId)
      : undefined

  const openEdit = (taskId: string) => setForm({ mode: "edit", taskId })
  const closeForm = () => setForm(null)

  function handleDelete(id: string) {
    dispatch({ type: "removeTask", id })
    if (editingTask?.id === id) closeForm()
  }

  return (
    <>
      <header className="app-header">
        <h1 className="brand">
          {/* Logo: three staggered bars, like a tiny Gantt chart */}
          <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
            <rect
              className="logo-bar"
              x="2"
              y="4"
              width="10"
              height="4"
              rx="2"
            />
            <rect
              className="logo-bar"
              x="7"
              y="10"
              width="13"
              height="4"
              rx="2"
            />
            <rect
              className="logo-bar is-faint"
              x="12"
              y="16"
              width="10"
              height="4"
              rx="2"
            />
          </svg>
          Mapplan
        </h1>
        <Toolbar
          project={project}
          onReplace={(next) => {
            dispatch({ type: "replaceProject", project: next })
            closeForm()
          }}
        />
      </header>

      <div className="project-bar">
        {/* The pencil shows that the name can be edited */}
        <label className="project-name-field">
          <input
            className="project-name"
            aria-label="Project name"
            value={project.name}
            onChange={(e) =>
              dispatch({ type: "renameProject", name: e.target.value })
            }
          />
          <svg
            className="pencil"
            viewBox="0 0 16 16"
            width="14"
            height="14"
            aria-hidden="true"
          >
            <path d="M11.5 2.5l2 2L6 12l-2.75.75L4 10z" />
          </svg>
        </label>
        <div className="project-actions">
          <button className="primary" onClick={() => setForm({ mode: "add" })}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M8 3v10M3 8h10" />
            </svg>
            Add task
          </button>
          <ZoomControl zoom={zoom} onChange={setZoom} />
        </div>
      </div>

      <Timeline
        tasks={project.tasks}
        zoom={zoom}
        onTaskChange={(task) => dispatch({ type: "updateTask", task })}
        onEdit={openEdit}
      />

      <TaskList
        tasks={project.tasks}
        onEdit={openEdit}
        onCopy={(id) =>
          dispatch({ type: "copyTask", id, newId: crypto.randomUUID() })
        }
        onDelete={handleDelete}
      />

      {/* One pop-up for both adding and editing. The key gives each task
          (and "new") a fresh form. */}
      <Modal open={form !== null} onClose={closeForm}>
        <TaskForm
          key={editingTask?.id ?? "new"}
          initialTask={editingTask}
          allTasks={project.tasks}
          onSubmit={(task) => {
            dispatch({ type: editingTask ? "updateTask" : "addTask", task })
            closeForm()
          }}
          onCancel={closeForm}
        />
      </Modal>
    </>
  )
}

export default App
