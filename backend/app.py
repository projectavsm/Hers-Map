# ===============================================
# app.py – Main Application Entry Point
# ===============================================

from flask import Flask, jsonify
from flask_cors import CORS
from flask import request
from flask_jwt_extended import JWTManager, jwt_required, get_jwt_identity
from flask_jwt_extended.exceptions import JWTExtendedException
from extensions import mysql

from config import Config
from extensions import mysql  # your MySQL wrapper/init

# Import Blueprints
from routes.location_routes import location_bp  # Location routes
from routes.auth_routes import auth_bp          # Authentication routes
from routes.admin_routes import admin_bp        # Admin routes
from routes.product_routes import product_bp    # Product routes
from routes.review_routes import review_bp      # ✅ NEW: Review routes

# ===============================================
# Application Factory
# ===============================================
def create_app():
    """
    Initialize and configure the Flask app, extensions, CORS, JWT, and blueprints.
    """
    app = Flask(__name__)

    # ------------------------
    # Load Config
    # ------------------------
    app.config.from_object(Config)

    # Explicitly set JWT identity claim
    app.config["JWT_IDENTITY_CLAIM"] = "sub"

    # Debug info for development
    if app.debug:
        print("✅ SECRET_KEY:", app.config.get("SECRET_KEY"))
        print("🔐 JWT_SECRET_KEY:", app.config.get("JWT_SECRET_KEY"))
    
    @app.before_request
    def log_request():
        print(f"📨 {request.method} {request.url}")
        if request.method == 'POST':
            print(f"📋 Headers: {dict(request.headers)}")
            if request.is_json:
                print(f"📦 JSON data: {request.get_json()}")

    # ------------------------
    # CORS Setup
    # ------------------------
    CORS(
        app,
        resources={r"/*": {"origins": "http://localhost:5173"}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )

    # ------------------------
    # Initialize Extensions
    # ------------------------
    JWTManager(app)
    mysql.init_app(app)

    # ------------------------
    # Register Blueprints
    # ------------------------
    app.register_blueprint(location_bp, url_prefix="/api/locations")
    app.register_blueprint(auth_bp, url_prefix="/auth")
    app.register_blueprint(admin_bp, url_prefix="/admin")
    app.register_blueprint(product_bp, url_prefix="/products")

    # ✅ NEW: Register Review Blueprint
    # This makes:
    # /locations/<id>/reviews
    # become:
    # /api/locations/<id>/reviews
    app.register_blueprint(review_bp, url_prefix="/api")

    # ------------------------
    # Health Check Route
    # ------------------------
    @app.route("/")
    def home():
        return jsonify(message="Hers Map Backend is running ✅")

    # ------------------------
    # Database Test Route
    # ------------------------
    @app.route("/dbtest")
    def db_test():
        try:
            cur = mysql.connection.cursor()
            cur.execute("SELECT NOW()")
            server_time = cur.fetchone()
            cur.close()
            return jsonify(message="MySQL connected ✅", server_time=str(server_time[0]))
        except Exception as e:
            return jsonify(error=str(e)), 500

    # ------------------------
    # Example protected route using JWT
    # ------------------------
    @app.route("/protected")
    @jwt_required()
    def protected():
        current_user = get_jwt_identity()
        return jsonify(msg=f"Hello {current_user.get('username', 'user')}"), 200
    
    # ------------------------
    # JWT Error Handler
    # ------------------------
    @app.errorhandler(JWTExtendedException)
    def handle_jwt_errors(e):
        print(f"⚠️ JWT Error: {str(e)}")
        return jsonify({"msg": "JWT error: " + str(e)}), 401

    return app


# ===============================================
# Create and Run App
# ===============================================
app = create_app()

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)