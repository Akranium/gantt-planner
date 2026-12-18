import type { Project } from "../types"
import { parseProject } from "./projectStorage"

// Turns "My Project!" into "my-project" for a safe file name
function toFileName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return `${slug || "project"}.json`
}

// Downloads the project as a .json file
export function exportProject(project: Project): void {
  const json = JSON.stringify(project, null, 2)
  const blob = new Blob([json], { type: "application/json" })
  const url = URL.createObjectURL(blob)

  const link = document.createElement("a")
  link.href = url
  link.download = toFileName(project.name)
  link.click()

  // Free the memory once the browser has started the download
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

// Reads a chosen file; returns the project, or an error message
export async function importProject(
  file: File,
): Promise<{ project: Project } | { error: string }> {
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    return { error: "That file isn't valid JSON." }
  }

  const project = parseProject(data)
  if (project === null) {
    return { error: "That file isn't a Mapplan project, or it's damaged." }
  }
  return { project }
}
