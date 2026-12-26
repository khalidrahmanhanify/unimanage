# The database

Everything of this project is in one pluggable database, `ORCLPDB`, in the account `UNIVERSITY_APP`.
`npm run db:setup` builds it from the files in this folder. It adds what is missing and leaves alone what is there.

## Tables

```mermaid
erDiagram
    departments ||--o{ students : has
    departments ||--o{ teachers : employs
    departments ||--o{ courses : offers
    academic_years ||--o{ semesters : contains
    semesters ||--o{ course_offerings : schedules
    courses ||--o{ course_offerings : "is taught as"
    teachers ||--o{ course_offerings : teaches
    students ||--o{ enrollments : joins
    course_offerings ||--o{ enrollments : takes
    enrollments ||--o{ attendance : "is marked in"
    course_offerings ||--o{ exams : sets
    exams ||--o{ exam_results : gives
    enrollments ||--o{ exam_results : earns
    students ||--o{ student_invoices : receives
    fee_types ||--o{ student_invoices : "is billed as"
    academic_years ||--o{ student_invoices : covers
    student_invoices ||--o{ payments : "is paid by"
```

A row in `course_offerings` is one class: a course, taught by one teacher in one semester. A student is in a class
through `enrollments`, and attendance and marks belong to that enrollment.

## Files, in the order they run

| File | What it does | Runs as |
|---|---|---|
| `01-create-pdb.sql` | Creates `ORCLPDB` and lets it open by itself when Oracle starts | SYSDBA |
| `02-create-app-user.sql` | Tablespace `UNIVERSITY_DATA`, profile `UNIVERSITY_SERVICE`, account `UNIVERSITY_APP` | SYSDBA |
| `03-tables.sql` | 14 tables | UNIVERSITY_APP |
| `04-constraints.sql` | 14 primary keys, 17 foreign keys, uniqueness and allowed values | UNIVERSITY_APP |
| `05-indexes.sql` | Indexes on foreign keys, and one email address per person | UNIVERSITY_APP |
| `06-triggers.sql` | Rules that need more than one table | UNIVERSITY_APP |
| `07-views.sql` | 4 reports | UNIVERSITY_APP |
| `08-sample-data.sql` | A small university, with dates around the day you run it | UNIVERSITY_APP |
| `09-enable-rest.sql` | Publishes the tables under `/ords/university` | UNIVERSITY_APP |
| `10-verify.sql` | Checks the result and counts the rows. Changes nothing | UNIVERSITY_APP |

`00-reset.sql` erases the tables. Only `npm run db:setup -- --reset` runs it, and asks first.
The two files in `ords/` give the ORDS installer an account for a minute, so nobody has to type the SYS password.

## Create it by hand

`npm run db:setup` does this for you. To see each step, run the files yourself in PowerShell, from the project's folder.
Choose your own password, of letters and digits:

```powershell
cd database
$password = 'Choose1OfYourOwn'
sqlplus / as sysdba "@01-create-pdb.sql"
sqlplus / as sysdba "@02-create-app-user.sql" $password
foreach ($file in '03-tables', '04-constraints', '05-indexes', '06-triggers', '07-views', '08-sample-data') {
    sqlplus -L "university_app/$password@//localhost:1521/orclpdb" "@$file.sql"
}
```

The tables and the sample data are there now. The app also needs ORDS. This saves the password where the setup looks
for it, and lets the setup do the rest:

```powershell
cd ..
Add-Content .env.oracle.local "UNIVERSITY_APP_PASSWORD=$password"
npm run db:setup
```

## What Oracle checks by itself

- Nothing is deleted along with something else. A student with invoices or a class cannot be deleted (ORA-02292).
- A class never takes more students than it has seats, also when two people enroll the last one at the same moment.
- Seats cannot go below the number of students already in the class.
- A student is in a class once, has one attendance mark a day and one result per exam.
- Marks fit the exam, and only students of that class get them.
- An exam with results stays in its class, and its total stays above the marks given.
- Adding, changing or deleting a payment sets the invoice to Unpaid, Partial or Paid.

## Reports

| View | Shows |
|---|---|
| `v_student_accounts` | What each student was billed, paid and still owes |
| `v_class_seats` | Seats taken and left in each class |
| `v_attendance_summary` | Present, absent, late and excused days of each student in each class |
| `v_exam_summary` | Results, average and passes of each exam |

## Look inside

```powershell
sqlplus university_app@//localhost:1521/orclpdb
```

It asks for the password. The setup saved it in `.env.oracle.local`, next to `package.json`. Git ignores that file.

```sql
COLUMN student_name FORMAT A30
SELECT student_name, balance FROM v_student_accounts WHERE balance > 0 ORDER BY balance DESC;
```

In SQL Developer: host `localhost`, port `1521`, service name `orclpdb`.

## Accounts

| Account | Used for |
|---|---|
| `UNIVERSITY_APP` | Owns the tables. Can work in its own schema and nowhere else |
| `ORDS_PUBLIC_USER` | The account ORDS logs in with |
| `ORDS_METADATA` | Holds what belongs to ORDS |
| `PDB_ADMIN` | Oracle insists on it. Locked |

## Remove it

This deletes the database with all its data for good:

```sql
CONNECT / AS SYSDBA
ALTER PLUGGABLE DATABASE orclpdb CLOSE IMMEDIATE;
DROP PLUGGABLE DATABASE orclpdb INCLUDING DATAFILES;
```

ORDS and its settings are in `D:\ORDS`.
