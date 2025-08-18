from extensions import mysql

def log_action(admin_user_id, action, target_table=None, target_id=None, description=None):
    """
    Inserts a new audit log entry into the audit_logs table.
    
    Parameters:
        admin_user_id (int): ID of the admin user performing the action
        action (str): Brief description of the action performed (e.g. "Approved location")
        target_table (str, optional): Name of the table affected (e.g. "locations")
        target_id (int, optional): ID of the record affected
        description (str, optional): Detailed description of the action
    """
    try:
        cur = mysql.connection.cursor()
        query = """
            INSERT INTO audit_logs (admin_user_id, action, target_table, target_id, description)
            VALUES (%s, %s, %s, %s, %s)
        """
        cur.execute(query, (admin_user_id, action, target_table, target_id, description))
        mysql.connection.commit()
    except Exception as e:
        # Ideally, log this error somewhere else (file/log service)
        print(f"Audit Log Error: {e}")
    finally:
        cur.close()

