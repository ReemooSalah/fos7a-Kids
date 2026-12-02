// فسحي — الشمس المبتسمة، شخصية التطبيق الثابتة
export default function Mascot({ size = 96, explorer = false, className = '' }: { size?: number; explorer?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="فسحي، صديق التطبيق" className={className}>
      <g stroke="#FF9F1C" strokeWidth="7" strokeLinecap="round">
        <line x1="50" y1="5" x2="50" y2="14" />
        <line x1="50" y1="86" x2="50" y2="95" />
        <line x1="5" y1="50" x2="14" y2="50" />
        <line x1="86" y1="50" x2="95" y2="50" />
        <line x1="18" y1="18" x2="24" y2="24" />
        <line x1="82" y1="18" x2="76" y2="24" />
        <line x1="18" y1="82" x2="24" y2="76" />
        <line x1="82" y1="82" x2="76" y2="76" />
      </g>
      <circle cx="50" cy="52" r="33" fill="#FFB703" />
      <ellipse cx="38" cy="38" rx="13" ry="7" fill="#FFD25A" transform="rotate(-30 38 38)" />
      <ellipse cx="40" cy="52" rx="4.2" ry="5.2" fill="#3A2D63" />
      <ellipse cx="60" cy="52" rx="4.2" ry="5.2" fill="#3A2D63" />
      <circle cx="41.5" cy="50" r="1.5" fill="#fff" />
      <circle cx="61.5" cy="50" r="1.5" fill="#fff" />
      <circle cx="31" cy="62" r="5" fill="#FF8FA3" opacity="0.85" />
      <circle cx="69" cy="62" r="5" fill="#FF8FA3" opacity="0.85" />
      <path d="M42 63 Q50 71 58 63" fill="none" stroke="#3A2D63" strokeWidth="4" strokeLinecap="round" />
      {explorer && (
        <>
          <ellipse cx="50" cy="30" rx="34" ry="7" fill="#9A5B3C" />
          <path d="M30 30 Q50 2 70 30 Z" fill="#B97A4B" />
          <rect x="31" y="24" width="38" height="5" rx="2.5" fill="#7A4528" />
        </>
      )}
    </svg>
  )
}
