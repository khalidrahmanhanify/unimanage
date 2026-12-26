-- Remove the temporary account made by ords/create-installer.sql.
-- Run as:  sqlplus / as sysdba @ords/drop-installer.sql

WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET FEEDBACK OFF VERIFY OFF

ALTER SESSION SET CONTAINER = ORCLPDB;
SET SERVEROUTPUT ON

-- Oracle takes back the object grants a user has given when that user is dropped, and ORDS
-- would lose packages it needs. SYS gives the same grants first.
BEGIN
  FOR g IN (
    SELECT privilege, owner, table_name, grantee, MAX(grantable) AS grantable
      FROM dba_tab_privs
     WHERE grantor = 'ORDS_SETUP' AND type <> 'USER'
     GROUP BY privilege, owner, table_name, grantee
  ) LOOP
    EXECUTE IMMEDIATE 'GRANT ' || g.privilege || ' ON "' || g.owner || '"."' || g.table_name
      || '" TO "' || g.grantee || '"' || CASE WHEN g.grantable = 'YES' THEN ' WITH GRANT OPTION' END;
  END LOOP;
END;
/

DECLARE
  v_count PLS_INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM dba_users WHERE username = 'ORDS_SETUP';
  IF v_count = 1 THEN
    EXECUTE IMMEDIATE 'DROP USER ords_setup CASCADE';
  END IF;

  -- The account ORDS logs in with must not stop working when a password gets old.
  SELECT COUNT(*) INTO v_count FROM dba_users WHERE username = 'ORDS_PUBLIC_USER';
  IF v_count = 1 THEN
    EXECUTE IMMEDIATE 'ALTER USER ords_public_user PROFILE university_service';
  END IF;
END;
/
EXIT
