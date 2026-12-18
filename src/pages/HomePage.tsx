import { useRef, useState, type ChangeEvent, type SubmitEvent } from "react"
import Modal from "../components/Modal"
import { importProject } from "../storage/fileTransfer"
import { CURRENT_VERSION } from "../storage/projectStorage"
import type { Project } from "../types"
import {
  formatDisplayDate,
  getProjectRange,
  projectProgress,
} from "../utils/dates"
import { HOME_HASH, projectHash } from "../utils/route"

type HomePageProps = {
  projects: Project[]
  onAdd: (project: Project) => void
  onDelete: (id: string) => void
}

const DEFAULT_NAME = "Untitled project"

function HomePage({ projects, onAdd, onDelete }: HomePageProps) {
  const [creating, setCreating] = useState(false)
  // The real file input is hidden; the Import button clicks it for us
  const fileInput = useRef<HTMLInputElement>(null)

  function handleCreate(name: string) {
    const project: Project = {
      id: crypto.randomUUID(),
      name: name.trim() || DEFAULT_NAME,
      version: CURRENT_VERSION,
      tasks: [],
    }
    onAdd(project)
    setCreating(false)
    window.location.hash = projectHash(project.id) // open it straight away
  }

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
    // Importing adds a project. If one with the same id is already here
    // (e.g. a backup of it), the import gets a new id and is kept as well.
    const taken = projects.some((p) => p.id === result.project.id)
    onAdd(
      taken ? { ...result.project, id: crypto.randomUUID() } : result.project,
    )
  }

  function handleDelete(project: Project) {
    const message =
      `Delete "${project.name}"? This can't be undone.\n\n` +
      "Export it first if you'd like to keep a backup."
    if (confirm(message)) onDelete(project.id)
  }

  return (
    <>
      <header className="app-header">
        <h1 className="brand">
          <a href={HOME_HASH}>Mapplan</a>
        </h1>
        <div className="toolbar">
          <button onClick={() => fileInput.current?.click()}>
            Import JSON
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={handleFile}
          />
        </div>
      </header>

      <div className="home-bar">
        <h2>
          Projects <span className="count">{projects.length}</span>
        </h2>
        <button className="primary" onClick={() => setCreating(true)}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M8 3v10M3 8h10" />
          </svg>
          New project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="home-empty">
          <p>No projects yet.</p>
          <p className="muted">
            Create one, or import a project you exported before.
          </p>
        </div>
      ) : (
        <ul className="project-grid">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onDelete={() => handleDelete(project)}
            />
          ))}
        </ul>
      )}

      <Modal open={creating} onClose={() => setCreating(false)}>
        <NewProjectForm
          onCreate={handleCreate}
          onCancel={() => setCreating(false)}
        />
      </Modal>
    </>
  )
}

// One project on the homepage. The whole card is a link to the project;
// the delete button sits above the link so it can be clicked on its own.
function ProjectCard({
  project,
  onDelete,
}: {
  project: Project
  onDelete: () => void
}) {
  const range = getProjectRange(project.tasks)
  const progress = projectProgress(project.tasks)
  const taskCount = project.tasks.length
  return (
    <li className="project-card">
      <a className="project-card-link" href={projectHash(project.id)}>
        {project.name || DEFAULT_NAME}
      </a>
      <p className="project-card-meta">
        {taskCount === 0
          ? "No tasks yet"
          : `${taskCount} ${taskCount === 1 ? "task" : "tasks"}`}
        {range && (
          <>
            {" · "}
            {formatDisplayDate(range.start)} – {formatDisplayDate(range.end)}
          </>
        )}
      </p>
      <span className="progress-cell">
        <span
          className={
            progress >= 100 ? "progress-track is-done" : "progress-track"
          }
          aria-hidden="true"
        >
          <span className="progress-fill" style={{ width: `${progress}%` }} />
        </span>
        {progress}%
      </span>
      <button
        className="ghost danger icon-button project-card-delete"
        aria-label={`Delete ${project.name || DEFAULT_NAME}`}
        title="Delete project"
        onClick={onDelete}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 8.5h6l.5-8.5" />
        </svg>
      </button>
    </li>
  )
}

function NewProjectForm({
  onCreate,
  onCancel,
}: {
  onCreate: (name: string) => void
  onCancel: () => void
}) {
  const [name, setName] = useState("")

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    onCreate(name)
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <h3>New project</h3>
        <button
          type="button"
          className="ghost icon-button"
          aria-label="Close"
          onClick={onCancel}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
      <label className="span-2">
        Name
        <input
          value={name}
          placeholder={DEFAULT_NAME}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="form-actions">
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit">Create project</button>
      </div>
    </form>
  )
}

export default HomePage
