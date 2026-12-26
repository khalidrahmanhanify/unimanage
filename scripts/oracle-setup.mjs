// npm run db:setup              build whatever is missing, change nothing that is there
// npm run db:setup -- --reset   erase this project's tables and load the sample data again
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { appPassword, newPassword, ordsArgs, ordsEnv, ordsPath, run, runSql, settings, sqlFile, sqlNumber } from './oracle.mjs'

const inPdb = query => ['ALTER SESSION SET CONTAINER = orclpdb;', query]
let step = 0
const say = text => console.log(`\n${++step}. ${text}`)

async function confirmReset() {
  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  console.log('This erases every student, class, mark and payment in the UNIVERSITY_APP account,')
  console.log('then loads the sample data again. No other account or database is touched.')
  const answer = await prompt.question('Type "reset" to go ahead: ')
  prompt.close()
  if (answer.trim().toLowerCase() !== 'reset') {
    console.log('Nothing was changed.')
    process.exit(0)
  }
}

async function installOrds() {
  const { ORDS_CONFIG, ORACLE_SERVICE } = settings()
  const [, host, port, service] = ORACLE_SERVICE.match(/^\/\/([^:/]+):(\d+)\/(.+)$/)
  const installerPassword = newPassword()
  mkdirSync(ORDS_CONFIG, { recursive: true })

  await runSql(sqlFile('ords/create-installer.sql',
    installerPassword, `"${join(settings().ORDS_HOME, 'scripts', 'installer', 'ords_installer_privileges.sql')}"`),
  { as: 'sysdba', show: false })
  const { code } = await run(ordsPath(), ordsArgs('install',
    '--admin-user', 'ORDS_SETUP', '--proxy-user', '--password-stdin',
    '--db-hostname', host, '--db-port', port, '--db-servicename', service,
    '--feature-sdw', 'false', '--feature-db-api', 'false', '--feature-rest-enabled-sql', 'false',
    '--gateway-mode', 'disabled', '--log-folder', join(ORDS_CONFIG, 'logs')),
  { input: `${installerPassword}\n${newPassword()}\n`, env: ordsEnv })
  if (code !== 0) throw new Error('The ORDS installer stopped. Its log is in ' + join(ORDS_CONFIG, 'logs'))
}

async function configureOrds() {
  const { ORDS_CONFIG, ORDS_PORT } = settings()
  const file = join(ORDS_CONFIG, 'global', 'settings.xml')
  const saved = existsSync(file) ? readFileSync(file, 'utf8') : ''
  // Nothing asks for a login on these addresses, so only this computer may open them.
  for (const [name, value] of [['standalone.http.port', ORDS_PORT], ['standalone.binds', 'localhost']]) {
    if (saved.includes(`<entry key="${name}">${value}</entry>`)) continue
    const { code, output } = await run(ordsPath(), ordsArgs('config', 'set', '--global', name, value), { show: false, env: ordsEnv })
    if (code !== 0) throw new Error(`ORDS did not accept ${name}:\n${output}`)
  }
}

try {
  const reset = process.argv.includes('--reset')
  if (reset) await confirmReset()

  say('Database ORCLPDB')
  await runSql(sqlFile('01-create-pdb.sql'), { as: 'sysdba' })

  say('Account UNIVERSITY_APP')
  await runSql(sqlFile('02-create-app-user.sql', appPassword()), { as: 'sysdba' })

  say('Tables, rules and views')
  if (reset) await runSql(sqlFile('00-reset.sql'))
  if (await sqlNumber('SELECT COUNT(*) FROM user_tables') === 0) {
    for (const file of ['03-tables.sql', '04-constraints.sql', '05-indexes.sql', '06-triggers.sql', '07-views.sql']) {
      await runSql(sqlFile(file))
      console.log(`   ${file} done`)
    }
  } else {
    console.log('   Already there, left as they are')
  }

  say('Sample data')
  if (await sqlNumber('SELECT COUNT(*) FROM students') === 0) await runSql(sqlFile('08-sample-data.sql'))
  else console.log('   The tables already hold data, nothing was added')

  say('Oracle REST Data Services')
  ordsPath()
  const installed = await sqlNumber(inPdb("SELECT COUNT(*) FROM dba_users WHERE username = 'ORDS_METADATA'").join('\n'), { as: 'sysdba' })
  if (installed && existsSync(join(settings().ORDS_CONFIG, 'databases', 'default', 'pool.xml'))) {
    console.log('   Already installed')
  } else {
    await installOrds()
  }
  // Runs every time, so an interrupted install does not leave its account behind.
  await runSql(sqlFile('ords/drop-installer.sql'), { as: 'sysdba', show: false })
  await configureOrds()

  say('REST addresses')
  await runSql(sqlFile('09-enable-rest.sql'))
  console.log('   14 collections published under /ords/university')

  say('Check')
  await runSql(sqlFile('10-verify.sql'))
  console.log('\nReady. Start the app with:  npm start\n')
} catch (error) {
  console.error(`\nSetup stopped: ${error.message}\n`)
  process.exit(1)
}
