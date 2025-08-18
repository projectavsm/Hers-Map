from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt
from werkzeug.security import generate_password_hash, check_password_hash
from extensions import mysql
import MySQLdb.cursors  # ✅ Needed for DictCursor

# Create blueprint for authentication routes
auth_bp = Blueprint("auth", __name__)

# =======================================================
# USER SIGNUP ROUTE
# =======================================================
@auth_bp.route("/signup", methods=["POST"])
def signup():
    """
    Register a new user.
    - Requires: name, email, password, consent
    - Hashes password securely before storing
    - Prevents duplicate email registration
    """
    data = request.json
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    consent = data.get("consent")  # ✅ GDPR-like consent

    # Basic validation
    if not (name and email and password):
        return jsonify({"msg": "Name, email, and password are required"}), 400
    if consent is not True:
        return jsonify({"msg": "Consent is required"}), 400

    # Hash the password securely before saving
    hashed_password = generate_password_hash(password)

    cursor = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
    try:
        cursor.execute(
            """
            INSERT INTO users (name, email, password, consent)
            VALUES (%s, %s, %s, %s)
            """,
            (name, email, hashed_password, consent)
        )
        mysql.connection.commit()
    except Exception as e:
        # Likely duplicate email or DB error
        return jsonify({
            "msg": "Email already registered or database error",
            "error": str(e)
        }), 409
    finally:
        cursor.close()

    return jsonify({"msg": "User registered successfully"}), 201


# =======================================================
# USER LOGIN ROUTE
# =======================================================
@auth_bp.route("/login", methods=["POST"])
def login():
    """
    Log in an existing user.
    - Verifies email and password
    - Returns JWT token (with only user_id + role inside)
    - Returns basic user info (id, name, email, role) for frontend state
    """
    data = request.json
    email = data.get("email")
    password = data.get("password")

    if not (email and password):
        return jsonify({"msg": "Email and password are required"}), 400

    cursor = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
    cursor.execute(
        "SELECT id, name, email, password, role FROM users WHERE email = %s",
        (email,)
    )
    user = cursor.fetchone()
    cursor.close()

    if not user:
        return jsonify({"msg": "Invalid email or password"}), 401

    # Check password against stored hash
    if not check_password_hash(user["password"], password):
        return jsonify({"msg": "Invalid email or password"}), 401

    # ✅ Only store user_id + role inside JWT (not name/email)
    access_token = create_access_token(
        identity=str(user["id"]),
        additional_claims={"role": user["role"]}
    )

    # Return both token and basic info (frontend can store locally)
    return jsonify(
        access_token=access_token,
        user={
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"]
        }
    ), 200


# =======================================================
# USER PROFILE ROUTE
# =======================================================
@auth_bp.route("/profile", methods=["GET"])
@jwt_required()
def profile():
    """
    Get user profile details.
    - Extracts user_id from JWT
    - Fetches user info from DB
    - Returns: id, name, email, role
    """
    # Extract user_id from JWT claims
    identity = get_jwt()
    user_id = identity["sub"]  # "sub" holds the identity we set (user_id)

    cursor = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
    cursor.execute(
        "SELECT id, name, email, role FROM users WHERE id = %s", (user_id,)
    )
    user = cursor.fetchone()
    cursor.close()

    if not user:
        return jsonify({"msg": "User not found"}), 404

    return jsonify(user), 200
