-- 07  Reports that join the tables, ready to query in SQL*Plus or SQL Developer.
-- Run as UNIVERSITY_APP.   Example:  SELECT * FROM v_student_accounts WHERE balance > 0;

WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET FEEDBACK OFF

CREATE OR REPLACE VIEW v_student_accounts AS
SELECT s.student_id,
       s.first_name || ' ' || s.last_name          AS student_name,
       d.department_code,
       s.student_status,
       NVL(SUM(i.amount), 0)                       AS billed,
       NVL(SUM(p.paid), 0)                         AS paid,
       NVL(SUM(i.amount), 0) - NVL(SUM(p.paid), 0) AS balance,
       COUNT(CASE WHEN i.status <> 'Paid' AND i.due_date < TRUNC(SYSDATE) THEN 1 END) AS overdue_invoices
  FROM students s
  JOIN departments d ON d.department_id = s.department_id
  LEFT JOIN student_invoices i ON i.student_id = s.student_id
  LEFT JOIN (SELECT invoice_id, SUM(amount_paid) AS paid
               FROM payments GROUP BY invoice_id) p ON p.invoice_id = i.invoice_id
 GROUP BY s.student_id, s.first_name, s.last_name, d.department_code, s.student_status;

CREATE OR REPLACE VIEW v_class_seats AS
SELECT o.offering_id,
       c.course_code,
       c.course_name,
       t.first_name || ' ' || t.last_name AS teacher_name,
       m.semester_name,
       o.classroom,
       o.capacity,
       COUNT(e.enrollment_id)              AS enrolled,
       o.capacity - COUNT(e.enrollment_id) AS seats_left
  FROM course_offerings o
  JOIN courses   c ON c.course_id   = o.course_id
  JOIN teachers  t ON t.teacher_id  = o.teacher_id
  JOIN semesters m ON m.semester_id = o.semester_id
  LEFT JOIN enrollments e ON e.offering_id = o.offering_id AND e.status = 'Enrolled'
 GROUP BY o.offering_id, c.course_code, c.course_name, t.first_name, t.last_name,
          m.semester_name, o.classroom, o.capacity;

CREATE OR REPLACE VIEW v_attendance_summary AS
SELECT e.enrollment_id,
       s.student_id,
       s.first_name || ' ' || s.last_name AS student_name,
       c.course_code,
       COUNT(*)                                      AS classes,
       COUNT(CASE WHEN a.status = 'Present' THEN 1 END) AS present,
       COUNT(CASE WHEN a.status = 'Absent'  THEN 1 END) AS absent,
       COUNT(CASE WHEN a.status = 'Late'    THEN 1 END) AS late,
       COUNT(CASE WHEN a.status = 'Excused' THEN 1 END) AS excused,
       ROUND(100 * COUNT(CASE WHEN a.status = 'Present' THEN 1 END) / COUNT(*)) AS present_percent
  FROM attendance a
  JOIN enrollments      e ON e.enrollment_id = a.enrollment_id
  JOIN students         s ON s.student_id    = e.student_id
  JOIN course_offerings o ON o.offering_id   = e.offering_id
  JOIN courses          c ON c.course_id     = o.course_id
 GROUP BY e.enrollment_id, s.student_id, s.first_name, s.last_name, c.course_code;

CREATE OR REPLACE VIEW v_exam_summary AS
SELECT x.exam_id,
       c.course_code,
       x.exam_name,
       x.exam_date,
       x.total_marks,
       COUNT(r.result_id)                                                  AS results,
       ROUND(AVG(100 * r.obtained_marks / x.total_marks), 1)               AS average_percent,
       COUNT(CASE WHEN r.obtained_marks >= x.passing_marks THEN 1 END)     AS passed
  FROM exams x
  JOIN course_offerings o ON o.offering_id = x.offering_id
  JOIN courses          c ON c.course_id   = o.course_id
  LEFT JOIN exam_results r ON r.exam_id    = x.exam_id
 GROUP BY x.exam_id, c.course_code, x.exam_name, x.exam_date, x.total_marks;
EXIT
