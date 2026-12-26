import { deleteItem } from '../services/ords'
import { confirmAction } from './confirm'
import { queryClient, refreshData } from './data'
import { notify } from './notify'
import { addWords, capital, nameOf } from './records'

/** Shows a saved row at once, then reads the tables again. */
export function showSaved(config, record, data, isNew) {
  const { endpoint, id } = config
  queryClient.setQueryData([endpoint], (rows = []) =>
    isNew ? [...rows, record] : rows.map((row) => (row[id] === record[id] ? record : row)))
  refreshData()
  const name = nameOf(config, record, data)
  notify(isNew ? capital(name) + ' was ' + addWords(config)[1] + '.' : 'Changes to ' + name + ' are saved.')
}

/** Asks, then deletes the row from Oracle. Resolves to true when it is gone. */
export async function removeRecord(config, row, data) {
  const { endpoint, id, singular } = config
  const name = nameOf(config, row, data)
  const sure = await confirmAction('Delete ' + name + '?', {
    body: 'This removes ' + singular + ' #' + row[id] + ' from Oracle for good.',
  })
  if (!sure) return false
  try {
    await deleteItem(endpoint, row[id])
  } catch (error) {
    notify('Could not delete ' + name + '.\n' + error.reason)
    return false
  }
  queryClient.setQueryData([endpoint], (rows = []) => rows.filter((item) => item[id] !== row[id]))
  refreshData()
  notify(capital(name) + ' was deleted.')
  return true
}
