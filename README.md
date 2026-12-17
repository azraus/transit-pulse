# TransitPulse — Toplu Taşıma Doluluk Tahmin ve Rotalama Sistemi

**TransitPulse**, SENG 310 (Agile Software Development) dersi kapsamında Agile Scrum metodolojisiyle geliştirilen, toplu taşıma hat ve durak bazlı yolcu yoğunluğunu makine öğrenmesi ile tahmin eden ve kullanıcılara en sakin zaman dilimlerini öneren bir web uygulamasıdır.

---

## Temel Özellikler

* **Veri İşleme ve Makine Öğrenmesi (`ml/`):** Hat, durak, gün ve saat kırılımlarında temizlenmiş toplu taşıma verisi üzerinde eğitilmiş **Random Forest** tahmin modeli (`≥ %80` doğruluk hedefi).
* **REST API Servisi (`backend/`):** **FastAPI** tabanlı backend mimarisi; hat/durak listeleme (`GET /api/routes`), canlı yoğunluk tahmini (`POST /api/predictions`) ve seçilen aralıktaki **en sakin 3 zaman dilimi** öneri algoritması (`< 2 sn` yanıt süresi).
* **Etkileşimli Web Arayüzü (`frontend/`):** **React + TypeScript + Vite** ile geliştirilmiş hat/durak/tarih/saat seçim formu, doluluk seviyesi görselleştirme paneli ve yetersiz veri / API hata uyarı bileşenleri.

---

## Proje Mimarisi ve Klasör Yapısı

```text
transit-pulse/
├── ml/          # Veri temizleme pipeline'ı, eğitim betikleri ve kaydedilmiş model (.pkl)
├── backend/     # FastAPI sunucusu, tahmin uçları ve sakin saat öneri algoritması
├── frontend/    # React + TypeScript kullanıcı arayüzü ve görselleştirme bileşenleri
└── README.md    # Proje dokümantasyonu ve kurulum rehberi
