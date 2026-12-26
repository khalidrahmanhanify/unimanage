import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchItems, checkResponse, deleteItem, saveItem } from './ords.js'
import { deleteStudent } from './api.js'
import { localDate } from '../lib/localDate.js'

test('follows ORDS next links and offset fallback', async t => {
  const pages = [
    { items: [1], links: [{ rel: 'next', href: '?offset=1' }] },
    { items: [2], hasMore: true },
    { items: [3], hasMore: false }
  ]
  const offsets = []
  let limit
  t.mock.method(globalThis, 'fetch', async url => {
    limit ??= new URL(url).searchParams.get('limit')
    offsets.push(new URL(url).searchParams.get('offset'))
    return Response.json(pages.shift())
  })
  assert.deepEqual(await fetchItems('students'), [1, 2, 3])
  assert.deepEqual(offsets, [null, '1', '2'])
  // Without a limit ORDS sends 25 rows at a time, which is 177 requests for the attendance table.
  assert.equal(limit, '10000')
})

test('rejects pagination loops and external links', async t => {
  for (const href of ['?offset=0', 'https://example.org/']) {
    t.mock.method(globalThis, 'fetch', async () =>
      Response.json({ items: [1], links: [{rel: 'next', href}] }))
    await assert.rejects(fetchItems('attendance'), /Invalid pagination/)
    t.mock.restoreAll()
  }
})

test('rejects incomplete responses instead of showing an empty collection', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  await assert.rejects(fetchItems('payments'), /Invalid ORDS/)
})

test('recognizes linked student records behind generic ORDS title', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    title: 'Bad Request', cause: 'ORA-02292 UNIVERSITY_APP.FK_INVOICE_STUDENT'
  }, { status: 400 }))
  await assert.rejects(deleteStudent(42), /linked enrollments or invoices/)
})

test('handles empty success and duplicate errors', async () => {
  await checkResponse(new Response(null, { status: 204 }))
  await assert.rejects(checkResponse(new Response('ORA-00001', {status: 400})), /already exists/)
  // The form points at the field that holds the value somebody else has.
  const refused = 'ORA-00001: unique constraint (UNIVERSITY_APP.UQ_STUDENTS_EMAIL) violated on table UNIVERSITY_APP.STUDENTS'
  await assert.rejects(checkResponse(new Response(refused, { status: 400 }), 'Saving the student'), {
    message: 'Saving the student failed. Another student already has this email address.',
    field: 'email',
  })
})

test('says what keeps a row from being deleted', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    const response = new Response('ORA-02292: integrity constraint violated - child record found', { status: 400 })
    Object.defineProperty(response, 'url', { value: url })
    return response
  })
  await assert.rejects(deleteItem('departments', 1), { reason: 'Students, teachers or courses still belong to this department.' })
  await assert.rejects(deleteItem('exams', 54), { reason: 'This exam already has marks.' })
  // The same foreign key, but the other way round: the row it points to is gone.
  const gone = 'ORA-02291: integrity constraint (UNIVERSITY_APP.FK_PAYMENT_INVOICE) violated - parent key not found'
  await assert.rejects(checkResponse(new Response(gone, { status: 400 })), /no longer exists/)
})

test('explains a trigger rule, because ORDS answers 555 without the reason', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    const response = Response.json({ code: 'UserDefinedResourceError' }, { status: 555 })
    Object.defineProperty(response, 'url', { value: url })
    return response
  })
  await assert.rejects(saveItem('enrollments', null, {}, 'Enrollment'), /no free seat/)
  await assert.rejects(saveItem('exam-results', 7, {}, 'Saving result'), /exam total/)
  await assert.rejects(saveItem('departments', 7, {}, 'Saving department'), /required fields/)
})

test('creates with POST, changes with PUT, and says so when Oracle is not running', async t => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    // Without this header ORDS answers a mistake with a web page.
    assert.equal(new Headers(options.headers).get('accept'), 'application/json')
    calls.push([options.method, new URL(url).pathname.split('/university')[1], JSON.parse(options.body)])
    return Response.json({ course_id: 9 })
  })
  assert.deepEqual(await saveItem('courses', null, { course_name: 'A' }), { course_id: 9 })
  await saveItem('courses', 9, { course_name: 'B' })
  assert.deepEqual(calls, [
    ['POST', '/courses/', { course_name: 'A' }],
    ['PUT', '/courses/9', { course_name: 'B' }],
  ])
  t.mock.restoreAll()
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Failed to fetch') })
  await assert.rejects(fetchItems('courses'), /does not answer/)
})

test('keeps local calendar date near midnight', () => {
  assert.equal(localDate(new Date(2026, 0, 2, 0, 5)), '2026-01-02')
})
