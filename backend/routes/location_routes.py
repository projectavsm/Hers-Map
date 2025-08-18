
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import mysql

location_bp = Blueprint("locations", __name__)

@location_bp.route("/locations", methods=["POST"])
@jwt_required()
def add_location():
    user = get_jwt_identity()
    user_id = user["id"]

    data = request.get_json()
    name = data.get("name")
    address = data.get("address")
    latitude = data.get("latitude")
    longitude = data.get("longitude")
    description = data.get("description")

    if not all([name, latitude, longitude]):
        return jsonify({"msg": "Name, latitude, and longitude are required"}), 400

    cur = mysql.connection.cursor()
    cur.execute("""
        INSERT INTO locations (user_id, name, address, latitude, longitude, description)
        VALUES (%s, %s, %s, %s, %s, %s)
    """, (user_id, name, address, latitude, longitude, description))
    mysql.connection.commit()
    cur.close()

    return jsonify({"msg": "Location added, pending approval ✅"}), 201
