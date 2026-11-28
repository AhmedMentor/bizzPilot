from fastapi import FastAPI

app = FastAPI(title="bizzPilot API")

@app.get("/health")
def health():
    return {"status": "ok"}