// The page to show, read from the part of the address after "#":
//   #/          the homepage (also any address it doesn't recognise)
//   #/p/<id>    one project
// Using the "#" part needs no server setup: Vercel always serves index.html.
export type Route = { page: "home" } | { page: "project"; projectId: string }

export function parseRoute(hash: string): Route {
  const match = /^#\/p\/(.+)$/.exec(hash)
  if (match) {
    try {
      return { page: "project", projectId: decodeURIComponent(match[1]) }
    } catch {
      // Malformed % escapes: fall through to the homepage
    }
  }
  return { page: "home" }
}

export const HOME_HASH = "#/"

export function projectHash(projectId: string): string {
  return `#/p/${encodeURIComponent(projectId)}`
}
