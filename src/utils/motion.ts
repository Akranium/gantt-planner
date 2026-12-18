// True when the person has asked their system for less motion. Animations
// started from code check this; CSS animations use the matching media
// query in index.css.
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}
