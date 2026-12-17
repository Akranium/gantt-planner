import "./App.css"
import TaskList from "./components/TaskList"
import TaskForm from "./components/TaskForm"
import { sampleProject } from "./data/sampleProject"
import { useEffect, useReducer, useState } from "react"
import projectReducer from "./state/projectReducer"
import { loadProject, saveProject } from "./storage/projectStorage"

function App() {
  // The third argument runs once on startup: use saved data if there is any
  const [project, dispatch] = useReducer(
    projectReducer,
    sampleProject,
    (fallback) => loadProject() ?? fallback,
  )
  const [editingId, setEditingId] = useState<string | null>(null)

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
      <h1>Mapplan</h1>
      <h2>{project.name}</h2>
      <TaskList
        tasks={project.tasks}
        onEdit={setEditingId}
        onDelete={handleDelete}
      />
      <TaskForm
        key={editingTask?.id ?? "new"}
        initialTask={editingTask}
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
