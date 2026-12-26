-- 09  Publish the tables as REST collections through ORDS.
-- Run as UNIVERSITY_APP after ORDS has been installed in ORCLPDB.
-- The web addresses below are the ones src/services/ords.js asks for.
--
-- There is no login on these addresses. The sign-in page only guards the web app, so the
-- setup lets ORDS listen on this computer alone. Add ORDS privileges and OAuth before
-- opening it to a network.

WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET FEEDBACK OFF

BEGIN
  ORDS.ENABLE_SCHEMA(
    p_enabled             => TRUE,
    p_schema              => USER,
    p_url_mapping_type    => 'BASE_PATH',
    p_url_mapping_pattern => 'university',
    p_auto_rest_auth      => FALSE);

  FOR t IN (
    SELECT 'DEPARTMENTS' AS name, 'departments' AS alias FROM dual UNION ALL
    SELECT 'STUDENTS',         'students'         FROM dual UNION ALL
    SELECT 'TEACHERS',         'teachers'         FROM dual UNION ALL
    SELECT 'ACADEMIC_YEARS',   'academic-years'   FROM dual UNION ALL
    SELECT 'SEMESTERS',        'semesters'        FROM dual UNION ALL
    SELECT 'COURSES',          'courses'          FROM dual UNION ALL
    SELECT 'COURSE_OFFERINGS', 'course-offerings' FROM dual UNION ALL
    SELECT 'ENROLLMENTS',      'enrollments'      FROM dual UNION ALL
    SELECT 'ATTENDANCE',       'attendance'       FROM dual UNION ALL
    SELECT 'EXAMS',            'exams'            FROM dual UNION ALL
    SELECT 'EXAM_RESULTS',     'exam-results'     FROM dual UNION ALL
    SELECT 'FEE_TYPES',        'fee-types'        FROM dual UNION ALL
    SELECT 'STUDENT_INVOICES', 'student-invoices' FROM dual UNION ALL
    SELECT 'PAYMENTS',         'payments'         FROM dual
  ) LOOP
    ORDS.ENABLE_OBJECT(
      p_enabled        => TRUE,
      p_schema         => USER,
      p_object         => t.name,
      p_object_type    => 'TABLE',
      p_object_alias   => t.alias,
      p_auto_rest_auth => FALSE);
  END LOOP;
  COMMIT;
END;
/
EXIT
