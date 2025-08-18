# utils/validators.py

import re

def validate_email(email: str) -> bool:
    """
    Validates an email address using a regular expression.
    Returns True if email format is valid, False otherwise.
    """
    email_regex = r"^[\w\.-]+@[\w\.-]+\.\w+$"
    return bool(re.match(email_regex, email))

def validate_password(password: str) -> bool:
    """
    Validates password strength.
    Currently checks minimum length of 8 characters.
    Returns True if valid, False otherwise.
    """
    return len(password) >= 8

def validate_latitude(latitude: float) -> bool:
    """
    Validates latitude value range.
    Must be between -90 and 90 degrees inclusive.
    """
    return -90.0 <= latitude <= 90.0

def validate_longitude(longitude: float) -> bool:
    """
    Validates longitude value range.
    Must be between -180 and 180 degrees inclusive.
    """
    return -180.0 <= longitude <= 180.0

