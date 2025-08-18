
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import mysql

comment_bp = Blueprint("comments", __name__)

# ✅ Add comment to a location
@comment_bp.route("/locations/<int:location_id>/comments", methods=["POST"])
@jwt_required()
def add_comment(location_id):
    user = get_jwt_identity()
    user_id = user["id"]

    data = request.get_json()
    comment_text = data.get("comment_text")
    anonymous = data.get("anonymous", False)

    if not comment_text or len(comment_text.strip()) == 0:
        return jsonify({"msg": "Comment cannot be empty"}), 400

    try:
        cur = mysql.connection.cursor()
        cur.execute("""
            INSERT INTO comments (user_id, location_id, comment_text, anonymous)
            VALUES (%s, %s, %s, %s)
        """, (user_id, location_id, comment_text, anonymous))
        mysql.connection.commit()
        cur.close()
        return jsonify({"msg": "Comment added ✅"}), 201
    except Exception as e:
        return jsonify({"msg": "Error adding comment", "error": str(e)}), 500


# ✅ Get all comments for a location (public)
@comment_bp.route("/locations/<int:location_id>/comments", methods=["GET"])
def get_comments(location_id):
    try:
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT comments.id, users.name, comment_text, anonymous, comments.created_at
            FROM comments
            LEFT JOIN users ON comments.user_id = users.id
            WHERE location_id = %s
            ORDER BY comments.created_at DESC
        """, (location_id,))
        rows = cur.fetchall()
        cur.close()

        comments = []
        for row in rows:
            user_display = "Anonymous" if row[3] else row[1]
            comments.append({
                "id": row[0],
                "user": user_display,
                "comment_text": row[2],
                "created_at": str(row[4])
            })

        return jsonify(comments), 200
    except Exception as e:
        return jsonify({"msg": "Error fetching comments", "error": str(e)}), 500
    