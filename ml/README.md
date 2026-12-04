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
- `scripts/predict.py`: Seçilen saat + önümüzdeki 1, 3 ve 6 saat için doluluk yüzdesi, 4 seviyeli kategori, güven skoru ve en sakin 3 saat önerisi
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

## Backend (FastAPI) Kullanım Örneği
    from ml.scripts.predict import predict_crowding

    result = predict_crowding(route_id=1, stop_id=1, date_str="2026-04-06", time_str="08:30")
