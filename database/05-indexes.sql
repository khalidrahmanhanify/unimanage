-- 05  Indexes. Primary keys and unique constraints already have theirs.
-- Run as UNIVERSITY_APP.

WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET FEEDBACK OFF

-- One account per address, whatever the capital letters
CREATE UNIQUE INDEX uq_students_email ON students (LOWER(email));
CREATE UNIQUE INDEX uq_teachers_email ON teachers (LOWER(email));

-- Foreign keys not already led by a unique constraint. Without these, deleting or
-- changing a parent row locks the whole child table while Oracle looks for children.
CREATE INDEX ix_students_department  ON students (department_id);
CREATE INDEX ix_teachers_department  ON teachers (department_id);
CREATE INDEX ix_courses_department   ON courses (department_id);
CREATE INDEX ix_offerings_course     ON course_offerings (course_id);
CREATE INDEX ix_offerings_teacher    ON course_offerings (teacher_id);
CREATE INDEX ix_offerings_semester   ON course_offerings (semester_id);
CREATE INDEX ix_enrollments_offering ON enrollments (offering_id, status);
CREATE INDEX ix_exams_offering       ON exams (offering_id);
CREATE INDEX ix_results_enrollment   ON exam_results (enrollment_id);
CREATE INDEX ix_invoices_student     ON student_invoices (student_id);
CREATE INDEX ix_invoices_fee_type    ON student_invoices (fee_type_id);
CREATE INDEX ix_invoices_year        ON student_invoices (year_id);
CREATE INDEX ix_payments_invoice     ON payments (invoice_id);

-- Common lookups by date
CREATE INDEX ix_attendance_date      ON attendance (attendance_date);
CREATE INDEX ix_exams_date           ON exams (exam_date);
CREATE INDEX ix_invoices_due         ON student_invoices (status, due_date);
EXIT
