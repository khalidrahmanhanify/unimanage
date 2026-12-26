// A small illustrated portrait for everyone, drawn from the student or teacher number, so the same
// person always looks the same. No photos are stored.
import { memo } from 'react'
import { UserRound } from 'lucide-react'
import { cx } from '../lib/cx'
import { person as nameOf } from '../lib/records'

const BACKGROUNDS = ['#2e7918', '#b9e37a', '#e8566c', '#f3d2a6', '#dff0cc', '#3f8f2a', '#f6b7a8', '#cfe8f2']
const SKIN = ['#f1c9a5', '#e0ac7e', '#c98e62', '#a87147', '#f6d7bb']
const HAIR = ['#1f1a17', '#33241b', '#4a3120', '#2a2422', '#6b4a2f']
const GREY_HAIR = '#8f8b86'
const SHIRTS = ['#ffffff', '#f4f1e8', '#1c5010', '#b9e37a', '#2b2a28', '#e8566c', '#f1b24a', '#4f86e8']
const SCARVES = ['#f4f1e8', '#1c5010', '#b0559f', '#2b2a28', '#e9c46a', '#7aa7d9']

/** A tiny deterministic generator: the same id always gives the same picks. */
function picker(seed) {
  let state = (seed * 2654435761) >>> 0
  return (list) => {
    state = (Math.imul(state ^ (state >>> 15), 2246822507) + 0x9e3779b9) >>> 0
    return list[state % list.length]
  }
}

function darken(hex, amount) {
  const number = parseInt(hex.slice(1), 16)
  const part = (shift) => Math.max(0, Math.round(((number >> shift) & 255) * (1 - amount)))
  return 'rgb(' + part(16) + ' ' + part(8) + ' ' + part(0) + ')'
}

const Portrait = memo(function Portrait({ seed, gender, older }) {
  const pick = picker(seed)
  const back = pick(BACKGROUNDS)
  const skin = pick(SKIN)
  let shirt = pick(SHIRTS)
  if (shirt === back) shirt = '#ffffff'
  const hair = older && seed % 4 === 0 ? GREY_HAIR : pick(HAIR)
  const style = gender === 'Female'
    ? pick(['long', 'scarf', 'bun', 'scarf', 'bob'])
    : pick(['crop', 'beard', 'side', 'crop', 'beard-full'])
  const scarf = pick(SCARVES.filter((color) => color !== back))
  const neck = darken(skin, 0.1)
  const covered = style === 'scarf'
  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
      <rect width="64" height="64" fill={back} />

      {/* hair that falls behind the shoulders */}
      {style === 'long' && <path d="M15.5 31C13 13.5 23.5 8 32 8s19 5.5 16.5 23l1.3 17.5c-4 2.3-9.3.5-9.8-2.5H24c-.5 3-5.8 4.8-9.8 2.5z" fill={hair} />}
      {style === 'bob' && <path d="M17 30C15 14 24 9 32 9s17 5 15 21l.5 9.5c-3 1.8-7 .8-8-1.5H24.5c-1 2.3-5 3.3-8 1.5z" fill={hair} />}

      {/* shoulders, neck and head */}
      <path d="M6 64c0-12.5 11.5-19 26-19s26 6.5 26 19z" fill={covered ? darken(scarf, 0.06) : shirt} />
      {!covered && <path d="M25.5 45.5 32 54l6.5-8.5c-2-.4-4.2-.5-6.5-.5s-4.5.1-6.5.5z" fill={neck} />}
      {!covered && <rect x="27" y="35" width="10" height="13" rx="4.5" fill={neck} />}
      {covered && <path d="M14.5 35C11.5 14.5 23 7.5 32 7.5S52.5 14.5 49.5 35c-.3 6.5 2.5 11 6 14.5L32 56 8.5 49.5c3.5-3.5 6.3-8 6-14.5z" fill={scarf} />}
      <ellipse cx="32" cy={covered ? 28 : 27} rx={covered ? 9.6 : 11} ry={covered ? 11.2 : 12.6} fill={skin} />

      {/* hair on top */}
      {style === 'crop' && <path d="M20.7 26C19 14.5 26 10.5 32 10.5S45 14.5 43.3 26c-1.3-5-4.8-7.3-11.3-7.3S22 21 20.7 26z" fill={hair} />}
      {style === 'side' && <path d="M20.7 27C18.5 14 26 10 33 10.5c6.5.4 12 4.5 10.3 16-1-4.3-3.3-6.8-6.8-7.8-4.5 2.8-10.3 3.3-13.5 2.5-1.2 1.5-2 3.5-2.3 5.8z" fill={hair} />}
      {(style === 'beard' || style === 'beard-full') && (
        <>
          <path d="M20.7 25.5C19.5 14.5 26 10.8 32 10.8s12.5 3.7 11.3 14.7c-1.5-4.5-5-6.5-11.3-6.5s-9.8 2-11.3 6.5z" fill={hair} />
          <path
            d={style === 'beard-full'
              ? 'M21 27.5c0 9.5 5.5 14 11 14s11-4.5 11-14c-1.8 4.5-4.3 6.3-7.3 6.5-1.2-1.2-2.4-1.7-3.7-1.7s-2.5.5-3.7 1.7c-3-.2-5.5-2-7.3-6.5z'
              : 'M22.5 31c1 6.5 5 10.5 9.5 10.5s8.5-4 9.5-10.5c-2 3.5-4 4.5-6 4.7-1-1-2.2-1.4-3.5-1.4s-2.5.4-3.5 1.4c-2-.2-4-1.2-6-4.7z'}
            fill={hair}
          />
        </>
      )}
      {(style === 'long' || style === 'bob') && <path d="M20.8 27C19.5 15.5 26 11.5 32 11.5s12.5 4 11.2 15.5c-2-5.5-6.2-8.8-11.7-9-3.5 3.8-7.2 6-10.7 9z" fill={hair} />}
      {style === 'bun' && (
        <>
          <circle cx="32" cy="9.5" r="5.8" fill={hair} />
          <path d="M20.8 27C19.3 15.5 26 12 32 12s12.7 3.5 11.2 15c-1.7-4.8-5.2-7.5-11.2-7.5S22.5 22.2 20.8 27z" fill={hair} />
        </>
      )}
      {covered && <path d="M22.4 26c0-7.5 4.6-10.8 9.6-10.8s9.6 3.3 9.6 10.8c-2.5-3.8-5.6-5.5-9.6-5.5s-7.1 1.7-9.6 5.5z" fill={darken(scarf, 0.1)} />}
    </svg>
  )
})

/** The person at the desk: whoever is signed in, under a graduation cap. */
const Office = memo(function Office() {
  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
      <rect width="64" height="64" fill="#2e7918" />
      <path d="M6 64c0-12.5 11.5-19 26-19s26 6.5 26 19z" fill="#1c5010" />
      <path d="M25.5 45.5 32 54l6.5-8.5c-2-.4-4.2-.5-6.5-.5s-4.5.1-6.5.5z" fill="#ca9a71" />
      <rect x="27" y="35" width="10" height="13" rx="4.5" fill="#ca9a71" />
      <ellipse cx="32" cy="28.5" rx="11" ry="12.6" fill="#e0ac7e" />
      <path d="M20.5 28.5V19h23v9.5c-1.4-4.3-3.4-6.2-5.5-6.2H26c-2.1 0-4.1 1.9-5.5 6.2z" fill="#33241b" />
      <path d="M20.5 14.5h23v6.8c-3-1.7-7-2.4-11.5-2.4s-8.5.7-11.5 2.4z" fill="#1f1e1c" />
      <path d="M32 5.5 54 13.5 32 21.5 10 13.5z" fill="#2b2a28" />
      <path d="M51.5 14.4v8.6" stroke="#e9c46a" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="51.5" cy="24.5" r="2.3" fill="#e9c46a" />
    </svg>
  )
})

/** The portrait of a row from students or teachers. With `office` it is the person signed in. */
export default function Avatar({ person, office, size = 40, ring, className, style }) {
  const teaches = person?.teacher_id != null
  const seed = teaches ? Number(person.teacher_id) + 500 : Number(person?.student_id)
  return (
    <span
      className={cx('inline-block shrink-0 overflow-hidden', ring && 'ring-[3px] ring-card', className)}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.3), ...style }}
    >
      {office
        ? <Office />
        : seed && person.gender
          ? <Portrait seed={seed} gender={person.gender} older={teaches} />
          : <span className="grid size-full place-items-center bg-fog text-ink-3"><UserRound size={Math.round(size * 0.5)} /></span>}
    </span>
  )
}

/** A few overlapping portraits, with "+3" when there are more. */
export function AvatarStack({ people, max = 5, size = 32 }) {
  const shown = people.slice(0, max)
  const rest = people.length - shown.length
  const overlap = -size * 0.28
  return (
    <span className="inline-flex items-center">
      {shown.map((row, index) => (
        <span key={row.student_id ?? row.teacher_id} title={nameOf(row)} className="flex" style={{ marginLeft: index ? overlap : 0 }}>
          <Avatar person={row} size={size} ring />
        </span>
      ))}
      {rest > 0 && (
        <span
          className="num grid place-items-center bg-fog text-[12px] font-bold text-ink-2 ring-[3px] ring-card"
          style={{ width: size, height: size, borderRadius: Math.round(size * 0.3), marginLeft: overlap }}
        >
          +{rest}
        </span>
      )}
    </span>
  )
}
