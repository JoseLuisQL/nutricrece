"""
NutriCrece API - FastAPI Backend
Evaluacion Preventiva No Invasiva de Anemia en Pediatria
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .admin.router import router as admin_router
from .auth.router import router as auth_router
from .children.router import router as children_router
from .education.router import router as education_router
from .evaluations.router import router as evaluations_router
from .ml_models.router import router as ml_models_router
from .reports.router import router as reports_router
from .shared.middleware import AuditMiddleware
from .users.router import router as users_router

app = FastAPI(
    title="NutriCrece API",
    description="API para evaluacion preventiva no invasiva de anemia en pediatria",
    version="1.0.0",
)

# Audit middleware (must be added before CORS to capture all requests)
app.add_middleware(AuditMiddleware)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)


@app.get("/")
async def root() -> dict[str, str]:
    """Root endpoint."""
    return {"message": "NutriCrece API", "version": "1.0.0"}


@app.get("/health")
async def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "healthy"}


# Include routers
app.include_router(admin_router)
app.include_router(auth_router)
app.include_router(children_router)
app.include_router(education_router)
app.include_router(evaluations_router)
app.include_router(ml_models_router)
app.include_router(reports_router)
app.include_router(users_router)

