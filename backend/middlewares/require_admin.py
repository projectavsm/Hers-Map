
from functools import wraps
from flask_jwt_extended import verify_jwt_in_request, get_jwt
from flask import jsonify

def require_admin(fn):
    """
    Decorator to restrict access to routes only to admin users.

    It verifies the presence of a valid JWT in the request,
    extracts the user's role from the JWT claims, and ensures
    that the role is 'admin'. If the role is not 'admin',
    it returns a 403 Forbidden response.
    """

    @wraps(fn)
    def wrapper(*args, **kwargs):
        # Verify that the request contains a valid JWT token.
        verify_jwt_in_request()

        # Extract the JWT claims (payload) from the token.
        claims = get_jwt()

        # Access the 'role' inside the 'sub' claim (user identity).
        # Your JWT identity is stored in the 'sub' claim as a dict.
        user_role = claims.get("sub", {}).get("role")

        # If the role is not 'admin', deny access.
        if user_role != "admin":
            return jsonify({"msg": "Admin privileges required"}), 403

        # Role is admin, so proceed with the original route function.
        return fn(*args, **kwargs)

    return wrapper

