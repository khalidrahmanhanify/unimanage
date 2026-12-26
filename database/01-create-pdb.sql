-- 01  Create the pluggable database ORCLPDB.
-- Run as:  sqlplus / as sysdba @01-create-pdb.sql
-- Nothing happens to other pluggable databases. If ORCLPDB exists, it is only opened.

WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET SERVEROUTPUT ON FEEDBACK OFF VERIFY OFF

DECLARE
  c_pdb       CONSTANT VARCHAR2(30) := 'ORCLPDB';
  v_count     PLS_INTEGER;
  v_mode      VARCHAR2(20);
  v_seed_dir  VARCHAR2(500);
  v_new_dir   VARCHAR2(500);
  v_slash     VARCHAR2(1);
  v_convert   VARCHAR2(1200);
  v_omf       VARCHAR2(500);
BEGIN
  SELECT COUNT(*) INTO v_count FROM v$pdbs WHERE name = c_pdb;

  IF v_count = 0 THEN
    -- Put the new files next to the seed files, unless Oracle manages file names itself.
    SELECT MAX(value) INTO v_omf FROM v$parameter WHERE name = 'db_create_file_dest';
    IF v_omf IS NULL THEN
      SELECT MIN(name) INTO v_seed_dir FROM v$datafile WHERE con_id = 2;
      v_slash    := CASE WHEN INSTR(v_seed_dir, '\') > 0 THEN '\' ELSE '/' END;
      v_seed_dir := SUBSTR(v_seed_dir, 1, INSTR(v_seed_dir, v_slash, -1));
      v_new_dir  := SUBSTR(v_seed_dir, 1, INSTR(v_seed_dir, v_slash, -1, 2)) || c_pdb || v_slash;
      v_convert  := ' FILE_NAME_CONVERT = (''' || v_seed_dir || ''', ''' || v_new_dir || ''')';
    END IF;

    -- Oracle insists on a local administrator. It gets a random password and is locked below.
    EXECUTE IMMEDIATE 'CREATE PLUGGABLE DATABASE ' || c_pdb
      || ' ADMIN USER pdb_admin IDENTIFIED BY "' || DBMS_RANDOM.STRING('x', 24) || 'a#1"'
      || v_convert;
    DBMS_OUTPUT.PUT_LINE('Created pluggable database ' || c_pdb);
  ELSE
    DBMS_OUTPUT.PUT_LINE('Pluggable database ' || c_pdb || ' already exists');
  END IF;

  SELECT open_mode INTO v_mode FROM v$pdbs WHERE name = c_pdb;
  IF v_mode <> 'READ WRITE' THEN
    EXECUTE IMMEDIATE 'ALTER PLUGGABLE DATABASE ' || c_pdb || ' OPEN';
  END IF;

  -- Reopen it by itself whenever Oracle restarts.
  EXECUTE IMMEDIATE 'ALTER PLUGGABLE DATABASE ' || c_pdb || ' SAVE STATE';
  DBMS_OUTPUT.PUT_LINE(c_pdb || ' is open and will reopen after a restart');
END;
/

ALTER SESSION SET CONTAINER = ORCLPDB;

DECLARE
  v_count PLS_INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM dba_users WHERE username = 'PDB_ADMIN';
  IF v_count = 1 THEN
    EXECUTE IMMEDIATE 'ALTER USER pdb_admin ACCOUNT LOCK';
  END IF;
END;
/
EXIT
