from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.routers import predictions, routes

from app.services.ml_adapter import load_predict_module


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    load_predict_module()
    yield


app = FastAPI(title="TransitPulse API", version="0.1.0", lifespan=lifespan)
app.include_router(routes.router)
app.include_router(predictions.router)


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}
