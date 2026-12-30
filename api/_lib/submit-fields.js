// Fillout answers that need converting before they reach form_responses.
// Every other webhook key is written to the column of the same name as-is.

// Dropdown answers stored in boolean columns. Fillout sends the option label.
const BOOLEAN_FIELDS = ['i130_interview']

export function toBoolean(value) {
  if (value === true || value === false) return value
  if (value === null || value === undefined) return null
  const v = String(value).trim().toLowerCase()
  if (v === 'yes' || v === 'true') return true
  if (v === 'no' || v === 'false') return false
  return null
}

// Milestones that can only be in the past. A future date on one of these is a
// typing slip, usually the wrong year in the date picker (an Interview Letter
// dated 2027). Appointment fields (interview, medical, flight) are left alone
// because they are future-dated for upcoming events. api/data.js drops the
// same fields on read.
export const PAST_ONLY_FIELDS = ['dq_date', 'interview_letter', 'i130_approval', 'sent_to_dos',
  'nvc_welcome_letter', 'nvc_fees_paid', 'nvc_docs_submitted', 'passport_in_hand',
  'reschedule_notice_at']

// Clear future-dated past-only milestones before the write. One bad date
// otherwise trips the milestone-ordering CHECK constraints (migration 0001)
// and the whole submission fails with a 500; cleared, the rest still saves.
export function dropFutureMilestones(row, now = new Date()) {
  const todayEnd = new Date(now); todayEnd.setUTCHours(23, 59, 59, 999)
  const out = { ...row }
  for (const key of PAST_ONLY_FIELDS) {
    if (out[key] && new Date(out[key]) > todayEnd) out[key] = null
  }
  return out
}

// Multi-selects stored as jsonb arrays. A CHECK constraint
// (form_responses_i130_escalation_is_array) rejects anything that is not an
// array, so these must not be joined into a string like the text columns.
export const JSON_ARRAY_FIELDS = ['i130_escalation']

const cleanList = list => list
  .filter(v => v !== null && v !== undefined && String(v).trim() !== '')
  .map(v => String(v).trim())

// The form sends multi-select answers as arrays. Text columns such as
// entry_location store them joined with '; ' (an array handed to PostgREST
// would be JSON-stringified into the text column, which the
// entry_location_not_json_array constraint rejects). jsonb array columns keep
// the array. Empty strings become null.
export function flattenListAnswers(raw) {
  return Object.fromEntries(
    Object.entries(raw).map(([key, value]) => {
      if (JSON_ARRAY_FIELDS.includes(key)) {
        const list = Array.isArray(value) ? cleanList(value) : cleanList([value])
        return [key, list.length ? list : null]
      }
      if (Array.isArray(value)) {
        const joined = cleanList(value).join('; ')
        return [key, joined === '' ? null : joined]
      }
      return [key, value === '' ? null : value]
    })
  )
}

export function normalizeFields(row) {
  const out = { ...row }
  for (const key of BOOLEAN_FIELDS) {
    if (key in out) out[key] = toBoolean(out[key])
  }
  return out
}

// Escape LIKE wildcards, so "sam_1" can't match "samx1".
export const escapeLike = value => String(value).replace(/[\\%_]/g, '\\$&')
