// Shared by the setup and start commands: where things are, and how to run SQL and ORDS.
import { spawn } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { delimiter, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'

export const root = dirname(dirname(fileURLToPath(import.meta.url)))
const settingsFile = join(root, '.env.oracle.local')

const defaults = {
  ORACLE_SERVICE: '//localhost:1521/orclpdb',
  ORDS_HOME: process.platform === 'win32' ? 'D:\\ORDS\\ords' : '/opt/ords',
  ORDS_CONFIG: process.platform === 'win32' ? 'D:\\ORDS\\config' : '/etc/ords/config',
  ORDS_PORT: '8181',
}

// Order of preference: a real environment variable, then .env.oracle.local, then the default.
export function settings() {
  const saved = existsSync(settingsFile) ? parseEnv(readFileSync(settingsFile, 'utf8')) : {}
  const merged = { ...defaults, ...saved }
  for (const name of [...Object.keys(defaults), 'UNIVERSITY_APP_PASSWORD']) {
    if (process.env[name]) merged[name] = process.env[name]
  }
  return merged
}

// SQL*Plus reads these inside double quotes, so letters and digits only.
export function newPassword() {
  const characters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const random = Array.from({ length: 26 }, () => characters[randomInt(characters.length)]).join('')
  return `Un${random}7`
}

export function appPassword() {
  const saved = settings().UNIVERSITY_APP_PASSWORD
  if (saved) return saved
  const password = newPassword()
  const heading = existsSync(settingsFile)
    ? '\n'
    : '# Made by "npm run db:setup". Stays on this computer: git ignores *.local files.\n'
  appendFileSync(settingsFile, `${heading}UNIVERSITY_APP_PASSWORD=${password}\n`, { mode: 0o600 })
  return password
}

function sqlplusPath() {
  const program = process.platform === 'win32' ? 'sqlplus.exe' : 'sqlplus'
  const folders = [
    process.env.ORACLE_HOME && join(process.env.ORACLE_HOME, 'bin'),
    ...(process.env.PATH ?? '').split(delimiter),
  ]
  const found = folders.filter(Boolean).map(folder => join(folder, program)).find(existsSync)
  if (!found) {
    throw new Error('SQL*Plus was not found. Set ORACLE_HOME to your Oracle folder and try again.')
  }
  return found
}

export function run(program, args, { input = '', env = {}, show = true } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, { env: { ...process.env, ...env }, windowsHide: true })
    let output = ''
    const collect = chunk => {
      output += chunk
      if (show) process.stdout.write(String(chunk).replace(/^(?=.)/gm, '   '))
    }
    child.stdout.on('data', collect)
    child.stderr.on('data', collect)
    child.on('error', reject)
    child.on('close', code => resolve({ code, output }))
    child.stdin.end(input)
  })
}

// Passwords travel through standard input, so they never show up in the list of
// running programs. SQL*Plus can also print an error and still report success, for
// example when a trigger does not compile, so the text is checked as well.
export async function runSql(statements, { as = 'app', show = true } = {}) {
  const { ORACLE_SERVICE } = settings()
  const login = as === 'sysdba'
    ? 'CONNECT / AS SYSDBA'
    : `CONNECT university_app/"${appPassword()}"@${ORACLE_SERVICE}`
  const input = [
    'WHENEVER OSERROR EXIT FAILURE',
    login,
    // After the login, because that is when SQL*Plus applies the computer's own profile.
    'SET FEEDBACK OFF VERIFY OFF TIMING OFF TIME OFF',
    'WHENEVER SQLERROR EXIT FAILURE ROLLBACK',
    ...[statements].flat(),
    'EXIT',
    '',
  ].join('\n')
  const { code, output } = await run(sqlplusPath(), ['-L', '-S', '/nolog'], {
    input, show, env: { NLS_LANG: 'AMERICAN_AMERICA.AL32UTF8' },
  })
  const problem = output.match(/^.*(ORA-\d{5}|SP2-\d{4}|compilation errors).*$/m)
  if (code !== 0 || problem) {
    throw new Error(problem?.[0].trim() ?? `SQL*Plus stopped with code ${code}`)
  }
  return output
}

export const sqlFile = (name, ...args) => `@"${join(root, 'database', name)}" ${args.join(' ')}`

export async function sqlNumber(query, options) {
  const output = await runSql(['SET HEADING OFF PAGESIZE 0', `${query};`], { ...options, show: false })
  if (!/^\s*\d+\s*$/.test(output)) throw new Error(`Expected a number from Oracle, got: ${output.trim()}`)
  return Number(output)
}

export function ordsPath() {
  const program = join(settings().ORDS_HOME, 'bin', process.platform === 'win32' ? 'ords.exe' : 'ords')
  if (!existsSync(program)) {
    throw new Error(
      `Oracle REST Data Services was not found in ${settings().ORDS_HOME}.\n`
      + 'Download it from https://www.oracle.com/database/sqldeveloper/technologies/db-actions/download/\n'
      + 'unpack it, and put the folder in .env.oracle.local as ORDS_HOME=...')
  }
  return program
}

export const ordsArgs = (...command) => ['--config', settings().ORDS_CONFIG, ...command]

// Oracle's DATE has no time zone. ORDS reads it in Java's zone and answers in UTC, so any
// zone but UTC would move birthdays and attendance to the day before or after.
export const ordsEnv = { JAVA_TOOL_OPTIONS: '-Duser.timezone=UTC' }

export const ordsAddress = () => `http://localhost:${settings().ORDS_PORT}/ords/university`

export async function ordsAnswers() {
  try {
    const response = await fetch(`${ordsAddress()}/departments/?limit=1`, { signal: AbortSignal.timeout(4000) })
    return response.ok
  } catch {
    return false
  }
}
