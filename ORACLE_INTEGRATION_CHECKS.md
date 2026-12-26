# Oracle integration checks

Checked on 26 December 2026 with Oracle AI Database 26ai Free and ORDS 26.3.2 on one Windows computer.
[database/README.md](database/README.md) describes what was installed. The questions come from the first version of this
document, written before the app had ever reached a database.

## What was open, and the answer

| Question | Answer |
|---|---|
| Addresses and paging | All 14 collections answer. ORDS sends 25 rows at a time unless asked for more; the app asks for up to 10,000 and follows the next pages |
| Requests from the browser | ORDS allows them from every website, not only from this app |
| Creating a record | Answers 201 with the new number and the default values |
| Changing a record | Columns left out are emptied, so the app always sends all of them. An unknown number creates a new row |
| Deleting a missing record | Answers 200, as if it had been there |
| Dates | ORDS accepts only `2026-12-26T00:00:00Z`. A plain `2026-12-26` is refused, so the app adds the time. ORDS has to run in UTC |
| Statuses of an enrollment | Enrolled, Completed, Withdrawn. Only Enrolled takes a seat |
| Full classes, two people at once | A trigger locks the class first, so the last seat goes to one of them |
| Attendance | One mark per student and day, without a time of day. Each student is a request of its own |
| Marks | Between 0 and the exam's total, and only for students of that class |
| Payments and invoice status | A trigger sets Unpaid, Partial or Paid after every payment that is added, changed or deleted |
| Late and excused | Only "Present" counts towards the attendance rate, as before |
| Deleting linked records | Refused with ORA-02292. The app says which records are in the way |
| Reasons for a refusal | ORDS names a broken unique rule, but hides the text of a trigger (error 555). The app checks those rules itself |

## Still open

The app has no real login. The sign-in page compares a name and password inside the browser, and the ORDS addresses ask
for nothing. ORDS therefore listens on this computer only. That keeps other computers out, but not a web page that is
open in a browser on this computer. Add ORDS privileges and OAuth before using real records.

## Check again

```powershell
npm test
```

```powershell
npm run db:setup
```

The first needs no database. The second ends with a check of the tables, rules, triggers and addresses, and changes
nothing that is already there.
