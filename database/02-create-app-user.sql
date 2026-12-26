-- 02  Create the application account UNIVERSITY_APP inside ORCLPDB.
-- Run as:  sqlplus / as sysdba @02-create-app-user.sql <password>
-- The account can work in its own schema and nowhere else.

WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET FEEDBACK OFF VERIFY OFF
DEFINE app_password = '&1'

ALTER SESSION SET CONTAINER = ORCLPDB;
SET SERVEROUTPUT ON

DECLARE
  v_count PLS_INTEGER;
  v_dir   VARCHAR2(500);
  v_slash VARCHAR2(1);
  v_omf   VARCHAR2(500);
BEGIN
  -- Its own tablespace, so this project's data is easy to size, back up and remove.
  SELECT COUNT(*) INTO v_count FROM dba_tablespaces WHERE tablespace_name = 'UNIVERSITY_DATA';
  IF v_count = 0 THEN
    SELECT MAX(value) INTO v_omf FROM v$parameter WHERE name = 'db_create_file_dest';
    IF v_omf IS NULL THEN
      SELECT MIN(file_name) INTO v_dir FROM dba_data_files WHERE tablespace_name = 'SYSTEM';
      v_slash := CASE WHEN INSTR(v_dir, '\') > 0 THEN '\' ELSE '/' END;
      v_dir   := '''' || SUBSTR(v_dir, 1, INSTR(v_dir, v_slash, -1)) || 'UNIVERSITY_DATA01.DBF'' ';
    END IF;
    EXECUTE IMMEDIATE 'CREATE TABLESPACE university_data DATAFILE ' || v_dir
      || 'SIZE 64M AUTOEXTEND ON NEXT 32M MAXSIZE 2G';
    DBMS_OUTPUT.PUT_LINE('Created tablespace UNIVERSITY_DATA');
  END IF;

  -- Oracle's default profile expires passwords after 180 days, which would silently
  -- stop the app. Accounts that no person logs in with get a profile that does not.
  SELECT COUNT(*) INTO v_count FROM dba_profiles WHERE profile = 'UNIVERSITY_SERVICE';
  IF v_count = 0 THEN
    EXECUTE IMMEDIATE 'CREATE PROFILE university_service LIMIT '
      || 'PASSWORD_LIFE_TIME UNLIMITED INACTIVE_ACCOUNT_TIME UNLIMITED FAILED_LOGIN_ATTEMPTS 10';
  END IF;

  SELECT COUNT(*) INTO v_count FROM dba_users WHERE username = 'UNIVERSITY_APP';
  IF v_count = 0 THEN
    EXECUTE IMMEDIATE 'CREATE USER university_app IDENTIFIED BY "&app_password"'
      || ' DEFAULT TABLESPACE university_data TEMPORARY TABLESPACE temp'
      || ' QUOTA UNLIMITED ON university_data PROFILE university_service';
    DBMS_OUTPUT.PUT_LINE('Created user UNIVERSITY_APP');
  ELSE
    DBMS_OUTPUT.PUT_LINE('User UNIVERSITY_APP already exists, password unchanged');
  END IF;
END;
/

GRANT CREATE SESSION, CREATE TABLE, CREATE SEQUENCE, CREATE VIEW, CREATE TRIGGER, CREATE PROCEDURE
  TO university_app;
EXIT
