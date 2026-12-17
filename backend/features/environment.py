import os

def before_all(context):
    os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")
    os.environ.setdefault("JWT_SECRET_KEY", "testing-only-secret-change-me-32-bytes-minimum")
