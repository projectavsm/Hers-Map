# ==========================================================
# review_routes.py
# ----------------------------------------------------------
# Handles:
# - Fetching reviews (comments) for a specific location (Public)
# - Adding a review (comment) to a location (Authenticated)
#
# IMPORTANT:
# Database table name is `comments`
# API naming remains `reviews` for frontend clarity
#
# Architecture Principles:
# - Read routes are public
# - Write routes require JWT
# - Clean JSON responses
# - Proper error handling
# - No business logic leakage
# ==========================================================

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import mysql

# ----------------------------------------------------------
# Blueprint Initialization
# ----------------------------------------------------------
review_bp = Blueprint("review_bp", __name__)


# ==========================================================
# GET REVIEWS FOR A LOCATION (Public Route)
# ==========================================================
@review_bp.route("/locations/<int:location_id>/reviews", methods=["GET"])
def get_reviews(location_id):
    """
    Fetch all comments (reviews) for a specific location.

    Public endpoint.
    No authentication required.
    """

    try:
        cursor = mysql.connection.cursor()

        # --------------------------------------------------
        # IMPORTANT:
        # We query `comments` table (NOT reviews)
        # We join users to show display name
        # We respect anonymous flag
        # --------------------------------------------------
        query = """
            SELECT 
                c.id,
                c.comment_text,
                c.is_anonymous,
                c.created_at,
                CASE 
                    WHEN c.is_anonymous = TRUE THEN 'Anonymous User'
                    ELSE u.name
                END AS display_name
            FROM comments c
            LEFT JOIN users u ON c.user_id = u.id
            WHERE c.location_id = %s
            ORDER BY c.created_at DESC
        """

        cursor.execute(query, (location_id,))
        results = cursor.fetchall()
        cursor.close()

        # Format results into clean JSON structure
        reviews = []
        for row in results:
            reviews.append({
                "id": row[0],
                "comment": row[1],
                "is_anonymous": bool(row[2]),
                "created_at": row[3].isoformat() if row[3] else None,
                "username": row[4]
            })

        return jsonify({
            "success": True,
            "location_id": location_id,
            "count": len(reviews),
            "reviews": reviews
        }), 200

    except Exception as e:
        print(f"❌ Error fetching reviews: {str(e)}")

        return jsonify({
            "success": False,
            "message": "Failed to fetch reviews"
        }), 500


# ==========================================================
# ADD REVIEW TO A LOCATION (Protected Route)
# ==========================================================
@review_bp.route("/locations/<int:location_id>/reviews", methods=["POST"])
@jwt_required()
def add_review(location_id):
    """
    Add a new comment (review) to a location.

    Protected endpoint.
    Requires valid JWT.
    """

    try:
        # --------------------------------------------------
        # Get logged-in user from JWT
        # --------------------------------------------------
        current_user = get_jwt_identity()

        # If you stored just user ID in token:
        # user_id = current_user
        # If you stored object like {"id": 1}
        user_id = current_user.get("id") if isinstance(current_user, dict) else current_user

        if not user_id:
            return jsonify({
                "success": False,
                "message": "Invalid user identity"
            }), 401

        # --------------------------------------------------
        # Validate JSON request
        # --------------------------------------------------
        if not request.is_json:
            return jsonify({
                "success": False,
                "message": "Request must be JSON"
            }), 400

        data = request.get_json()

        comment = data.get("comment")
        is_anonymous = data.get("is_anonymous", False)

        # ------------------------------
        # Basic Validation
        # ------------------------------
        if not comment:
            return jsonify({
                "success": False,
                "message": "Comment is required"
            }), 400

        comment = comment.strip()

        if len(comment) == 0:
            return jsonify({
                "success": False,
                "message": "Comment cannot be empty"
            }), 400

        # ------------------------------
        # Insert into `comments` table
        # ------------------------------
        cursor = mysql.connection.cursor()

        insert_query = """
            INSERT INTO comments (location_id, user_id, comment_text, is_anonymous)
            VALUES (%s, %s, %s, %s)
        """

        cursor.execute(insert_query, (
            location_id,
            user_id,
            comment,
            bool(is_anonymous)
        ))

        mysql.connection.commit()
        cursor.close()

        return jsonify({
            "success": True,
            "message": "Review added successfully"
        }), 201

    except Exception as e:
        print(f"❌ Error adding review: {str(e)}")

        return jsonify({
            "success": False,
            "message": "Failed to add review"
        }), 500