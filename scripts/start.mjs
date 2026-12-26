// npm start: runs Oracle REST Data Services and the web app together. Ctrl+C stops both.
import { spawn, spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { createServer } from 'vite'
import { ordsAddress, ordsAnswers, ordsArgs, ordsEnv, ordsPath, root } from './oracle.mjs'

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
let ords
let web

async function startOrds() {
  if (await ordsAnswers()) {
    console.log('Oracle REST Data Services is already running')
    return
  }
  console.log('Starting Oracle REST Data Services, this takes a few seconds')
  ords = spawn(ordsPath(), ordsArgs('serve'), { env: { ...process.env, ...ordsEnv }, windowsHide: true })
  let log = ''
  const remember = chunk => { log = (log + chunk).slice(-4000) }
  ords.stdout.on('data', remember)
  ords.stderr.on('data', remember)
  let closed = false
  ords.on('close', () => { closed = true })

  for (let second = 0; second < 90; second += 1) {
    if (await ordsAnswers()) return
    if (closed) break
    await wait(1000)
  }
  throw new Error(`${ordsAddress()} does not answer. Is Oracle running, and did "npm run db:setup" finish?\n\n${log}`)
}

function stopOrds() {
  if (!ords) return
  // ords.exe runs Java as a second program, which would go on without it.
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(ords.pid), '/t', '/f'], { windowsHide: true })
  else ords.kill()
}

async function stop() {
  // First, because Windows gives a program little time once its window is closed.
  stopOrds()
  await web?.close()
  process.exit()
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stop)

try {
  await startOrds()
  web = await createServer({ configFile: join(root, 'vite.config.js'), root, server: { open: !process.argv.includes('--no-open') } })
  await web.listen()
  web.printUrls()
  console.log('\n  Press Ctrl+C to stop\n')
} catch (error) {
  console.error(`\nCould not start: ${error.message}\n`)
  stopOrds()
  process.exit(1)
}
