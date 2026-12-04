from fastapi import FastAPI

from app.routers import predictions, routes

app = FastAPI(title="TransitPulse API", version="0.1.0")
app.include_router(routes.router)
app.include_router(predictions.router)


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}
