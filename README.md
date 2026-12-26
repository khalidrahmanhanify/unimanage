# UniManage

One app for a university: students, teachers, departments, courses, classes, attendance, exams and fees.

The pages are made with React. The data is in an Oracle database, and Oracle REST Data Services (ORDS) carries it
between the two. There is no other server.

![UniManage in use: signing in, taking attendance, entering marks, adding a student and recording a payment](docs/unimanage-demo.webp)

[Download this recording as a video](docs/unimanage-demo.mp4?raw=true) in full quality (MP4, 97 seconds, 8 MB, no sound).
Every person and number in it is invented.

## Pictures

<table>
  <tr>
    <td width="50%"><img src="docs/pictures/home.png" alt="The home page with a to-do list, the semester and key figures"><br>Home lists what needs attention today</td>
    <td width="50%"><img src="docs/pictures/attendance.png" alt="The register of one class with a status for each student"><br>Attendance of a whole class in a few clicks</td>
  </tr>
  <tr>
    <td><img src="docs/pictures/all-days.png" alt="A coloured square for each student on each day"><br>Every day of a class on one page</td>
    <td><img src="docs/pictures/student.png" alt="A student's page with a month of attendance"><br>One page per student: classes, attendance, marks and fees</td>
  </tr>
  <tr>
    <td><img src="docs/pictures/enrollments.png" alt="Cards of all classes with their teacher and the seats left"><br>Classes, their teachers and the seats left</td>
    <td><img src="docs/pictures/exams.png" alt="Upcoming exams and how many are still without marks"><br>Exams, and which of them still need marks</td>
  </tr>
  <tr>
    <td><img src="docs/pictures/finance.png" alt="The invoices of December with what was billed and collected"><br>What was billed each month, and what came in</td>
    <td><img src="docs/pictures/date-picker.png" alt="The form for a new student with an open calendar"><br>Forms with a calendar and lists you can search</td>
  </tr>
  <tr>
    <td><img src="docs/pictures/dark.png" alt="The marks of a student in the dark theme"><br>A dark theme</td>
    <td><img src="docs/pictures/phone.png" alt="Home, attendance and a student's page on three phones"><br>The same pages on a phone</td>
  </tr>
</table>

## Set it up

### What you need

| Program | Tested with | See if you have it |
|---|---|---|
| [Oracle Database](https://www.oracle.com/database/free/get-started/) | 26ai Free. The SQL is written for 19c and later | `sqlplus -V` |
| [Java](https://adoptium.net/temurin/releases/?version=21) | 21 | `java -version` |
| [Node.js](https://nodejs.org/en/download) | 24. Older ones work from 22.12 on | `node -v` |
| [Oracle REST Data Services](https://www.oracle.com/database/sqldeveloper/technologies/db-actions/download/) | 26.3 | A zip file, see step 2 |

UniManage was made and tested on Windows 11.

### Steps

1. **Get the code.**

   ```powershell
   git clone https://github.com/khalidrahmanhanify/unimanage.git
   cd unimanage
   npm install
   ```

2. **Unpack ORDS** to `D:\ORDS\ords`, so that you have `D:\ORDS\ords\bin\ords.exe`.
   Another folder works too, see [When something is in another place](#when-something-is-in-another-place).

3. **Create the database.** This takes one to two minutes. At the end it checks everything, and each line should say OK.

   ```powershell
   npm run db:setup
   ```

4. **Start the app.** It opens http://localhost:5180 in your browser. Ctrl+C stops it.

   ```powershell
   npm start
   ```

5. **Sign in** with the user name `admin` and the password `admin@123`.

From then on, `npm start` is all you need. Oracle itself starts together with Windows.

## Create the database

`npm run db:setup` does all of this for you:

1. It creates a database of its own, `ORCLPDB`. Your other Oracle databases are not touched.
2. It creates the account `UNIVERSITY_APP` with a random password, and saves that password in `.env.oracle.local`.
   Git ignores this file.
3. It creates 14 tables with their rules, triggers and 4 reports.
4. It fills them with a small invented university: 120 students, 24 teachers and 37 classes, with attendance, marks
   and fees. The dates follow the day you run it, so the current semester is always under way.
5. It installs ORDS into this database.
6. It publishes the tables at `http://localhost:8181/ords/university`.
7. It checks the result.

You can run it again at any time. It adds what is missing and leaves alone what is there.

**To do it by hand** and see each step, follow [Create it by hand](database/README.md#create-it-by-hand) in the database
guide. That guide also has a diagram of the tables, the rules Oracle checks, the reports, and how to look inside with
SQL*Plus or SQL Developer.

**To start over** with fresh sample data, run this. It erases the tables of this project, and asks you first.

```powershell
npm run db:setup -- --reset
```

### When something is in another place

Write it into a file named `.env.oracle.local`, next to `package.json`, before you run the setup. For example:

```
ORDS_HOME=C:\Tools\ords
ORDS_CONFIG=C:\Tools\ords-config
```

| Setting | Without it |
|---|---|
| `ORDS_HOME` | `D:\ORDS\ords` |
| `ORDS_CONFIG` | `D:\ORDS\config`. The setup makes this folder |
| `ORDS_PORT` | `8181`. With another port, also copy `.env.example` to `.env.local` and change it there |
| `ORACLE_SERVICE` | `//localhost:1521/orclpdb`. Only the port can differ: the setup always names the database ORCLPDB |

## Use it

| To do this | Go here |
|---|---|
| Plan a semester | **Academic Years** for the year and its semesters, then **Course Offerings** and **Add Class**: a course, its teacher, the room and the seats |
| Add a student | **New**, then **Add Student**. Their page then offers **Enroll in a Class** |
| Take attendance | **Attendance**. Choose the class, click **All Present**, change the ones who were not there, and click **Save Attendance** |
| Enter marks | **Exams**, then **Results** and **Record Marks** |
| Bill a student | **Finance**, then **Create Invoice** |
| Record a payment | **Finance**, then **Record Payment**. The invoice changes to Partial or Paid by itself |
| See who falls behind | **Attendance**, then **Reports** |
| Find a person, class or page | **Ctrl+K** |
| Print a list | **Ctrl+P**. The whole list is printed, always in light colours |
| Save a month of invoices for Excel | **Finance**, then **Export CSV** |
| Change the theme, currency or date format | The gear at the top right |

A record that others still need cannot be deleted. The app tells you which records are in the way.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Runs ORDS and the app |
| `npm run dev` | Runs the app alone, when ORDS is running already |
| `npm run db:setup` | Builds what is missing in Oracle and leaves alone what is there |
| `npm run db:setup -- --reset` | Asks first, then erases this project's tables and loads the sample data again |
| `npm test` | Runs the tests. They need no database |
| `npm run lint` | Checks the code |
| `npm run build` | Writes the finished app to `dist/` |

## If something goes wrong

| What you see | What to do |
|---|---|
| `SQL*Plus was not found` | Set the Windows variable `ORACLE_HOME` to your Oracle folder, the one with `bin\sqlplus.exe` in it |
| `ORA-01031` or `ORA-01017` in step 1 of the setup | The setup logs in to Oracle through your Windows account. Add the account to the Windows group `ORA_DBA`, then sign out of Windows and in again |
| `Oracle REST Data Services was not found` | Unpack ORDS there, or set `ORDS_HOME` as shown above |
| `Could not start: ... does not answer` | Oracle is not running. Open Services in Windows and start the ones named `OracleService...` and `...TNSListener` |
| The app says that ORDS does not answer | Start with `npm start` instead of `npm run dev` |

## Where things are

| Folder | What is in it |
|---|---|
| `database/` | The SQL files, and [their guide](database/README.md) |
| `scripts/` | The setup and start commands |
| `src/pages/` | One folder per page |
| `src/components/ui/` | Buttons, fields, dialogs, menus and scroll areas, used by every page |
| `src/lib/` | Calculations, dates and other shared logic, with tests |
| `src/services/ords.js` | Every request to ORDS, and what to say when Oracle refuses something |
| `src/styles/index.css` | Colours, type and the rules for printing |
| `docs/` | The pictures and the video on this page |

A list page such as Teachers is mostly a description: its fields, columns and filters. `src/components/Directory.jsx`
and `Editor.jsx` turn that into the list, the forms and the dialogs. To add a field, add its column in Oracle first,
then one line in the page's `fields`.

Made with React, Vite, Tailwind CSS, Radix, cmdk, React DayPicker, Recharts, Motion, TanStack Query and OverlayScrollbars.

## Before other people use it

- **The sign-in page is not real security.** Its name and password are in `src/App.jsx`, where anyone who opens the app
  can read them, and the ORDS addresses ask for no login. ORDS listens on this computer only, which keeps other
  computers out. It still answers any web page that is open in a browser on this computer. Protect the addresses
  with ORDS privileges and OAuth before you enter real records.
- **ORDS has to run in UTC**, as `npm start` does it. In another time zone, birthdays and attendance move by a day.
- **Settings are saved in the browser**, not in Oracle: the university's name, currency, formats and theme.
