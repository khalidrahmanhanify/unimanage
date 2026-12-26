-- A temporary account for the ORDS installer. The setup drops it a minute later.
-- Run as:  sqlplus / as sysdba @ords/create-installer.sql <password> <path of ords_installer_privileges.sql>
-- The installer normally logs in as SYS. This way nobody needs the SYS password, and the
-- installer can only reach ORCLPDB.

WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET FEEDBACK OFF VERIFY OFF
DEFINE installer_password = '&1'
DEFINE privileges_script = '&2'

ALTER SESSION SET CONTAINER = ORCLPDB;
SET SERVEROUTPUT ON

DECLARE
  v_count PLS_INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM dba_users WHERE username = 'ORDS_SETUP';
  IF v_count = 1 THEN
    EXECUTE IMMEDIATE 'ALTER USER ords_setup IDENTIFIED BY "&installer_password" ACCOUNT UNLOCK';
  ELSE
    EXECUTE IMMEDIATE 'CREATE USER ords_setup IDENTIFIED BY "&installer_password"';
  END IF;
END;
/
@"&privileges_script" ORDS_SETUP
EXIT
