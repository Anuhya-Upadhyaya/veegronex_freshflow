
from pathlib import Path

from fastapi import FastAPI, Request

from app.api.v1.routes.admin import router as admin_router
from app.api.v1.routes.auth import router as auth_router
from app.api.v1.routes.entries import router as entries_router
from app.api.v1.routes.vegetables import router as vegetables_router
from app.api.v1.routes.customers import router as customers_router
from app.api.v1.routes.notifications import router as notifications_router

from app.core.config import settings


# ==========================================
# FASTAPI APPLICATION
# ==========================================

api = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
)


# ==========================================
# PREVENT STALE FRONTEND HTML CACHING
# ==========================================

@api.middleware("http")
async def prevent_html_cache(request: Request, call_next):
    response = await call_next(request)

    content_type = response.headers.get("content-type", "")

    # Always fetch the latest HTML document.
    # Hashed JS/CSS assets can retain their normal caching behavior.
    if "text/html" in content_type.lower():
        response.headers["Cache-Control"] = (
            "no-cache, no-store, must-revalidate"
        )
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"

    return response


# ==========================================
# HEALTH CHECK
# ==========================================

@api.get("/health")
def health_check():
    return {
        "status": "healthy",
    }


# ==========================================
# API ROUTES
# ==========================================

api.include_router(auth_router, prefix="/api/v1")
api.include_router(admin_router, prefix="/api/v1")
api.include_router(entries_router, prefix="/api/v1")
api.include_router(vegetables_router, prefix="/api/v1")
api.include_router(customers_router, prefix="/api/v1")
api.include_router(notifications_router, prefix="/api/v1")


# ==========================================
# FRONTEND — PRODUCTION DEPLOYMENT
# ==========================================

PROJECT_ROOT = Path(__file__).resolve().parents[2]

api.frontend(
    "/",
    directory=str(PROJECT_ROOT / "dist"),
    fallback="index.html",
    check_dir=False,
)


# ==========================================
# APPLICATION ENTRY POINT
# ==========================================

app = api
