import "./App.css"
import TaskList from "./components/TaskList"
import { sampleProject } from "./data/sampleProject"

function App() {
  return (
    <>
      <h1>Mapplan</h1>
      <h2>{sampleProject.name}</h2>
      <TaskList tasks={sampleProject.tasks}></TaskList>
    </>
  )
}

export default App
