import "./App.css"
import TaskList from "./components/TaskList"
import { sampleProject } from "./data/sampleProject"
import { useReducer } from "react"
import projectReducer from "./state/projectReducer"

function App() {
  const [project, dispatch] = useReducer(projectReducer, sampleProject)
  return (
    <>
      <h1>Mapplan</h1>
      <h2>{project.name}</h2>
      <TaskList
        tasks={project.tasks}
        onDelete={(id) => dispatch({ type: "removeTask", id: id })}
      />
    </>
  )
}

export default App
