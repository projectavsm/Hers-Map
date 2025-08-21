# auth_routes.py
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt
from flask_cors import cross_origin
from werkzeug.security import generate_password_hash, check_password_hash
from extensions import mysql
import MySQLdb.cursors
import datetime

# ------------------------
# Blueprint for authentication
# ------------------------
auth_bp = Blueprint("auth_bp", __name__)

# =======================================================
# USER SIGNUP
# =======================================================
@auth_bp.route("/signup", methods=["POST", "OPTIONS"])
@cross_origin(
    origins="http://localhost:5173",
    supports_credentials=True,
    allow_headers=["Content-Type", "Authorization"]
)
def signup():
    """
    Registers a new user.
    Handles preflight OPTIONS request.
    """
    # Handle preflight
    if request.method == "OPTIONS":
        return jsonify({}), 200

    data = request.get_json()
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    consent = data.get("consent")

    # Validation
    if not (name and email and password):
        return jsonify({"msg": "Name, email, and password are required"}), 400
    if consent is not True:
        return jsonify({"msg": "Consent is required"}), 400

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
        return jsonify({"msg": "Email already registered or DB error", "error": str(e)}), 409
    finally:
        cursor.close()

    return jsonify({"msg": "User registered successfully"}), 201

# =======================================================
# USER LOGIN
# =======================================================
@auth_bp.route("/login", methods=["POST", "OPTIONS"])
@cross_origin(
    origins="http://localhost:5173",
    supports_credentials=True,
    allow_headers=["Content-Type", "Authorization"]
)
def login():
    """
    Logs in a user and returns JWT access token.
    Handles preflight OPTIONS request.
    """
    # Handle preflight
    if request.method == "OPTIONS":
        return jsonify({}), 200

    data = request.get_json()
    email = data.get("email")
    password = data.get("password")

    if not (email and password):
        return jsonify({"msg": "Email and password required"}), 400

    cursor = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
    cursor.execute(
        "SELECT id, name, email, password, role FROM users WHERE email = %s",
        (email,)
    )
    user = cursor.fetchone()
    cursor.close()

    if not user:
        return jsonify({"msg": "Invalid email or password"}), 401

    if not check_password_hash(user["password"], password):
        return jsonify({"msg": "Invalid email or password"}), 401

    # Create JWT token (store only user_id + role inside)
    access_token = create_access_token(
        identity=str(user["id"]),
        additional_claims={"role": user["role"]},
        expires_delta=datetime.timedelta(hours=24)
    )

    # Return token + basic user info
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
# USER PROFILE
# =======================================================
@auth_bp.route("/profile", methods=["GET", "OPTIONS"])
@jwt_required()
@cross_origin(
    origins="http://localhost:5173",
    supports_credentials=True,
    allow_headers=["Content-Type", "Authorization"]
)
def profile():
    """
    Returns user profile info based on JWT identity.
    Handles preflight OPTIONS request.
    """
    # Handle preflight
    if request.method == "OPTIONS":
        return jsonify({}), 200

    identity = get_jwt()
    user_id = identity["sub"]  # "sub" holds user_id

    cursor = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
    cursor.execute("SELECT id, name, email, role FROM users WHERE id = %s", (user_id,))
    user = cursor.fetchone()
    cursor.close()

    if not user:
        return jsonify({"msg": "User not found"}), 404

    return jsonify(user), 200
