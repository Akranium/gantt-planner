import { ZOOM_LEVELS, type Zoom } from "../utils/timeline"

type ZoomControlProps = {
  zoom: Zoom
  onChange: (zoom: Zoom) => void
}

const LABELS: Record<Zoom, string> = {
  day: "Day",
  week: "Week",
  month: "Month",
}

function ZoomControl({ zoom, onChange }: ZoomControlProps) {
  return (
    <div className="zoom-control" role="group" aria-label="Zoom">
      {ZOOM_LEVELS.map((level) => (
        <button
          key={level}
          aria-pressed={level === zoom}
          onClick={() => onChange(level)}
        >
          {LABELS[level]}
        </button>
      ))}
    </div>
  )
}

export default ZoomControl
