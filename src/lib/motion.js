// How things move. The same few springs everywhere make the app feel like one piece.
export const spring = { type: 'spring', stiffness: 420, damping: 32 }

/** A bar that fills up from the left. */
export const fillUp = (delay = 0) => ({ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] })

/** A row of a list rising into place, a moment after the one above it. The rows added later are simply there. */
export const rowIn = (index) => index < 40 && ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: Math.min(index * 0.018, 0.4), duration: 0.25 },
})
