import { useRef, type ChangeEvent } from "react"
import type { Project } from "../types"
import { exportProject, importProject } from "../storage/fileTransfer"
import { CURRENT_VERSION } from "../storage/projectStorage"

type ToolbarProps = {
  project: Project
  onReplace: (project: Project) => void
}

function Toolbar({ project, onReplace }: ToolbarProps) {
  // The real file input is hidden; the Import button clicks it for us
  const fileInput = useRef<HTMLInputElement>(null)

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    // Reset so choosing the same file again still triggers onChange
    e.target.value = ""
    if (!file) return

    const result = await importProject(file)
    if ("error" in result) {
      alert(result.error)
      return
    }
    if (confirm(`Replace "${project.name}" with "${result.project.name}"?`)) {
      onReplace(result.project)
    }
  }

  function handleNew() {
    if (!confirm(`Start a new project? "${project.name}" will be replaced.`)) {
      return
    }
    onReplace({
      id: crypto.randomUUID(),
      name: "Untitled project",
      version: CURRENT_VERSION,
      tasks: [],
    })
  }

  return (
    <div className="toolbar">
      <button onClick={handleNew}>New project</button>
      <button onClick={() => fileInput.current?.click()}>Import JSON</button>
      <button onClick={() => exportProject(project)}>Export JSON</button>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={handleFile}
      />
    </div>
  )
}

export default Toolbar
