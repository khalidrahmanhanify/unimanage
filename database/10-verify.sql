-- 10  Check the finished database. Reads only.
-- Run as UNIVERSITY_APP.  Every line should start with OK.

SET SERVEROUTPUT ON SIZE UNLIMITED FEEDBACK OFF LINESIZE 160 TRIMSPOOL ON
WHENEVER SQLERROR EXIT FAILURE

DECLARE
  v_failed PLS_INTEGER := 0;
  v_count  PLS_INTEGER;

  PROCEDURE check_that(p_ok BOOLEAN, p_text VARCHAR2) IS
  BEGIN
    IF NOT NVL(p_ok, FALSE) THEN v_failed := v_failed + 1; END IF;
    DBMS_OUTPUT.PUT_LINE(CASE WHEN p_ok THEN 'OK    ' ELSE 'FAIL  ' END || p_text);
  END;

  FUNCTION number_of(p_sql VARCHAR2) RETURN PLS_INTEGER IS
    v_result PLS_INTEGER;
  BEGIN
    EXECUTE IMMEDIATE 'SELECT COUNT(*) FROM ' || p_sql INTO v_result;
    RETURN v_result;
  END;
BEGIN
  v_count := number_of('user_tables');
  check_that(v_count = 14, v_count || ' of 14 tables');
  v_count := number_of('user_constraints WHERE constraint_type = ''R'' AND status = ''ENABLED'' AND validated = ''VALIDATED''');
  check_that(v_count = 17, v_count || ' of 17 foreign keys enabled and validated');
  v_count := number_of('user_constraints WHERE status <> ''ENABLED''');
  check_that(v_count = 0, v_count || ' disabled constraints');
  v_count := number_of('user_triggers WHERE status = ''ENABLED''');
  check_that(v_count = 5, v_count || ' of 5 triggers enabled');
  v_count := number_of('user_views');
  check_that(v_count = 4, v_count || ' of 4 report views');
  v_count := number_of('user_objects WHERE status <> ''VALID''');
  check_that(v_count = 0, v_count || ' invalid objects');

  -- Rules the triggers keep. Any row here means data came in around them.
  v_count := number_of('v_class_seats WHERE seats_left < 0');
  check_that(v_count = 0, v_count || ' classes over capacity');
  v_count := number_of('exam_results r JOIN exams x ON x.exam_id = r.exam_id JOIN enrollments e '
    || 'ON e.enrollment_id = r.enrollment_id WHERE x.offering_id <> e.offering_id OR r.obtained_marks > x.total_marks');
  check_that(v_count = 0, v_count || ' results that do not fit their exam');

  BEGIN
    EXECUTE IMMEDIATE 'SELECT COUNT(*) FROM user_ords_enabled_objects WHERE status = ''ENABLED''' INTO v_count;
    check_that(v_count = 14, v_count || ' of 14 tables published through ORDS');
  EXCEPTION
    WHEN OTHERS THEN check_that(FALSE, 'ORDS is not installed in this database yet');
  END;

  DBMS_OUTPUT.PUT_LINE('');
  FOR t IN (SELECT table_name FROM user_tables ORDER BY table_name) LOOP
    DBMS_OUTPUT.PUT_LINE('      ' || RPAD(LOWER(t.table_name), 20) || LPAD(number_of(t.table_name), 7) || ' rows');
  END LOOP;

  IF v_failed > 0 THEN
    RAISE_APPLICATION_ERROR(-20098, v_failed || ' checks failed');
  END IF;
END;
/
EXIT
