# TransitPulse ML & Data Pipeline

## 1. Veri Seti (SCRUM-10 / TP-01)
90 günlük (01.01.2026 - 31.03.2026, 06:00-23:00) Ankara toplu taşıma yoğunluk veri seti:
- `data/routes.csv`: 6 hat (M1-M2-M3, M4, A1 Ankaray ve 114, 220, 541 EGO hatları)
- `data/stops.csv`: 23 durak ve koordinatları
- `data/route_stops.csv`: 30 hat-durak eşleşmesi
- `data/raw_crowding_data.csv`: Ham veri (48.989 satır)
- `data/clean_crowding_data.csv`: Temizlenmiş, zaman serisi senkronize veri (48.600 satır, 0 eksik değer)
- `data/data_quality_report.json`: Temizlik ve dağılım raporu

## 2. ML Tahmin Modeli (SCRUM-11 / TP-02)
- `scripts/train_model.py`: Öznitelik mühendisliği (döngüsel saat/gün + tarihsel ortalama), RandomForestRegressor & RandomForestClassifier eğitimi ve doğrulama
- `scripts/predict.py`:
  - `predict_crowding(...)`: Seçilen saat + önümüzdeki 1, 3 ve 6 saat için tahmin ve en sakin 3 saat önerisi
  - `predict_hourly_occupancy(route_id, stop_id, day, hour) -> float`: Backend `OccupancyFn` (`Callable[[int, int, dt.date, int], float]`) imzasıyla birebir uyumlu tek saatlik doluluk yüzdesi
  - `predict_hourly_range(route_id, stop_id, day, start_hour, end_hour)`: Belirli saat aralığı için toplu (tek inference) saatlik tahmin listesi
- `models/crowding_model.joblib`: Eğitilmiş model paketi (5.26 MB)
- `models/model_metrics.json`: Doğrulama metrikleri (**Accuracy: %88.29**, **MAE: 3.693**, **RMSE: 4.941**, **F1: 0.8827** — NFR-04 ≥%80 geçti)

## Çalıştırma
    python3 -m venv ml/.venv
    source ml/.venv/bin/activate
    pip install -r ml/requirements.txt
    python3 ml/scripts/generate_data.py
    python3 ml/scripts/clean_data.py
    python3 ml/scripts/train_model.py
    python3 ml/scripts/predict.py

## Backend (FastAPI) Kullanım Örnekleri
    import datetime as dt
    from ml.scripts.predict import predict_crowding, predict_hourly_occupancy, predict_hourly_range

    # 1) Tek saatlik doluluk (backend OccupancyFn ile birebir uyumlu)
    occ = predict_hourly_occupancy(1, 1, dt.date(2026, 4, 6), 8)  # float (0.0-100.0)

    # 2) Belirli saat aralığı (toplu tahmin)
    slots = predict_hourly_range(1, 1, dt.date(2026, 4, 6), start_hour=8, end_hour=18)

    # 3) +1 / +3 / +6 saatlik tahmin
    result = predict_crowding(route_id=1, stop_id=1, date_str="2026-04-06", time_str="08:30")
