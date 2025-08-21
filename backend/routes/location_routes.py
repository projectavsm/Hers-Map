# ===============================================
# location_routes.py – Location Management Routes
# ===============================================

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from flask_cors import cross_origin
from extensions import mysql
import datetime

# ------------------------
# Blueprint
# ------------------------
location_bp = Blueprint("locations", __name__)

# ------------------------
# Add Location Route
# Handles POST /locations and OPTIONS preflight
# ------------------------
@location_bp.route("", methods=["POST", "OPTIONS"])
@cross_origin(
    origins="http://localhost:5173",
    supports_credentials=True,
    methods=["POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"]
)
@jwt_required()  # ensures JWT is valid
def add_location():
    # ------------------------
    # Handle preflight request
    # ------------------------
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200

    # ------------------------
    # Get JWT identity
    # ------------------------
    user_identity = get_jwt_identity()
    if not user_identity:
        return jsonify({"msg": "Invalid or missing token"}), 401

    print(f"📍 User submitting location: {user_identity} (type: {type(user_identity)})")

    # Extract user_id from JWT (handle both number and dict formats)
    if isinstance(user_identity, (int, str)):
        user_id = int(user_identity)
    elif isinstance(user_identity, dict) and 'id' in user_identity:
        user_id = user_identity['id']
    else:
        print(f"❌ Cannot extract user ID from JWT: {user_identity}")
        return jsonify({"msg": "Invalid token format"}), 401

    # ------------------------
    # Parse JSON payload
    # ------------------------
    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON payload"}), 400

    print(f"📋 Location data received: {data}")

    # ------------------------
    # Validate required fields
    # ------------------------
    required_fields = ["name", "resource_type", "latitude", "longitude"]
    missing_fields = [f for f in required_fields if f not in data or data[f] in [None, ""]]
    if missing_fields:
        return jsonify({"msg": f"Missing required fields: {', '.join(missing_fields)}"}), 422

    # ------------------------
    # Validate latitude and longitude
    # ------------------------
    try:
        latitude = float(data["latitude"])
        longitude = float(data["longitude"])
    except ValueError:
        return jsonify({"msg": "Latitude and longitude must be numbers"}), 422

    # ------------------------
    # Save location to MySQL database
    # ------------------------
    try:
        cur = mysql.connection.cursor()
        
        # First, insert the location
        cur.execute("""
            INSERT INTO locations (user_id, name, address, description, 
                                 latitude, longitude, is_approved, created_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, NOW())
        """, (
            user_id,  # Use the extracted user_id
            data["name"],
            data.get("address", ""),
            data.get("description", ""),
            latitude,
            longitude,
            False  # Set as not approved (pending) for admin approval
        ))
        
        location_id = cur.lastrowid
        
        # Then insert the product/resource type
        cur.execute("""
            INSERT INTO products (location_id, product_name, is_free, created_at)
            VALUES (%s, %s, %s, NOW())
        """, (
            location_id,
            data["resource_type"],
            True  # Assume free resources for now
        ))
        
        mysql.connection.commit()
        cur.close()
        
        print(f"✅ Location saved with ID: {location_id}")
        
        return jsonify({
            "msg": "Location submitted successfully and is pending approval",
            "location_id": location_id,
            "status": "pending"
        }), 201
        
    except Exception as e:
        print(f"❌ Database error: {e}")
        return jsonify({"msg": "Failed to save location", "error": str(e)}), 500

# ------------------------
# Get All Approved Locations (Public route)
# ------------------------
@location_bp.route("/approved", methods=["GET", "OPTIONS"])
@cross_origin(
    origins="http://localhost:5173",
    supports_credentials=True,
    methods=["GET", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"]
)
def get_approved_locations():
    """
    Public route to fetch all approved locations for the map.
    """
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200
    
    try:
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT l.id, l.name, p.product_name as resource_type, l.address, l.description, 
                   l.latitude, l.longitude, u.name as submitted_by, l.created_at
            FROM locations l
            LEFT JOIN users u ON l.user_id = u.id
            LEFT JOIN products p ON l.id = p.location_id
            WHERE l.is_approved = TRUE
            ORDER BY l.created_at DESC
        """)
        locations = cur.fetchall()
        cur.close()
        
        # Format result as list of dicts
        locations_list = [
            {
                "id": loc[0],
                "name": loc[1],
                "resource_type": loc[2] or "Unknown",
                "address": loc[3] or "",
                "description": loc[4] or "",
                "latitude": float(loc[5]),
                "longitude": float(loc[6]),
                "submitted_by": loc[7] or "Anonymous",
                "created_at": str(loc[8])
            }
            for loc in locations
        ]
        
        return jsonify(locations_list)
        
    except Exception as e:
        print(f"❌ Error fetching approved locations: {e}")
        return jsonify({"msg": "Failed to fetch locations"}), 500

# ------------------------
# Get User's Submitted Locations (Protected route)
# ------------------------
@location_bp.route("/my-submissions", methods=["GET", "OPTIONS"])
@cross_origin(
    origins="http://localhost:5173",
    supports_credentials=True,
    methods=["GET", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"]
)
@jwt_required()
def get_user_locations():
    """
    Protected route to fetch locations submitted by the current user.
    """
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200
    
    user_identity = get_jwt_identity()
    
    # Extract user_id from JWT
    if isinstance(user_identity, (int, str)):
        user_id = int(user_identity)
    elif isinstance(user_identity, dict) and 'id' in user_identity:
        user_id = user_identity['id']
    else:
        return jsonify({"msg": "Invalid token format"}), 401
    
    try:
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT l.id, l.name, p.product_name as resource_type, l.address, l.description, 
                   l.latitude, l.longitude, l.is_approved, l.created_at
            FROM locations l
            LEFT JOIN products p ON l.id = p.location_id
            WHERE l.user_id = %s
            ORDER BY l.created_at DESC
        """, (user_id,))
        locations = cur.fetchall()
        cur.close()
        
        # Format result as list of dicts
        locations_list = [
            {
                "id": loc[0],
                "name": loc[1],
                "resource_type": loc[2] or "Unknown",
                "address": loc[3] or "",
                "description": loc[4] or "",
                "latitude": float(loc[5]),
                "longitude": float(loc[6]),
                "status": "approved" if loc[7] else "pending",
                "created_at": str(loc[8])
            }
            for loc in locations
        ]
        
        return jsonify(locations_list)
        
    except Exception as e:
        print(f"❌ Error fetching user locations: {e}")
        return jsonify({"msg": "Failed to fetch your locations"}), 500