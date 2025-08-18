from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import mysql

product_bp = Blueprint("products", __name__)

# ✅ Add a product to a location (auth required)
@product_bp.route("/locations/<int:location_id>/products", methods=["POST"])
@jwt_required()
def add_product(location_id):
    user = get_jwt_identity()
    data = request.get_json()

    product_name = data.get("product_name")
    is_free = data.get("is_free", False)
    quantity = data.get("quantity")

    if not product_name:
        return jsonify({"msg": "Product name is required"}), 400

    try:
        cursor = mysql.connection.cursor()
        cursor.execute("""
            INSERT INTO products (location_id, product_name, is_free, quantity)
            VALUES (%s, %s, %s, %s)
        """, (location_id, product_name, is_free, quantity))
        mysql.connection.commit()
        cursor.close()
        return jsonify({"msg": "Product added ✅"}), 201
    except Exception as e:
        return jsonify({"msg": "Failed to add product", "error": str(e)}), 500


# ✅ Get all products for a location (public)
@product_bp.route("/locations/<int:location_id>/products", methods=["GET"])
def get_products(location_id):
    cursor = mysql.connection.cursor()
    cursor.execute("""
        SELECT id, product_name, is_free, quantity, created_at
        FROM products
        WHERE location_id = %s
    """, (location_id,))
    rows = cursor.fetchall()
    cursor.close()

    products = []
    for row in rows:
        products.append({
            "id": row[0],
            "product_name": row[1],
            "is_free": bool(row[2]),
            "quantity": row[3],
            "created_at": str(row[4])
        })

    return jsonify(products), 200
