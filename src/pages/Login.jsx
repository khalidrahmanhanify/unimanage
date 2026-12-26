import { useState } from 'react'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import Logo, { BookMark } from '../components/Logo'
import { Button, Field } from '../components/ui'

const LEAVES = [
  { x: '8%', y: '12%', size: 120, rotate: -18, delay: 0 },
  { x: '68%', y: '6%', size: 76, rotate: 24, delay: 0.6 },
  { x: '76%', y: '58%', size: 170, rotate: 16, delay: 0.2 },
  { x: '14%', y: '72%', size: 96, rotate: -12, delay: 0.9 },
  { x: '46%', y: '34%', size: 54, rotate: 30, delay: 0.4 },
]

/** Open books drifting across the green half of the page. */
function Leaves() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      {LEAVES.map((leaf, index) => (
        <motion.div
          key={leaf.x}
          className="absolute text-white/[0.07]"
          style={{ left: leaf.x, top: leaf.y }}
          initial={{ opacity: 0, scale: 0.6, rotate: leaf.rotate - 30 }}
          animate={{ opacity: 1, scale: 1, rotate: leaf.rotate, y: [0, -14, 0] }}
          transition={{
            opacity: { duration: 0.9, delay: leaf.delay },
            scale: { type: 'spring', stiffness: 60, damping: 14, delay: leaf.delay },
            rotate: { type: 'spring', stiffness: 40, damping: 12, delay: leaf.delay },
            y: { duration: 7 + index, repeat: Infinity, ease: 'easeInOut', delay: leaf.delay },
          }}
        >
          <BookMark size={leaf.size} vein="rgb(21 61 12 / 0.55)" />
        </motion.div>
      ))}
    </div>
  )
}

const list = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.2 } } }
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 28 } },
}

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [problem, setProblem] = useState('')

  const submit = (event) => {
    event.preventDefault()
    if (!username.trim() || !password) return setProblem('Enter your user name and password.')
    if (onLogin(username, password)) return
    setProblem('That user name and password do not match. Check both and try again.')
    setPassword('')
    document.getElementById('password').focus()
  }

  return (
    <main className="grid grid-cols-1 min-h-dvh bg-card lg:grid-cols-[1.05fr_1fr]">
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between"
        style={{ backgroundImage: 'radial-gradient(120% 90% at 0% 0%, #2e7918 0%, #1c5010 60%, #153d0c 100%)' }}
      >
        <Leaves />
        <motion.div className="relative" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Logo white size={30} />
        </motion.div>
        <div className="relative max-w-lg">
          <motion.h1
            className="display text-[56px] !leading-[1.04]"
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.25 }}
          >
            Students, classes, marks and fees, kept in one place.
          </motion.h1>
          <motion.p
            className="mt-5 max-w-md text-[17px] leading-relaxed text-white/80"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.5 }}
          >
            Enroll a student, take attendance, enter marks and record a payment. Every page reads the same
            Oracle database, so each of them shows the change at once.
          </motion.p>
        </div>
        <motion.p className="relative text-[13px] text-white/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
          Oracle Database through Oracle REST Data Services
        </motion.p>
      </motion.section>

      <section className="flex items-center justify-center p-6 sm:p-10">
        <motion.div className="w-full max-w-[420px]" initial="hidden" animate="show" variants={list}>
          <motion.div variants={item} className="mb-8 lg:hidden"><Logo size={28} /></motion.div>
          <motion.h2 variants={item} className="display text-[34px] text-leaf-700">Sign in</motion.h2>
          <motion.p variants={item} className="mt-1.5 text-ink-2">Use the administrator account of the university office.</motion.p>

          <form onSubmit={submit} className="mt-7 grid grid-cols-1 gap-4" noValidate>
            <motion.div variants={item}>
              <Field id="username" label="User name">
                <input
                  id="username"
                  className="field !h-12"
                  autoComplete="username"
                  autoFocus
                  spellCheck={false}
                  value={username}
                  onChange={(event) => { setUsername(event.target.value); setProblem('') }}
                />
              </Field>
            </motion.div>
            <motion.div variants={item}>
              <Field id="password" label="Password">
                <div className="relative">
                  <input
                    id="password"
                    className="field !h-12 !pr-12"
                    type={shown ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => { setPassword(event.target.value); setProblem('') }}
                  />
                  <button
                    type="button"
                    aria-label={shown ? 'Hide password' : 'Show password'}
                    onClick={() => setShown(!shown)}
                    className="absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-fog hover:text-ink"
                  >
                    {shown ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </Field>
            </motion.div>

            <AnimatePresence>
              {problem && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden rounded-xl bg-rose-soft px-4 text-[13.5px] font-medium text-rose-deep"
                >
                  <span className="block py-2.5">{problem}</span>
                </motion.p>
              )}
            </AnimatePresence>

            <motion.div variants={item}>
              <Button type="submit" variant="primary" size="lg" full>Sign in <ArrowRight size={17} /></Button>
            </motion.div>
          </form>
        </motion.div>
      </section>
    </main>
  )
}
