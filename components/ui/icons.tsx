// أيقونات خطّية بسيطة (بديل الإيموجي في الواجهة الجديدة)
type P = { size?: number; color?: string; className?: string }
const stroke = (size: number, color: string, w = 2.4) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: w,
  strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
})

export const StarIcon = ({ size = 24, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#FFB703" aria-hidden="true" className={className}>
    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" stroke="#FF9F1C" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
)
export const LockIcon = ({ size = 22, color = '#3A2D63', className }: P) => (
  <svg {...stroke(size, color)} className={className}><rect x="5" y="11" width="14" height="10" rx="3" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
)
// في الواجهة العربية (RTL) سهم الرجوع يشير لليمين
export const BackIcon = ({ size = 22, color = '#3A2D63' }: P) => <svg {...stroke(size, color, 3)}><path d="M9 5l7 7-7 7" /></svg>
export const ForwardIcon = ({ size = 20, color = '#6B6290' }: P) => <svg {...stroke(size, color, 3)}><path d="M15 5l-7 7 7 7" /></svg>
export const PlayIcon = ({ size = 18, color = '#3A2D63' }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true"><path d="M18 4L6 12l12 8z" /></svg>
export const PauseIcon = ({ size = 14, color = '#fff' }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5" /><rect x="14" y="5" width="4" height="14" rx="1.5" /></svg>
export const SpeakerIcon = ({ size = 22, color = '#3A2D63' }: P) => <svg {...stroke(size, color)}><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M17 8.5a5 5 0 0 1 0 7" /></svg>
export const SearchIcon = ({ size = 22, color = '#6B6290' }: P) => <svg {...stroke(size, color, 2.6)}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
export const CloseIcon = ({ size = 20, color = '#3A2D63' }: P) => <svg {...stroke(size, color, 3)}><path d="M6 6l12 12M18 6L6 18" /></svg>
export const CheckIcon = ({ size = 14, color = '#3A2D63' }: P) => <svg {...stroke(size, color, 3.4)}><path d="M5 12.5l4.5 4.5L19 7" /></svg>
export const CrownIcon = ({ size = 28, color = '#3A2D63' }: P) => <svg {...stroke(size, color)}><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" /></svg>
export const HeartIcon = ({ size = 24, color = '#3A2D63' }: P) => <svg {...stroke(size, color)}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
export const SparkleIcon = ({ size = 22, color = '#3A2D63' }: P) => <svg {...stroke(size, color, 2.6)}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /></svg>
export const GlobeIcon = ({ size = 28, color = '#3A2D63' }: P) => <svg {...stroke(size, color, 2.2)}><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></svg>
export const BookIcon = ({ size = 28, color = '#3A2D63' }: P) => <svg {...stroke(size, color, 2.2)}><path d="M4 19a2 2 0 0 1 2-2h13V3H6a2 2 0 0 0-2 2z" /><path d="M6 21h13" /><path d="M12 7v6M9 10h6" /></svg>
export const PrevIcon = ({ size = 16 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="#3A2D63" stroke="#3A2D63" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 5v14M4 5l11 7L4 19z" /></svg>
export const NextIcon = ({ size = 16 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="#3A2D63" stroke="#3A2D63" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 5v14M20 5L9 12l11 7z" /></svg>

export const NavIcons = {
  home: (c: string) => <svg {...stroke(24, c)}><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>,
  learn: (c: string) => <svg {...stroke(24, c)}><path d="M4 19a2 2 0 0 1 2-2h13V3H6a2 2 0 0 0-2 2z" /><path d="M6 21h13" /></svg>,
  explore: (c: string) => <svg {...stroke(24, c)}><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></svg>,
  games: (c: string) => <svg {...stroke(24, c)}><rect x="2" y="7" width="20" height="11" rx="5" /><path d="M7 12.5h4M9 10.5v4" /><circle cx="16" cy="11.5" r="1" /><circle cx="18.2" cy="13.8" r="1" /></svg>,
  me: (c: string) => <svg {...stroke(24, c)}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>,
}
