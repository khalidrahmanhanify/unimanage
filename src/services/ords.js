export const API_BASE_URL = (import.meta.env?.VITE_ORDS_BASE_URL?.trim() ||
  'http://localhost:8181/ords/university').replace(/\/+$/, '')

// The most rows ORDS sends in one answer. Without asking, it sends 25.
const PAGE_SIZE = '10000'

// ORDS answers status 555 when a trigger refuses a change, and leaves out the trigger's own
// message. These are the rules of database/06-triggers.sql.
const triggerRules = {
  enrollments: 'This class has no free seat.',
  'course-offerings': 'Capacity cannot be lower than the number of students already enrolled.',
  exams: 'An exam with results cannot move to another class or drop below marks already given.',
  'exam-results': 'Marks cannot be above the exam total, and the student must be in the class that takes the exam.',
}

// The uniqueness rules of database/04-constraints.sql and 05-indexes.sql: the field that holds the
// value somebody else has, and what to say about it.
const taken = {
  UQ_STUDENTS_EMAIL: ['email', 'Another student already has this email address.'],
  UQ_TEACHERS_EMAIL: ['email', 'Another teacher already has this email address.'],
  UQ_DEPARTMENT_NAME: ['department_name', 'Another department already has this name.'],
  UQ_DEPARTMENT_CODE: ['department_code', 'Another department already has this code.'],
  UQ_COURSE_CODE: ['course_code', 'Another course already has this code.'],
  UQ_YEAR_NAME: ['year_name', 'This academic year already exists.'],
  UQ_SEMESTER_IN_YEAR: ['semester_name', 'This academic year already has a semester with this name.'],
  UQ_ENROLL_ONCE: ['offering_id', 'This student is already in this class.'],
  UQ_ATTENDANCE_DAY: ['attendance_date', 'This student already has a mark on this day.'],
  UQ_RESULT_ONCE: ['enrollment_id', 'This student already has marks for this exam.'],
  UQ_FEE_NAME: ['fee_name', 'Another fee type already has this name.'],
}

// What keeps a row from being deleted, and what to do instead where there is something.
const inUse = {
  students: 'This student has linked enrollments or invoices, which must be kept. Change the status instead.',
  teachers: 'This teacher still has classes. Give them to another teacher first.',
  departments: 'Students, teachers or courses still belong to this department.',
  courses: 'There are classes of this course.',
  'course-offerings': 'This class has students or exams.',
  semesters: 'This semester has classes.',
  'academic-years': 'This academic year has semesters or invoices.',
  enrollments: 'This enrollment has attendance or marks, which must be kept. Withdraw the student instead.',
  exams: 'This exam already has marks.',
  'fee-types': 'There are invoices with this fee type.',
  'student-invoices': 'This invoice already has payments.',
}

// `reason` is the message without the action, `field` the column at fault when that is known.
const failure = (action, reason, field) => Object.assign(new Error(action + ' failed. ' + reason), { reason, field })

/** Throws when Oracle refused, with a reason a person can act on. */
export async function checkResponse(response, action = 'Request') {
  if (response.ok) return
  // ORDS often puts the Oracle code in cause or detail under a generic title.
  const body = await response.text()
  const table = Object.keys({ ...inUse, ...triggerRules }).find((name) => response.url?.includes('/' + name + '/'))
  let field
  let reason = 'HTTP ' + response.status
  if (/ORA-02291/i.test(body)) {
    reason = 'A linked record no longer exists. Refresh and select it again.'
  } else if (/FK_ENROLL_STUDENT|FK_INVOICE_STUDENT/i.test(body)) {
    reason = inUse.students
  } else if (/ORA-02292|FK_ATTEND_ENROLL|FK_RESULT_ENROLL|FK_PAYMENT_INVOICE/i.test(body)) {
    reason = inUse[table] ?? 'Other records depend on this record. It cannot be deleted.'
  } else if (/ORA-00001/i.test(body)) {
    [field, reason] = taken[/UQ_\w+/i.exec(body)?.[0].toUpperCase()] ??
      [undefined, 'A matching record already exists. Refresh before retrying.']
  } else if (response.status === 555 || /ORA-02290|ORA-01400|ORA-12899/i.test(body)) {
    reason = (response.status === 555 && triggerRules[table]) ||
      'Check required fields, allowed values and field lengths.'
  }
  throw failure(action, reason, field)
}

// Without this header ORDS answers a refused change with an HTML page.
const asJson = { Accept: 'application/json' }

async function send(action, url, ...options) {
  let response
  try {
    response = await fetch(url, ...options)
  } catch {
    throw failure(action, 'Oracle REST Data Services does not answer at ' + new URL(API_BASE_URL).host + '. "npm start" starts it.')
  }
  await checkResponse(response, action)
  return response
}

export async function fetchItems(endpoint) {
  const base = new URL(API_BASE_URL + '/' + endpoint + '/', globalThis.location?.href)
  const action = 'Loading ' + endpoint.replaceAll('-', ' ')
  const seen = new Set()
  const items = []
  let url = new URL(base)
  url.searchParams.set('limit', PAGE_SIZE)
  while (url) {
    if (url.origin !== base.origin || url.pathname !== base.pathname || seen.has(url.href)) {
      throw new Error('Invalid pagination link for ' + endpoint)
    }
    seen.add(url.href)
    const response = await send(action, url.href)
    const page = await response.json()
    if (!Array.isArray(page?.items)) throw new Error('Invalid ORDS collection for ' + endpoint)
    for (const item of page.items) items.push(item)
    const next = page.links?.find((link) => link.rel === 'next')?.href
    if (page.hasMore === false) break
    if (next) {
      url = new URL(next, url)
    } else if (page.hasMore) {
      if (!page.items.length) throw new Error('Incomplete ORDS collection for ' + endpoint)
      url = new URL(url)
      url.searchParams.set('offset', String(items.length))
    } else break
  }
  return items
}

/** Creates a row, or changes row `id`. ORDS empties every column a PUT leaves out, so send them all. */
export async function saveItem(endpoint, id, payload, action = 'Saving') {
  const response = await send(action, API_BASE_URL + '/' + endpoint + '/' + (id ?? ''), {
    method: id == null ? 'POST' : 'PUT',
    headers: { ...asJson, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return response.json().catch(() => null)
}

export const deleteItem = (endpoint, id) =>
  send('Delete', API_BASE_URL + '/' + endpoint + '/' + id, { method: 'DELETE', headers: asJson })
