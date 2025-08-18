
from flask_sqlalchemy import SQLAlchemy

# Initialize SQLAlchemy (do NOT bind to app here)
db = SQLAlchemy()

# Import all model classes so they are registered with SQLAlchemy
from .user import User
from .location import Location
from .product import Product
from .comment import Comment
from .audit_log import AuditLog
