
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.admin import router as admin_router
from app.api.routes.auth import router as auth_router
from app.api.routes.entries import router as entries_router
from app.api.routes.vegetables import router as vegetables_router
from app.api.routes.chat import router as chat_router
from app.api.routes.customers import router as customers_router
from app.api.routes.notifications import router as notifications_router

from app.core.config import settings


# ==========================================
# FASTAPI APPLICATION
# ==========================================

api = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
)


# ==========================================
# ROOT
# ==========================================

@api.get("/")
def root():
    return {
        "message": "Veegronex FreshFlow API is running",
        "version": settings.APP_VERSION,
    }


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

api.include_router(
    auth_router,
    prefix="/api/v1",
)

api.include_router(
    admin_router,
    prefix="/api/v1",
)

api.include_router(
    entries_router,
    prefix="/api/v1",
)

api.include_router(
    vegetables_router,
    prefix="/api/v1",
)

api.include_router(
    chat_router,
    prefix="/api/v1",
)

api.include_router(
    customers_router,
    prefix="/api/v1",
)

api.include_router(
    notifications_router,
    prefix="/api/v1",
)


# ==========================================
# CORS CONFIGURATION
# Wrap the complete application so that CORS
# headers are also applied to error responses.
# ==========================================

app = CORSMiddleware(
    app=api,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
