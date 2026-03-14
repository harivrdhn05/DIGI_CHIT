from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from database import engine, Base
from routers import auth, users, groups, contributions, auctions, webhooks, documents
import os

app = FastAPI(title="ChitFund Digital API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create upload directories
os.makedirs("uploads/documents", exist_ok=True)
os.makedirs("uploads/screenshots", exist_ok=True)

# Serve uploaded files statically
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Create tables (no seed data)
Base.metadata.create_all(bind=engine)

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(documents.router, prefix="/api/documents", tags=["Documents"])
app.include_router(groups.router, prefix="/api/groups", tags=["Groups"])
app.include_router(contributions.router, prefix="/api/contributions", tags=["Contributions"])
app.include_router(auctions.router, prefix="/api/auctions", tags=["Auctions"])
app.include_router(webhooks.router, prefix="/api/webhooks", tags=["Webhooks"])

@app.get("/")
def root():
    return {"message": "ChitFund Digital API v2 is running"}
