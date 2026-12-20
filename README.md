# Uyumlu Ekim: ön yüz

Uyumlu Ekim backend'i ([uyumlu-ekim](https://github.com/DogukanDursoy/uyumlu-ekim), `panel-destegi` dalı ve sonrası)
için rol bazlı web paneli. React 19, Vite 6 ve TypeScript ile yazıldı. Arayüz kütüphanesi kullanılmaz; grafikler elle
çizilmiş SVG'dir. Tasarım dili kamu portalı biçimindedir: koyu üst şerit, kırmızı vurgu, sekmeler, istatistik kartları.
Mobilde sekmeler alt çubuğa iner, tablolar karta dönüşür.

Tek giriş ekranında hesap türü seçilir. Site hesap türüne göre ilgili panele yönlenir ve her rol yalnızca kendi
sekmelerini görür.

| Rol | Giriş | Sekmeler |
|---|---|---|
| Üretici | telefon + SMS kodu | **Ana Sayfa** (bölge iklimi ve yağış grafikleri, il tarım alanı, arazi özeti, duyurular) · **Ekim Talebi** (13 ürünün canlı uygunluk katsayısı, bileşenleri, doygunluk eğrisi, verim, tarla fiyatı, net gelir, su ihtiyacı, ilde talep; satır ayrıntısında maliyet, uyarılar ve hal fiyatı; 3 adımlı talep gönderme: dönüm seçimi, onay kutuları, önce/sonra sonucu) · **Üretim Geçmişim** (hasatlar, talepler, araziler) · **Bilgilerim** (ad, il, ilçe, ikamet, araziler, hesap silme) |
| İl komisyonu | kullanıcı adı + şifre | **Genel Bakış** (il özeti, teşvik önerileri, ürün bazında yönelim, duyuru yayımlama) · **Ürün Analizi** (üreticinin gördüğü tablo, il seçilebilir) · **Ulusal Üretim**, **İl Bazında Arz**, **Fiyat ve Takvim**, **Gerçekleşen Verim** (ticari müşterinin gördüğü tüm veriler) |
| Kurumsal | API anahtarı | Ulusal Üretim · İl Bazında Arz · Fiyat ve Takvim · Gerçekleşen Verim · İl Ürün Analizi · API Kullanımı |

Komisyon üretici verilerini toplam olarak görür (en az 3 üretici). Üreticinin adı, telefonu ve adresi kişisel verilerin
korunması gereği hiçbir rolde gösterilmez.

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

- **İki ayrı fiyat gösterilir.** Ekim Talebi tablosundaki fiyat tarladan çıkış (üretici) fiyatıdır; KODROTA ulusal
  fiyat modelinden gelir. Satır ayrıntısındaki grafik ve Fiyat ve Takvim sekmesindeki "hal" fiyatı İzmir hal
  (toptan) fiyatıdır. Ekranda ikisi etiketleriyle ayrılır.
- **Talep, araziyi aşamaz.** Talep ekranı toplamı kayıtlı araziyle sınırlar. Bir üründe ilde en az 3 üretici
  bildirmeden talep hesaba katılmaz; sonuç ekranı bunu açıkça yazar.
- **Belirteçler `sessionStorage`'da tutulur.** Oturum (rol, belirteç ya da API anahtarı) sekme kapanınca silinir. URL'ye ya
  da günlüğe yazılmaz.
- **Kullanıcı metni HTML olarak basılmaz.** Duyurular ve ilçe adları düz metin olarak gösterilir; `innerHTML`
  kullanılmaz.
- **Tanınmayan değerler uygulamayı çökertmez.** Backend'den bilinmeyen bir `durum`, `oneri` ya da `tur` değeri
  gelirse olduğu gibi gösterilir.
