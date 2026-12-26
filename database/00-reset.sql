-- 00  Erase this project's tables and views, ready to be built again.
-- Run as UNIVERSITY_APP. "npm run db:setup -- --reset" asks first and then runs it.

WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET FEEDBACK OFF

BEGIN
  IF USER <> 'UNIVERSITY_APP' THEN
    RAISE_APPLICATION_ERROR(-20097, 'Log in as UNIVERSITY_APP. This is ' || USER || '.');
  END IF;
  FOR v IN (SELECT view_name FROM user_views) LOOP
    EXECUTE IMMEDIATE 'DROP VIEW "' || v.view_name || '"';
  END LOOP;
  FOR t IN (SELECT table_name FROM user_tables) LOOP
    EXECUTE IMMEDIATE 'DROP TABLE "' || t.table_name || '" CASCADE CONSTRAINTS PURGE';
  END LOOP;
END;
/
EXIT
