import os
import importlib
from flask import Blueprint

# Define path to this folder
ROUTES_DIR = os.path.dirname(__file__)

# This will be a list of tuples: (blueprint, url_prefix)
all_blueprints = []

# Map naming patterns to their desired URL prefixes
# Add new patterns if needed (e.g., 'user_routes': '/user')
prefix_map = {
    "auth": "/auth",
    "location": "/locations",
    "product": "/products",
    "comment": "/comments",
    "admin": "/admin"
}

# Scan the routes/ directory for *_routes.py files
for filename in os.listdir(ROUTES_DIR):
    if filename.endswith("_routes.py"):
        module_name = filename[:-3]  # Remove .py extension
        import_path = f"routes.{module_name}"

        try:
            # Dynamically import the module
            module = importlib.import_module(import_path)

            # Guess blueprint variable name based on file name
            # E.g., "auth_routes" → "auth_bp"
            bp_var_name = module_name.replace("_routes", "") + "_bp"

            # Get the blueprint object from the module
            blueprint = getattr(module, bp_var_name, None)

            if isinstance(blueprint, Blueprint):
                # Assign appropriate prefix based on name
                prefix_key = module_name.replace("_routes", "")
                url_prefix = prefix_map.get(prefix_key, "/")  # fallback to "/" if not matched
                all_blueprints.append((blueprint, url_prefix))
            else:
                print(f"⚠️ Warning: No blueprint found in {module_name}")

        except Exception as e:
            print(f"❌ Failed to load {import_path}: {e}")
