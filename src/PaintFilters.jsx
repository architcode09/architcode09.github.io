// Shared SVG paint: an ink-brush edge and a blood-moon gradient.
export default function PaintFilters() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <radialGradient id="blood-moon" cx=".42" cy=".36" r=".68">
          <stop stopColor="#e2603a" />
          <stop offset=".5" stopColor="#a52a20" />
          <stop offset="1" stopColor="#3a0a0e" />
        </radialGradient>
        <filter id="brush" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".012 .09" numOctaves="3" seed="9" />
          <feDisplacementMap in="SourceGraphic" scale="9" />
        </filter>
      </defs>
    </svg>
  )
}
