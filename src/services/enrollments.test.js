import test from 'node:test'
import assert from 'node:assert/strict'
import { enroll, enrollmentIssue, isCurrent, classRows } from './enrollments.js'

const student = {student_id: 1}
const offering = {offering_id: 4, capacity: 1}
const existing = {student_id: '1', offering_id: '4', status: 'Enrolled', enrollment_id: 12}

test('only active enrollments in the selected offering reach attendance', () => {
  const rows = [existing, {...existing, status:'Withdrawn'}, {...existing, offering_id: 3}]
  assert.deepEqual(classRows(rows, 4).filter(isCurrent), [existing])
  assert.ok(isCurrent({status:' Active '}))
})

test('checks capacity and existing records even when ID types differ', () => {
  assert.match(enrollmentIssue(student, offering, [existing]), /Already enrolled/)
  assert.match(enrollmentIssue(student, offering, [{...existing, status:'Withdrawn'}]), /Review/)
  assert.match(enrollmentIssue({student_id: 2}, offering, [existing]), /full/)
  assert.equal(enrollmentIssue(student, offering, [{...existing, offering_id: 5}]), '')
})

test('rejects a class filled between opening the page and submitting', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options, undefined)
    return Response.json({items: new URL(url).pathname.endsWith('enrollments/') ? [existing] : [offering]})
  })
  await assert.rejects(enroll({student_id: 2}, offering), /full/)
})

test('requires read-back after an empty POST response', async t => {
  let posts = 0
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (options?.method === 'POST') {
      assert.deepEqual(JSON.parse(options.body), {student_id: 1, offering_id: 4})
      posts++
      return new Response(null, {status: 201})
    }
    return Response.json({items: new URL(url).pathname.endsWith('enrollments/') ? [] : [offering]})
  })
  await assert.rejects(enroll(student, offering), /could not be confirmed/)
  assert.equal(posts, 1)
})
