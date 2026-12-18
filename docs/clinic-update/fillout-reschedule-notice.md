# Fillout: add the "rescheduling notice" question

Do these steps after the Supabase column exists (migration `db/migrations/0024_reschedule_notice_at.sql`). If the webhook sends `reschedule_notice_at` before the column exists, Supabase rejects the whole submission.

## 1. Add the question

1. Open the tracker form in Fillout and go to the **Embassy** section.
2. Find the question "New interview date and time". It feeds `new_interview_at`.
3. Directly after it, add a **Date and time** field:
   - **Label:** When did the embassy send your new date?
   - **Help text:** The date and time the email or letter with your new interview date arrived (UK time). Leave blank if you don't know.
   - **Required:** off
4. Give it the same display logic as "New interview date and time", so it only shows when the member picks Rescheduled or Re-interview.

## 2. Map it in the webhook

1. Open **Integrate**, then the webhook that posts to `/api/submit`.
2. Add a body field with the key `reschedule_notice_at`, spelled exactly that way, all lower case, and set its value to the new question.
3. Keep the date format the same as `new_interview_at` uses.
4. Save the webhook.

## 3. Test it

1. Submit one test entry with a test username. Pick Rescheduled, a new interview date, and a notice date on or before the new interview date.
2. Tell me the username. I'll check that `reschedule_notice_at` arrived in Supabase, then delete the test row.

The system handles two bad dates on its own:

- A notice date in the future: the endpoint blanks that field and saves the rest.
- A notice date later than the new interview date: the database rejects it.
