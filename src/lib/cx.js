/** Joins class names and leaves out what is empty or false. */
export const cx = (...names) => names.filter(Boolean).join(' ')
