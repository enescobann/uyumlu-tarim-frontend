# Uyumlu Ekim: ön yüz

Uyumlu Ekim backend'i ([uyumlu-ekim](https://github.com/DogukanDursoy/uyumlu-ekim)) için web arayüzü. React 19, Vite 6 ve
TypeScript ile yazıldı. Mobil uyumludur ve açık/koyu temayı destekler. Hiçbir arayüz kütüphanesi kullanılmaz; grafikler
elle çizilmiş SVG'dir.

| Ekran | Yol | Kim için | Uç noktalar |
|---|---|---|---|
| Ne eksem? | `#/?il=&profil=&dekar=` | çiftçi (girişsiz) | `/v1/uygunluk`, `/v1/urunler` |
| Ürün ayrıntısı | `#/urun/{kod}?il=` | çiftçi (girişsiz) | `/v1/tahmin`, `/v1/fiyatlar`, `/v1/oneriler`, `/v1/ekim-takvimi`, `/v1/duyurular` |
| Niyet bildir | `#/niyet` | çiftçi (telefonla giriş) | `/v1/ciftci/*` |
| İl komitesi | `#/komite` | komite üyesi | `/v1/komite/*` (teşvik önerileri, özet, ürün ayrıntısı, duyurular) |
| Kurumsal | `#/ticari` | API anahtarlı müşteri | `/v1/ticari/uretim-gorunumu` |
| Nasıl çalışır | `#/nasil` | jüri, ziyaretçi | yok (geriye dönük test sonuçları) |

## Çalıştırma

1. Backend'i çalıştırın. Ayrıntılar backend deposunun README dosyasında; en kısa yolu:
   ```bash
   cd uyumlu-ekim/backend
   VERITABANI_URL=sqlite:///demo.db GELISTIRME_MODU=1 uvicorn app.main:app --port 8000
   ```
2. Ön yüzü çalıştırın:
   ```bash
   npm install
   npm run dev            # http://localhost:5173
   ```
   Geliştirme sunucusu `/v1` ve `/saglik` isteklerini `http://127.0.0.1:8000`'e yönlendirir. Başka bir adres için
   `BACKEND_ADRESI=http://...` verin.

Geliştirme modunda kullanılabilecek demo bilgileri:

- **Çiftçi girişi:** SMS gönderilmez, doğrulama kodu kendiliğinden dolar.
- **Komite:** `burdur-demo` / `burdur-demo-sifre`.
- **Kurumsal ekran:** "yerel demo anahtarı" düğmesi.

Bu kısayollar yalnızca `npm run dev` ile görünür. Backend de canlı modda demo hesaplarını kapatır.

## Yayına alma

```bash
npm run build          # dist/ klasörü: düz statik dosyalar
```

- **Aynı adresten yayın (önerilen):** `dist/` klasörünü backend'le aynı adresten yayınlayın, `/v1` istekleri backend'e
  gitsin. Bunun için nginx gibi bir ters vekil kullanın.
- **Farklı adresten yayın:** derlemeden önce `VITE_API_ADRESI=https://api.ornek.gov.tr` verin. Backend'de de
  `CORS_KAYNAKLARI` değişkenine bu ön yüzün adresini yazın.

Yönlendirme `#/` ile yapılır, bu yüzden sunucuda ek ayar gerekmez.

## API tipleri

Tipler `sema/openapi-v1.json` dosyasından üretilir. Alan adlarını elle yazmayın. Backend sözleşmesi değişirse:

```bash
cp ../uyumlu-ekim/docs/openapi-v1.json sema/
npm run tipler         # src/api-sema.ts yeniden üretilir
npx tsc -b             # kırılan yerleri gösterir
```

## Dikkat edilenler

- **İki ayrı fiyat gösterilir.** "Ne eksem?" ekranındaki fiyat tarladan çıkış (üretici) fiyatıdır ve TÜİK'ten
  gelir. Ürün ayrıntısındaki fiyat İzmir hal (toptan) fiyatıdır. Ekranda ikisi etiketleriyle ayrılır.
- **Belirteçler `sessionStorage`'da tutulur.** Çiftçi, komite ve API anahtarı sekme kapanınca silinir. URL'ye ya
  da günlüğe yazılmaz.
- **Kullanıcı metni HTML olarak basılmaz.** Duyurular ve ilçe adları düz metin olarak gösterilir; `innerHTML`
  kullanılmaz.
- **Tanınmayan değerler uygulamayı çökertmez.** Backend'den bilinmeyen bir `durum`, `oneri` ya da `tur` değeri
  gelirse olduğu gibi gösterilir.
