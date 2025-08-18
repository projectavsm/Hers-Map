from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from extensions import mysql
import MySQLdb.cursors
import datetime
from logs.audit import log_action

# Create blueprint for admin routes
admin_bp = Blueprint("admin", __name__)

# =======================================================
# HELPER: Admin-only check
# =======================================================
def admin_required(fn):
    """
    Decorator to check if the current user has admin privileges.
    Uses JWT claims where "role" must equal "admin".
    """
    from functools import wraps

    @wraps(fn)
    def wrapper(*args, **kwargs):
        claims = get_jwt()
        if claims.get("role") != "admin":
            return jsonify({"msg": "Admin access required"}), 403
        return fn(*args, **kwargs)

    return wrapper


# =======================================================
# ROUTE: Get all pending locations for approval
# =======================================================
@admin_bp.route("/locations/pending", methods=["GET"])
@jwt_required()
@admin_required
def get_pending_locations():
    """
    Fetch all locations where is_approved = FALSE (i.e. pending).
    """
    cursor = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
    cursor.execute("SELECT * FROM locations WHERE is_approved = FALSE")
    locations = cursor.fetchall()
    cursor.close()
    return jsonify(locations), 200


# =======================================================
# ROUTE: Approve or reject a location
# =======================================================
@admin_bp.route("/locations/review/<int:location_id>", methods=["POST"])
@jwt_required()
@admin_required
def review_location(location_id):
    """
    Admin approves or rejects a submitted location.
    Body must contain {"action": "approve"} or {"action": "reject"}.
    - Approve: sets is_approved = TRUE
    - Reject: deletes the location (or could mark rejected if column exists)
    """
    data = request.json
    action = data.get("action")

    if action not in ["approve", "reject"]:
        return jsonify({"msg": "Invalid action"}), 400

    cursor = mysql.connection.cursor(MySQLdb.cursors.DictCursor)

    if action == "approve":
        cursor.execute("UPDATE locations SET is_approved = TRUE WHERE id = %s", (location_id,))
        result_action = "approved"
    else:  # reject
        cursor.execute("DELETE FROM locations WHERE id = %s", (location_id,))
        result_action = "rejected"

    mysql.connection.commit()
    cursor.close()

    # ✅ Audit log
    admin_id = get_jwt_identity()
    log_action(
        admin_user_id=admin_id,
        action=f"Location {result_action}",
        target_table="locations",
        target_id=location_id,
        description=f"Admin {admin_id} {result_action} location {location_id}"
    )

    return jsonify({"msg": f"Location {result_action}"}), 200


# =======================================================
# ROUTE: View flagged reports from users
# =======================================================
@admin_bp.route("/reports", methods=["GET"])
@jwt_required()
@admin_required
def view_reports():
    """
    Admin views all user-submitted reports.
    """
    cursor = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
    cursor.execute("SELECT * FROM reports ORDER BY created_at DESC")
    reports = cursor.fetchall()
    cursor.close()
    return jsonify(reports), 200


# =======================================================
# ROUTE: Ban abusive user
# =======================================================
@admin_bp.route("/users/ban/<int:user_id>", methods=["POST"])
@jwt_required()
@admin_required
def ban_user(user_id):
    """
    Admin bans a user by setting their 'banned' flag.
    NOTE: Make sure 'banned BOOLEAN DEFAULT FALSE' exists in your users table.
    """
    cursor = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
    cursor.execute("UPDATE users SET banned = TRUE WHERE id = %s", (user_id,))
    mysql.connection.commit()
    cursor.close()

    # ✅ Audit log
    admin_id = get_jwt_identity()
    log_action(
        admin_user_id=admin_id,
        action="User banned",
        target_table="users",
        target_id=user_id,
        description=f"Admin {admin_id} banned user {user_id}"
    )

    return jsonify({"msg": f"User {user_id} has been banned"}), 200


# =======================================================
# ROUTE: Get analytics (views per location, etc.)
# =======================================================
@admin_bp.route("/analytics/views", methods=["GET"])
@jwt_required()
@admin_required
def location_views():
    """
    Admin checks analytics of location views.
    Example: How many times each location has been viewed.
    """
    cursor = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
    cursor.execute("""
        SELECT l.id, l.name, COUNT(v.id) AS view_count
        FROM locations l
        LEFT JOIN views v ON l.id = v.location_id
        GROUP BY l.id, l.name
        ORDER BY view_count DESC
    """)
    analytics = cursor.fetchall()
    cursor.close()
    return jsonify(analytics), 200
