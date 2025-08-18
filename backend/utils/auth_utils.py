# utils/auth_utils.py

from werkzeug.security import generate_password_hash, check_password_hash

def hash_password(password: str) -> str:
    """
    Generate a hashed password from a plain text password.
    Uses Werkzeug's secure hashing function.
    """
    return generate_password_hash(password)

def verify_password(hashed_password: str, password: str) -> bool:
    """
    Verify if the provided plain text password matches the hashed password.
    Returns True if match, False otherwise.
    """
    return check_password_hash(hashed_password, password)
