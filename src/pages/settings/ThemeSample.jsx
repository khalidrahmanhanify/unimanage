import { useId } from 'react'

const LOOKS = {
  light: { page: '#ffffff', panel: '#f5f5f2', card: '#ffffff', line: '#e5e4df', text: '#cfcdc7', brand: '#2e7918', title: '#256614' },
  dark: { page: '#1e221b', panel: '#141712', card: '#1e221b', line: '#30352b', text: '#4a5043', brand: '#37831f', title: '#a9d690' },
}

function App({ page, panel, card, line, text, brand, title }) {
  return (
    <>
      <rect width="240" height="136" fill={page} />
      <path d="M24 34a10 10 0 0 1 10-10H240V136H24z" fill={panel} />
      <circle cx="12" cy="12" r="4" fill={brand} />
      {[34, 48, 62, 76].map((y, index) => <rect key={y} x="8" y={y} width="8" height="8" rx="2.5" fill={index ? text : brand} />)}
      <rect x="26" y="9" width="30" height="6" rx="3" fill={title} />
      <rect x="150" y="6" width="46" height="12" rx="6" fill={page} stroke={line} />
      <rect x="202" y="6" width="28" height="12" rx="6" fill={brand} />
      <rect x="40" y="36" width="52" height="8" rx="4" fill={title} />
      <rect x="40" y="49" width="78" height="4" rx="2" fill={text} />
      {[40, 104, 168].map((x) => (
        <g key={x}>
          <rect x={x} y="62" width="56" height="26" rx="6" fill={card} stroke={line} strokeWidth="0.75" />
          <rect x={x + 8} y="69" width="18" height="5" rx="2.5" fill={title} />
          <rect x={x + 8} y="78" width="34" height="3" rx="1.5" fill={text} />
        </g>
      ))}
      <rect x="40" y="96" width="184" height="52" rx="7" fill={card} stroke={line} strokeWidth="0.75" />
      {[108, 122].map((y) => (
        <g key={y}>
          <rect x="50" y={y - 4} width="9" height="9" rx="3" fill={brand} />
          <rect x="66" y={y - 1.5} width="50" height="3.5" rx="1.75" fill={text} />
          <rect x="176" y={y - 1.5} width="36" height="3.5" rx="1.75" fill={text} />
        </g>
      ))}
    </>
  )
}

/** A small drawing of the app in light or dark, or half of each for "system". */
export default function ThemeSample({ look }) {
  const id = useId()
  return (
    <svg viewBox="0 0 240 136" className="block w-full" aria-hidden="true">
      <App {...LOOKS[look === 'dark' ? 'dark' : 'light']} />
      {look === 'system' && (
        <>
          <clipPath id={id}><path d="M150 0H240V136H90z" /></clipPath>
          <g clipPath={'url(#' + id + ')'}><App {...LOOKS.dark} /></g>
        </>
      )}
    </svg>
  )
}
