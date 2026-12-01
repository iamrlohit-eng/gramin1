"""FastAPI application for deterministic project finance calculations."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from finance_engine import run
from models import Project, RunResponse

app = FastAPI(title="Financial Calculation API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["POST", "GET", "OPTIONS"],
    allow_headers=["*"],
)


@app.post("/api/v1/calculate", response_model=RunResponse)
def calculate(project: Project) -> dict[str, object]:
    return run(project)
