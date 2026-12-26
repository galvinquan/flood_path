from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api_adapter import solve_request

app = FastAPI(title="FloodPath API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {"message": "FloodPath API is running"}


@app.post("/api/solve")
def solve(payload: dict):
    return solve_request(payload)