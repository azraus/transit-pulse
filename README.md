# TransitPulse — Toplu Taşıma Doluluk Tahmin ve Rotalama Sistemi

**TransitPulse**, SENG 330 – Software Project Management dersi kapsamında Agile Scrum metodolojisiyle geliştirilen, toplu taşıma hat ve durak bazlı yolcu yoğunluğunu makine öğrenmesi ile tahmin eden ve kullanıcılara en sakin zaman dilimlerini öneren bir web uygulamasıdır.

---

## Temel Özellikler

* **Veri İşleme ve Makine Öğrenmesi (`ml/`):** Hat, durak, gün ve saat kırılımlarında temizlenmiş toplu taşıma verisi üzerinde eğitilmiş **Random Forest** tahmin modeli (`≥ %80` doğruluk hedefi; doğrulamada Accuracy %88,29 · MAE 3,693 · F1 0,8827 — `ml/models/model_metrics.json`).
* **REST API Servisi (`backend/`):** **FastAPI** tabanlı backend mimarisi; hat/durak listeleme (`GET /api/routes`), canlı yoğunluk tahmini (`POST /api/predictions`) ve seçilen aralıktaki **en sakin 3 zaman dilimi** öneri algoritması (`< 2 sn` yanıt süresi). Tahmin yanıtı ayrıca seçilen saatin doluluğunu (`departure`), **+1 / +3 / +6 saat** tahminlerini (`hourly_forecast`, 06:00–23:00) ve değerlerin kaynağını (`occupancy_source`: `ml` / `baseline`) içerir.
* **Etkileşimli Web Arayüzü (`frontend/`):** **React + TypeScript + Vite** ile geliştirilmiş hat/durak/tarih/saat seçim formu, doluluk seviyesi görselleştirme paneli ve yetersiz veri / API hata uyarı bileşenleri.
  * 4 renkli doluluk kartı (Düşük < %40 · Orta %40–65 · Yüksek %65–85 · Çok Yüksek > %85)
  * Saatlik tahmin: seçilen saat ve +1 / +3 / +6 saat; gelmeyen saatler "Tahmin yok", seçilen aralığın dışındaki saatler görünür ama seçilemez
  * "Daha sakin saatler": aralık içinde, seçilen saatten daha düşük doluluklu saatler; "Bu saati seç" ile yeni sorgu
  * Türkçe / İngilizce, açık / koyu tema, mobil uyumlu görünüm

---

## Proje Mimarisi ve Klasör Yapısı

```text
transit-pulse/
├── ml/          # Veri temizleme pipeline'ı, eğitim betikleri ve kaydedilmiş model (.joblib)
├── backend/     # FastAPI sunucusu, tahmin uçları ve sakin saat öneri algoritması
├── frontend/    # React + TypeScript kullanıcı arayüzü ve görselleştirme bileşenleri
└── README.md    # Proje dokümantasyonu ve kurulum rehberi
```

Modül ayrıntıları: [`ml/README.md`](ml/README.md) · [`backend/README.md`](backend/README.md) · [`frontend/README.md`](frontend/README.md)

**MVP dışında (sonraki iterasyonlar):** kullanıcı hesabı ve favori hatlar (SCRUM-26), alternatif rota ve harita entegrasyonu (SCRUM-27), bildirimler, haftalık ısı haritası ve yönetim paneli (SCRUM-28).

---

## Kurulum ve Çalıştırma

**Backend** (gerçek ML modeli için `scikit-learn==1.9.1` gerekir; `requirements.txt` içinde):

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload        # http://localhost:8000/docs
```

**Frontend** (ayrı bir terminalde; `/api` istekleri `localhost:8000`'e yönlendirilir):

```bash
cd frontend
npm ci
npm run dev                          # http://localhost:5173
```

**Testler:**

```bash
cd backend  && pytest
cd frontend && npm test && npm run lint && npm run build
```

---

## Ekip

| Rol | Ad |
|---|---|
| Product Owner | Alp Karaalp |
| Customer Representative | Rüştü Mert Tekeş |
| Scrum Master | Azra Us |
| Developer 1 — ML | Furkan Ergin |
| Developer 2 — Frontend (form, API entegrasyonu, uyarılar) | Aybüke Nur Örünç |
| Developer 3 — Frontend (görselleştirme, sonuç paneli) | Barin Karakucak |
| Developer 5 — Backend | Gökdeniz Başer |
