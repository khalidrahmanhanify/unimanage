-- 04  Keys and rules: 14 primary keys, 17 foreign keys, uniqueness and value checks.
-- Run as UNIVERSITY_APP.
-- No foreign key cascades. Deleting a student with history fails with ORA-02292 on purpose.

WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET FEEDBACK OFF

-- Primary keys
ALTER TABLE departments      ADD CONSTRAINT pk_departments      PRIMARY KEY (department_id);
ALTER TABLE students         ADD CONSTRAINT pk_students         PRIMARY KEY (student_id);
ALTER TABLE teachers         ADD CONSTRAINT pk_teachers         PRIMARY KEY (teacher_id);
ALTER TABLE academic_years   ADD CONSTRAINT pk_academic_years   PRIMARY KEY (year_id);
ALTER TABLE semesters        ADD CONSTRAINT pk_semesters        PRIMARY KEY (semester_id);
ALTER TABLE courses          ADD CONSTRAINT pk_courses          PRIMARY KEY (course_id);
ALTER TABLE course_offerings ADD CONSTRAINT pk_course_offerings PRIMARY KEY (offering_id);
ALTER TABLE enrollments      ADD CONSTRAINT pk_enrollments      PRIMARY KEY (enrollment_id);
ALTER TABLE attendance       ADD CONSTRAINT pk_attendance       PRIMARY KEY (attendance_id);
ALTER TABLE exams            ADD CONSTRAINT pk_exams            PRIMARY KEY (exam_id);
ALTER TABLE exam_results     ADD CONSTRAINT pk_exam_results     PRIMARY KEY (result_id);
ALTER TABLE fee_types        ADD CONSTRAINT pk_fee_types        PRIMARY KEY (fee_type_id);
ALTER TABLE student_invoices ADD CONSTRAINT pk_student_invoices PRIMARY KEY (invoice_id);
ALTER TABLE payments         ADD CONSTRAINT pk_payments         PRIMARY KEY (payment_id);

-- Foreign keys
ALTER TABLE students         ADD CONSTRAINT fk_student_department  FOREIGN KEY (department_id) REFERENCES departments (department_id);
ALTER TABLE teachers         ADD CONSTRAINT fk_teacher_department  FOREIGN KEY (department_id) REFERENCES departments (department_id);
ALTER TABLE courses          ADD CONSTRAINT fk_course_department   FOREIGN KEY (department_id) REFERENCES departments (department_id);
ALTER TABLE semesters        ADD CONSTRAINT fk_semester_year       FOREIGN KEY (year_id)       REFERENCES academic_years (year_id);
ALTER TABLE course_offerings ADD CONSTRAINT fk_offering_course     FOREIGN KEY (course_id)     REFERENCES courses (course_id);
ALTER TABLE course_offerings ADD CONSTRAINT fk_offering_teacher    FOREIGN KEY (teacher_id)    REFERENCES teachers (teacher_id);
ALTER TABLE course_offerings ADD CONSTRAINT fk_offering_semester   FOREIGN KEY (semester_id)   REFERENCES semesters (semester_id);
ALTER TABLE enrollments      ADD CONSTRAINT fk_enroll_student      FOREIGN KEY (student_id)    REFERENCES students (student_id);
ALTER TABLE enrollments      ADD CONSTRAINT fk_enroll_offering     FOREIGN KEY (offering_id)   REFERENCES course_offerings (offering_id);
ALTER TABLE attendance       ADD CONSTRAINT fk_attend_enroll       FOREIGN KEY (enrollment_id) REFERENCES enrollments (enrollment_id);
ALTER TABLE exams            ADD CONSTRAINT fk_exam_offering       FOREIGN KEY (offering_id)   REFERENCES course_offerings (offering_id);
ALTER TABLE exam_results     ADD CONSTRAINT fk_result_exam         FOREIGN KEY (exam_id)       REFERENCES exams (exam_id);
ALTER TABLE exam_results     ADD CONSTRAINT fk_result_enroll       FOREIGN KEY (enrollment_id) REFERENCES enrollments (enrollment_id);
ALTER TABLE student_invoices ADD CONSTRAINT fk_invoice_student     FOREIGN KEY (student_id)    REFERENCES students (student_id);
ALTER TABLE student_invoices ADD CONSTRAINT fk_invoice_fee_type    FOREIGN KEY (fee_type_id)   REFERENCES fee_types (fee_type_id);
ALTER TABLE student_invoices ADD CONSTRAINT fk_invoice_year        FOREIGN KEY (year_id)       REFERENCES academic_years (year_id);
ALTER TABLE payments         ADD CONSTRAINT fk_payment_invoice     FOREIGN KEY (invoice_id)    REFERENCES student_invoices (invoice_id);

-- Uniqueness
ALTER TABLE departments      ADD CONSTRAINT uq_department_name  UNIQUE (department_name);
ALTER TABLE departments      ADD CONSTRAINT uq_department_code  UNIQUE (department_code);
ALTER TABLE courses          ADD CONSTRAINT uq_course_code      UNIQUE (course_code);
ALTER TABLE academic_years   ADD CONSTRAINT uq_year_name        UNIQUE (year_name);
ALTER TABLE semesters        ADD CONSTRAINT uq_semester_in_year UNIQUE (year_id, semester_name);
ALTER TABLE enrollments      ADD CONSTRAINT uq_enroll_once      UNIQUE (student_id, offering_id);
ALTER TABLE attendance       ADD CONSTRAINT uq_attendance_day   UNIQUE (enrollment_id, attendance_date);
ALTER TABLE exam_results     ADD CONSTRAINT uq_result_once      UNIQUE (exam_id, enrollment_id);
ALTER TABLE fee_types        ADD CONSTRAINT uq_fee_name         UNIQUE (fee_name);

-- Allowed values
ALTER TABLE students         ADD CONSTRAINT ck_student_gender   CHECK (gender IN ('Male', 'Female'));
ALTER TABLE students         ADD CONSTRAINT ck_student_status   CHECK (student_status IN ('Active', 'Graduated', 'Suspended', 'Withdrawn'));
ALTER TABLE teachers         ADD CONSTRAINT ck_teacher_gender   CHECK (gender IN ('Male', 'Female'));
ALTER TABLE teachers         ADD CONSTRAINT ck_teacher_salary   CHECK (salary >= 0);
ALTER TABLE academic_years   ADD CONSTRAINT ck_year_status      CHECK (status IN ('Active', 'Inactive'));
ALTER TABLE academic_years   ADD CONSTRAINT ck_year_dates       CHECK (end_date >= start_date);
ALTER TABLE semesters        ADD CONSTRAINT ck_semester_dates   CHECK (end_date >= start_date);
ALTER TABLE courses          ADD CONSTRAINT ck_course_credits   CHECK (credit_hours BETWEEN 1 AND 10);
ALTER TABLE course_offerings ADD CONSTRAINT ck_offering_seats   CHECK (capacity > 0);
ALTER TABLE enrollments      ADD CONSTRAINT ck_enroll_status    CHECK (status IN ('Enrolled', 'Completed', 'Withdrawn'));
ALTER TABLE attendance       ADD CONSTRAINT ck_attend_status    CHECK (status IN ('Present', 'Absent', 'Late', 'Excused'));
-- A time of day would let the same student be marked twice on one day.
ALTER TABLE attendance       ADD CONSTRAINT ck_attend_whole_day CHECK (attendance_date = TRUNC(attendance_date));
ALTER TABLE exams            ADD CONSTRAINT ck_exam_marks       CHECK (total_marks > 0 AND passing_marks BETWEEN 0 AND total_marks);
ALTER TABLE exam_results     ADD CONSTRAINT ck_result_marks     CHECK (obtained_marks >= 0);
ALTER TABLE student_invoices ADD CONSTRAINT ck_invoice_amount   CHECK (amount > 0);
ALTER TABLE student_invoices ADD CONSTRAINT ck_invoice_dates    CHECK (due_date >= issue_date);
ALTER TABLE student_invoices ADD CONSTRAINT ck_invoice_status   CHECK (status IN ('Unpaid', 'Partial', 'Paid'));
ALTER TABLE payments         ADD CONSTRAINT ck_payment_amount   CHECK (amount_paid > 0);
ALTER TABLE payments         ADD CONSTRAINT ck_payment_method   CHECK (payment_method IN ('Cash', 'Bank Transfer', 'Card', 'Online'));
EXIT
