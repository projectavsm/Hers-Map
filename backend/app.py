from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_jwt_extended.exceptions import JWTExtendedException
from config import Config
from extensions import mysql  
from routes import all_blueprints  # Each route file registered centrally

def create_app():
    """
    Application factory function: initializes app with config, extensions, and routes.
    """
    app = Flask(__name__)
    
    # Load configuration from config.py (includes DB + JWT settings)
    app.config.from_object(Config)

    # JWT identity key configured as "sub" (matches your token payload)
    app.config["JWT_IDENTITY_CLAIM"] = "sub"

    # Log secret keys in debug mode (be careful in production)
    if app.debug:
        print("✅ SECRET_KEY:", app.config.get("SECRET_KEY"))
        print("🔐 JWT_SECRET_KEY:", app.config.get("JWT_SECRET_KEY"))

    # Enable CORS
    CORS(app)

    # Initialize extensions
    JWTManager(app)
    mysql.init_app(app)

    # Register blueprints with URL prefixes
    for blueprint, prefix in all_blueprints:
        app.register_blueprint(blueprint, url_prefix=prefix)

    # Basic health check route
    @app.route("/")
    def home():
        return jsonify(message="Hers Map Backend is running ✅")

    # DB connection test
    @app.route("/dbtest")
    def db_test():
        try:
            cur = mysql.connection.cursor()
            cur.execute("SELECT NOW()")
            server_time = cur.fetchone()
            return jsonify(message="MySQL connected ✅", server_time=str(server_time[0]))
        except Exception as e:
            return jsonify(error=str(e)), 500

    # Your new mysql-test route
    @app.route("/mysql-test")
    def mysql_test():
        try:
            cur = mysql.connection.cursor()
            cur.execute("SELECT id, name FROM locations LIMIT 1")
            row = cur.fetchone()
            print("✅ Row fetched:", row, " Type:", type(row))
            return jsonify({"row": row}), 200
        except Exception as e:
            import traceback
            traceback.print_exc()
            return jsonify({"error": str(e)}), 500

    # JWT error handler - catch all JWT related exceptions and log them
    @app.errorhandler(JWTExtendedException)
    def handle_jwt_errors(e):
        print(f"JWT Error: {str(e)}")  # Log to console
        return jsonify({"msg": "JWT error: " + str(e)}), 422

    

    return app


# Create app instance
app = create_app()

if __name__ == "__main__":
    app.run(debug=True)
