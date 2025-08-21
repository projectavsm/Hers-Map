# ===============================================
# admin_routes.py – Routes for Admin Management
# ===============================================

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import mysql
import MySQLdb.cursors

# Create Blueprint - SINGLE BLUEPRINT ONLY
admin_bp = Blueprint("admin_bp", __name__)

# ===============================================
# Utility: Check if user is an admin
# ===============================================
def is_admin(user_id):
    """Check if user has admin role"""
    try:
        cur = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
        cur.execute("SELECT role FROM users WHERE id = %s", (user_id,))
        user = cur.fetchone()
        cur.close()
        
        if user and user["role"] == "admin":
            return True
        return False
    except Exception as e:
        print(f"❌ Error checking admin status: {e}")
        return False

# ===============================================
# Admin Dashboard Route
# ===============================================
@admin_bp.route("/dashboard", methods=["GET", "OPTIONS"])
@jwt_required()
def admin_dashboard():
    """Protected route for admin dashboard."""
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200
        
    # Get current logged-in user (from JWT token)
    current_user_identity = get_jwt_identity()
    print(f"🔐 JWT Identity: {current_user_identity}")

    # Check if the user is an admin
    if not is_admin(current_user_identity):
        return jsonify({"msg": "Admins only"}), 403

    return jsonify({"msg": "Welcome to the Admin Dashboard!"})

# ===============================================
# Get Pending Locations (Admin only) - FIXED VERSION
# ===============================================
@admin_bp.route("/locations/pending", methods=["GET", "OPTIONS"])
@jwt_required()
def get_pending_locations():
    """Admin-only route to fetch all pending locations."""
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200

    current_user_identity = get_jwt_identity()
    print(f"🔐 JWT Identity: {current_user_identity}")

    # Check admin permission
    if not is_admin(current_user_identity):
        return jsonify({"msg": "Admins only"}), 403

    try:
        cur = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
        
        # FIXED: Query using is_approved = 0 instead of status = 'pending'
        query = """
            SELECT 
                l.id, 
                l.name, 
                l.address, 
                l.description, 
                l.latitude, 
                l.longitude, 
                l.is_approved,
                l.created_at,
                l.user_id,
                u.name AS submitted_by,
                GROUP_CONCAT(p.product_name) AS products
            FROM locations l
            LEFT JOIN users u ON l.user_id = u.id
            LEFT JOIN products p ON l.id = p.location_id
            WHERE l.is_approved = 0
            GROUP BY l.id
            ORDER BY l.created_at DESC
        """
        
        cur.execute(query)
        locations = cur.fetchall()
        cur.close()

        # Convert to list format for JSON response
        locations_list = []
        for loc in locations:
            location_data = {
                "id": loc["id"],
                "name": loc["name"],
                "address": loc["address"] or "",
                "description": loc["description"] or "",
                "latitude": float(loc["latitude"]) if loc["latitude"] else 0,
                "longitude": float(loc["longitude"]) if loc["longitude"] else 0,
                "submitted_by": loc["submitted_by"] or "Unknown",
                "created_at": str(loc["created_at"]),
                "status": "pending",
                "user_id": loc["user_id"],
                "products": loc["products"].split(',') if loc["products"] else []
            }
            locations_list.append(location_data)

        print(f"📍 Found {len(locations_list)} pending locations")
        return jsonify(locations_list), 200

    except Exception as e:
        print(f"❌ Error fetching pending locations: {e}")
        import traceback
        traceback.print_exc()  # Print full error traceback
        return jsonify({
            "msg": "Failed to fetch locations", 
            "error": str(e)
        }), 500

# ===============================================
# Approve Location (Admin only)
# ===============================================
@admin_bp.route("/locations/<int:location_id>/approve", methods=["PUT", "OPTIONS"])
@jwt_required()
def approve_location(location_id):
    """Admin-only route to approve a pending location."""
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200
        
    current_user_identity = get_jwt_identity()
    print(f"🟢 Admin {current_user_identity} approving location {location_id}")
    
    if not is_admin(current_user_identity):
        return jsonify({"msg": "Admins only"}), 403
    
    try:
        cur = mysql.connection.cursor()
        # Update is_approved to 1 (TRUE)
        cur.execute("UPDATE locations SET is_approved = 1 WHERE id = %s", (location_id,))
        mysql.connection.commit()
        
        if cur.rowcount > 0:
            cur.close()
            print(f"✅ Location {location_id} approved by admin {current_user_identity}")
            return jsonify({"msg": f"Location {location_id} approved ✅", "success": True}), 200
        else:
            cur.close()
            print(f"❌ Location {location_id} not found for approval")
            return jsonify({"msg": "Location not found"}), 404
            
    except Exception as e:
        print(f"❌ Error approving location: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"msg": "Failed to approve location", "error": str(e)}), 500

# ===============================================
# Reject Location (Admin only)
# ===============================================
@admin_bp.route("/locations/<int:location_id>/reject", methods=["DELETE", "OPTIONS"])
@jwt_required()
def reject_location(location_id):
    """Admin-only route to reject/delete a pending location."""
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200
        
    current_user_id = get_jwt_identity()
    print(f"🔴 Admin {current_user_id} rejecting location {location_id}")
    
    if not is_admin(current_user_id):
        return jsonify({"msg": "Admins only"}), 403
    
    try:
        cur = mysql.connection.cursor()
        
        # First check if location exists
        cur.execute("SELECT name FROM locations WHERE id = %s", (location_id,))
        location = cur.fetchone()
        
        if not location:
            cur.close()
            print(f"❌ Location {location_id} not found for rejection")
            return jsonify({"msg": "Location not found"}), 404
        
        # Delete the location (cascade will handle products/comments)
        cur.execute("DELETE FROM locations WHERE id = %s", (location_id,))
        mysql.connection.commit()
        
        cur.close()
        print(f"🗑️ Location {location_id} rejected and deleted by admin {current_user_id}")
        return jsonify({"msg": f"Location {location_id} rejected and removed ❌", "success": True}), 200
            
    except Exception as e:
        print(f"❌ Error rejecting location: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"msg": "Failed to reject location", "error": str(e)}), 500

# ===============================================
# Get All Users (Admin only)
# ===============================================
@admin_bp.route("/users", methods=["GET", "OPTIONS"])
@jwt_required()
def get_users():
    """Admin-only route to fetch all users."""
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200
        
    current_user_identity = get_jwt_identity()
    
    if not is_admin(current_user_identity):
        return jsonify({"msg": "Admins only"}), 403

    try:
        cur = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
        cur.execute("SELECT id, name, email, role, created_at, banned FROM users ORDER BY created_at DESC")
        users = cur.fetchall()
        cur.close()

        return jsonify(list(users)), 200
        
    except Exception as e:
        print(f"❌ Error fetching users: {e}")
        return jsonify({"msg": "Failed to fetch users", "error": str(e)}), 500

# ===============================================
# Promote User to Admin
# ===============================================
@admin_bp.route("/promote/<int:user_id>", methods=["PUT", "OPTIONS"])
@jwt_required()
def promote_user(user_id):
    """Admin-only route to promote a user to admin."""
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200
        
    current_user_identity = get_jwt_identity()
    
    if not is_admin(current_user_identity):
        return jsonify({"msg": "Admins only"}), 403

    try:
        cur = mysql.connection.cursor()
        cur.execute("UPDATE users SET role='admin' WHERE id=%s", (user_id,))
        mysql.connection.commit()
        
        if cur.rowcount > 0:
            cur.close()
            return jsonify({"msg": f"User {user_id} promoted to admin ✅"}), 200
        else:
            cur.close()
            return jsonify({"msg": "User not found"}), 404
            
    except Exception as e:
        print(f"❌ Error promoting user: {e}")
        return jsonify({"msg": "Failed to promote user", "error": str(e)}), 500


# ===============================================
# Get Approved Locations (Public route for map)
# ===============================================
@admin_bp.route("/locations/approved", methods=["GET", "OPTIONS"])
def get_approved_locations():
    """Public route to fetch all approved locations for the map display."""
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200

    try:
        cur = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
        
        # Query for approved locations with products
        query = """
            SELECT 
                l.id, 
                l.name, 
                l.address, 
                l.description, 
                l.latitude, 
                l.longitude, 
                l.created_at,
                l.user_id,
                u.name AS submitted_by,
                GROUP_CONCAT(p.product_name) AS resource_types
            FROM locations l
            LEFT JOIN users u ON l.user_id = u.id
            LEFT JOIN products p ON l.id = p.location_id
            WHERE l.is_approved = 1
            GROUP BY l.id
            ORDER BY l.created_at DESC
        """
        
        cur.execute(query)
        locations = cur.fetchall()
        cur.close()

        # Format for frontend consumption
        result = []
        for loc in locations:
            # Get the primary resource type (first product if multiple)
            resource_types = loc["resource_types"].split(',') if loc["resource_types"] else []
            primary_resource_type = resource_types[0] if resource_types else "General"
            
            location_data = {
                'id': loc["id"],
                'name': loc["name"],
                'name_ne': None,  # Add this field if you have Nepali names in your DB
                'resource_type': primary_resource_type,
                'description': loc["description"] or "",
                'address': loc["address"] or "",
                'latitude': float(loc["latitude"]) if loc["latitude"] else 0,
                'longitude': float(loc["longitude"]) if loc["longitude"] else 0,
                'created_at': loc["created_at"].isoformat() if loc["created_at"] else None,
                'submitted_by': loc["submitted_by"] or "Anonymous",
                'all_resource_types': resource_types
            }
            result.append(location_data)

        print(f"📍 Found {len(result)} approved locations for map")
        return jsonify(result), 200

    except Exception as e:
        print(f"❌ Error fetching approved locations: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "error": "Failed to fetch approved locations", 
            "details": str(e)
        }), 500
    
    
# ===============================================
# Delete User (Admin only)
# ===============================================
@admin_bp.route("/delete/<int:user_id>", methods=["DELETE", "OPTIONS"])
@jwt_required()
def delete_user(user_id):
    """Admin-only route to delete a user by ID."""
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200
        
    current_user_identity = get_jwt_identity()

    if not is_admin(current_user_identity):
        return jsonify({"msg": "Admins only"}), 403

    # Prevent self-deletion
    if int(current_user_identity) == int(user_id):
        return jsonify({"msg": "Cannot delete your own account"}), 400

    try:
        cur = mysql.connection.cursor()
        cur.execute("DELETE FROM users WHERE id=%s", (user_id,))
        mysql.connection.commit()
        
        if cur.rowcount > 0:
            cur.close()
            return jsonify({"msg": f"User {user_id} deleted ❌"}), 200
        else:
            cur.close()
            return jsonify({"msg": "User not found"}), 404
            
    except Exception as e:
        print(f"❌ Error deleting user: {e}")
        return jsonify({"msg": "Failed to delete user", "error": str(e)}), 500

# ===============================================
# USER ROUTES (Non-admin routes) - Added to existing admin_routes.py
# ===============================================

@admin_bp.route("/locations", methods=["POST", "OPTIONS"])
@jwt_required()
def add_location():
    """User route to submit a new location for admin approval"""
    
    # Handle preflight request
    if request.method == "OPTIONS":
        return jsonify({"msg": "Preflight OK"}), 200
    
    try:
        user_id = get_jwt_identity()
        print(f"🔐 User {user_id} submitting location")
        
        # Get JSON data
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data provided"}), 400
            
        print(f"📍 Received location data: {data}")
        
        # Validate required fields
        required_fields = ['name', 'latitude', 'longitude']
        for field in required_fields:
            if field not in data or data[field] is None:
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        # Validate coordinates
        try:
            latitude = float(data['latitude'])
            longitude = float(data['longitude'])
            
            # Basic coordinate validation for Nepal region
            if not (26.0 <= latitude <= 31.0 and 80.0 <= longitude <= 89.0):
                return jsonify({"error": "Coordinates must be within Nepal"}), 400
                
        except (ValueError, TypeError):
            return jsonify({"error": "Invalid coordinates"}), 400
        
        # Insert location into database
        cur = mysql.connection.cursor()
        
        insert_location_query = """
            INSERT INTO locations (user_id, name, address, latitude, longitude, description, is_approved)
            VALUES (%s, %s, %s, %s, %s, %s, 0)
        """
        
        cur.execute(insert_location_query, (
            user_id,
            data.get('name', '').strip(),
            data.get('address', '').strip() if data.get('address') else None,
            latitude,
            longitude,
            data.get('description', '').strip() if data.get('description') else None
        ))
        
        location_id = cur.lastrowid
        
        # Insert product/resource if provided
        if 'product_name' in data and data['product_name']:
            insert_product_query = """
                INSERT INTO products (location_id, product_name, is_free)
                VALUES (%s, %s, 1)
            """
            cur.execute(insert_product_query, (location_id, data['product_name']))
        
        mysql.connection.commit()
        cur.close()
        
        print(f"✅ Location {location_id} submitted successfully by user {user_id}")
        
        return jsonify({
            "msg": "Location submitted for approval",
            "location_id": location_id,
            "status": "pending"
        }), 201
        
    except Exception as e:
        print(f"❌ Error adding location: {e}")
        import traceback
        traceback.print_exc()
        
        # Rollback in case of error
        try:
            mysql.connection.rollback()
        except:
            pass
            
        return jsonify({
            "error": "Failed to submit location", 
            "details": str(e)
        }), 500

@admin_bp.route("/locations/my-submissions", methods=["GET"])
@jwt_required()
def get_my_submissions():
    """Get current user's submitted locations"""
    try:
        user_id = get_jwt_identity()
        
        cur = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
        cur.execute("""
            SELECT l.id, l.name, l.address, l.description, l.latitude, l.longitude, 
                   l.is_approved, l.created_at,
                   GROUP_CONCAT(p.product_name) as products
            FROM locations l
            LEFT JOIN products p ON l.id = p.location_id
            WHERE l.user_id = %s
            GROUP BY l.id
            ORDER BY l.created_at DESC
        """, (user_id,))
        
        locations = cur.fetchall()
        cur.close()
        
        # Format the response
        formatted_locations = []
        for loc in locations:
            formatted_loc = dict(loc)
            formatted_loc['status'] = 'approved' if loc['is_approved'] else 'pending'
            formatted_loc['products'] = loc['products'].split(',') if loc['products'] else []
            formatted_locations.append(formatted_loc)
        
        return jsonify(formatted_locations), 200
        
    except Exception as e:
        print(f"❌ Error fetching user submissions: {e}")
        return jsonify({"error": str(e)}), 500

# ===============================================
# Debug Route - TEMPORARY (Remove in production)
# ===============================================
@admin_bp.route("/debug", methods=["GET"])
@jwt_required()
def debug_admin():
    """Temporary debug route"""
    current_user = get_jwt_identity()
    print(f"🐛 JWT Debug: {current_user} (type: {type(current_user)})")
    
    try:
        cur = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
        cur.execute("SELECT id, name, email, role FROM users WHERE id = %s", (int(current_user),))
        user_data = cur.fetchone()
        
        # Check database stats
        cur.execute("SELECT COUNT(*) as total FROM locations")
        total_locations = cur.fetchone()["total"]
        
        cur.execute("SELECT COUNT(*) as pending FROM locations WHERE is_approved = 0")
        pending_locations = cur.fetchone()["pending"]
        
        cur.close()
        
        return jsonify({
            "jwt_identity": current_user,
            "jwt_type": str(type(current_user)),
            "user_data": user_data,
            "is_admin_result": is_admin(current_user),
            "database_stats": {
                "total_locations": total_locations,
                "pending_locations": pending_locations
            }
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500