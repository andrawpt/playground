import sys
from pathlib import Path

# Allow importing FastAPI app and config from backend/
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.main import app  # noqa: E402, F401
