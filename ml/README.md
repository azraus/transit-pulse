# TransitPulse ML & Data Pipeline

## Veri Seti (SCRUM-10 / TP-01)
90 günlük (01.01.2026 - 31.03.2026, 06:00-23:00) Ankara toplu taşıma yoğunluk veri seti:
- `data/routes.csv`: 6 hat (M1-M2-M3, M4, A1 Ankaray ve 114, 220, 541 EGO hatları)
- `data/stops.csv`: 23 durak ve koordinatları
- `data/route_stops.csv`: 30 hat-durak eşleşmesi
- `data/raw_crowding_data.csv`: Ham veri (48.989 satır)
- `data/clean_crowding_data.csv`: Temizlenmiş, zaman serisi senkronize veri (48.600 satır, 0 eksik değer)
- `data/data_quality_report.json`: Temizlik ve dağılım raporu

## Çalıştırma
    python3 -m venv ml/.venv
    source ml/.venv/bin/activate
    pip install -r ml/requirements.txt
    python3 ml/scripts/generate_data.py
    python3 ml/scripts/clean_data.py
