// Colours of charts and dots. They come from styles/index.css, which has a set for each theme.
const color = (name) => 'var(--color-' + name + ')'

export const COLORS = {
  leaf: color('leaf'),
  sprout: color('sprout'),
  rose: color('rose'),
  apricot: color('apricot'),
  sky: color('sky'),
  plum: color('plum'),
  teal: color('teal'),
  sun: color('sun'),
  grey: color('ink-3'),
}

/** For a chart with many parts, always handed out in this order: neighbours stay easy to tell apart. */
export const CHART_COLORS = ['leaf', 'sprout', 'rose', 'apricot', 'sky', 'plum', 'sun', 'teal'].map((name) => COLORS[name])

export const ATTENDANCE_COLORS = { Present: COLORS.leaf, Late: COLORS.sun, Excused: COLORS.sky, Absent: COLORS.rose }

/** The tone of an attendance status in pills and calendar days, the worst one first. */
export const ATTENDANCE_TONES = { Absent: 'rose', Late: 'amber', Excused: 'sky', Present: 'green' }

/** The colour of a bar or ring that belongs to a tone such as the one standing() gives. */
export const TONE_COLORS = { green: COLORS.leaf, amber: COLORS.sun, rose: COLORS.rose, sky: COLORS.sky, grey: COLORS.grey }
