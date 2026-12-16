"""Furkan'ın ML modeline (ml/scripts/predict.py) köprü.

Model yüklenemezse (paket ya da model dosyası yok) None döner; çağıran
taban tabloya düşer ve yanıtta occupancy_source="baseline" görünür.
"""
import datetime as dt
import logging
import sys
from functools import lru_cache
from pathlib import Path

logger = logging.getLogger(__name__)

# backend/app/services/ml_adapter.py -> repo kökü (ml/ klasörünün olduğu yer)
REPO_ROOT = Path(__file__).resolve().parents[3]
FIRST_HOUR, LAST_HOUR = 6, 23  # modelin eğitildiği saatler


@lru_cache(maxsize=1)
def load_predict_module():
    try:
        if str(REPO_ROOT) not in sys.path:
            sys.path.insert(0, str(REPO_ROOT))
        from ml.scripts import predict

        predict.load_bundle()  # modeli bir kez yükle
        return predict
    except Exception:
        logger.warning("ML modeli yüklenemedi, taban tablo kullanılacak", exc_info=True)
        return None


@lru_cache(maxsize=512)
def day_occupancy(route_id: int, stop_id: int, day: dt.date) -> dict[int, float] | None:
    """Bir günün 06:00-23:00 saatleri için {saat: doluluk %} döner, model yoksa None."""
    predict = load_predict_module()
    if predict is None:
        return None
    try:
        slots = predict.predict_hourly_range(route_id, stop_id, day, FIRST_HOUR, LAST_HOUR)
    except Exception:
        logger.warning("ML tahmini başarısız, taban tablo kullanılacak", exc_info=True)
        return None
    # timestamp biçimi "YYYY-MM-DD HH:MM"
    return {int(s["timestamp"][11:13]): float(s["predicted_occupancy"]) for s in slots}