-- 06  Rules that need more than one row or table to check.
-- Run as UNIVERSITY_APP.
-- SQL*Plus shows the text of a broken rule. ORDS keeps it back and only answers with an error, so
-- the web app checks the same rules itself: src/services/ords.js and the "validate" of each page.

WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET FEEDBACK OFF DEFINE OFF

-- A class cannot take more students than it has seats.
-- The class row is locked first, so two people enrolling at the same moment
-- cannot both take the last seat.
CREATE OR REPLACE TRIGGER trg_enrollment_seats
FOR INSERT OR UPDATE OF offering_id, status ON enrollments
COMPOUND TRIGGER
  TYPE t_offerings IS TABLE OF BOOLEAN INDEX BY PLS_INTEGER;
  g_offerings t_offerings;

  AFTER EACH ROW IS
  BEGIN
    IF :NEW.status = 'Enrolled' THEN
      g_offerings(:NEW.offering_id) := TRUE;
    END IF;
  END AFTER EACH ROW;

  AFTER STATEMENT IS
    v_offering PLS_INTEGER := g_offerings.FIRST;
    v_capacity course_offerings.capacity%TYPE;
    v_taken    PLS_INTEGER;
  BEGIN
    WHILE v_offering IS NOT NULL LOOP
      SELECT capacity INTO v_capacity
        FROM course_offerings WHERE offering_id = v_offering FOR UPDATE;
      SELECT COUNT(*) INTO v_taken
        FROM enrollments WHERE offering_id = v_offering AND status = 'Enrolled';
      IF v_taken > v_capacity THEN
        RAISE_APPLICATION_ERROR(-20001, 'This class is full. All ' || v_capacity || ' seats are taken.');
      END IF;
      v_offering := g_offerings.NEXT(v_offering);
    END LOOP;
  END AFTER STATEMENT;
END trg_enrollment_seats;
/

-- Seats cannot be cut below the number of students already in the class.
CREATE OR REPLACE TRIGGER trg_offering_seats
BEFORE UPDATE OF capacity ON course_offerings
FOR EACH ROW
WHEN (NEW.capacity < OLD.capacity)
DECLARE
  v_taken PLS_INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_taken
    FROM enrollments WHERE offering_id = :NEW.offering_id AND status = 'Enrolled';
  IF v_taken > :NEW.capacity THEN
    RAISE_APPLICATION_ERROR(-20002, v_taken || ' students are enrolled in this class. Capacity cannot go below that.');
  END IF;
END trg_offering_seats;
/

-- Marks must fit the exam, and the student must be in the class that sat it.
CREATE OR REPLACE TRIGGER trg_result_rules
BEFORE INSERT OR UPDATE ON exam_results
FOR EACH ROW
DECLARE
  v_total          exams.total_marks%TYPE;
  v_exam_class     exams.offering_id%TYPE;
  v_student_class  enrollments.offering_id%TYPE;
BEGIN
  SELECT total_marks, offering_id INTO v_total, v_exam_class
    FROM exams WHERE exam_id = :NEW.exam_id;
  SELECT offering_id INTO v_student_class
    FROM enrollments WHERE enrollment_id = :NEW.enrollment_id;

  IF v_exam_class <> v_student_class THEN
    RAISE_APPLICATION_ERROR(-20003, 'This student is not in the class that takes this exam.');
  END IF;
  IF :NEW.obtained_marks > v_total THEN
    RAISE_APPLICATION_ERROR(-20004, 'Marks cannot be more than the exam total of ' || v_total || '.');
  END IF;
EXCEPTION
  -- A missing exam or enrollment is reported by its foreign key.
  WHEN NO_DATA_FOUND THEN NULL;
END trg_result_rules;
/

-- An exam with results cannot move to another class or drop below marks already given.
CREATE OR REPLACE TRIGGER trg_exam_with_results
BEFORE UPDATE OF offering_id, total_marks ON exams
FOR EACH ROW
DECLARE
  v_results PLS_INTEGER;
  v_highest exam_results.obtained_marks%TYPE;
BEGIN
  SELECT COUNT(*), MAX(obtained_marks) INTO v_results, v_highest
    FROM exam_results WHERE exam_id = :NEW.exam_id;
  IF v_results > 0 AND :NEW.offering_id <> :OLD.offering_id THEN
    RAISE_APPLICATION_ERROR(-20005, 'This exam has ' || v_results || ' results, so it cannot move to another class.');
  END IF;
  IF :NEW.total_marks < v_highest THEN
    RAISE_APPLICATION_ERROR(-20006, 'A student already has ' || v_highest || ' marks. The total cannot be lower.');
  END IF;
END trg_exam_with_results;
/

-- Adding, changing or deleting a payment updates the status of its invoice.
CREATE OR REPLACE TRIGGER trg_payment_status
FOR INSERT OR UPDATE OR DELETE ON payments
COMPOUND TRIGGER
  TYPE t_invoices IS TABLE OF BOOLEAN INDEX BY PLS_INTEGER;
  g_invoices t_invoices;

  AFTER EACH ROW IS
  BEGIN
    IF :OLD.invoice_id IS NOT NULL THEN g_invoices(:OLD.invoice_id) := TRUE; END IF;
    IF :NEW.invoice_id IS NOT NULL THEN g_invoices(:NEW.invoice_id) := TRUE; END IF;
  END AFTER EACH ROW;

  AFTER STATEMENT IS
    v_invoice PLS_INTEGER := g_invoices.FIRST;
    v_paid    student_invoices.amount%TYPE;
  BEGIN
    WHILE v_invoice IS NOT NULL LOOP
      SELECT NVL(SUM(amount_paid), 0) INTO v_paid
        FROM payments WHERE invoice_id = v_invoice;
      UPDATE student_invoices
         SET status = CASE WHEN v_paid = 0      THEN 'Unpaid'
                           WHEN v_paid < amount THEN 'Partial'
                           ELSE 'Paid' END
       WHERE invoice_id = v_invoice;
      v_invoice := g_invoices.NEXT(v_invoice);
    END LOOP;
  END AFTER STATEMENT;
END trg_payment_status;
/

-- Stop here if any trigger failed to compile.
DECLARE
  v_errors PLS_INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_errors FROM user_errors WHERE type = 'TRIGGER';
  IF v_errors > 0 THEN
    RAISE_APPLICATION_ERROR(-20099, v_errors || ' trigger errors. See USER_ERRORS.');
  END IF;
END;
/
EXIT
