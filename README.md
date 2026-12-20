<div align="center">

# 🌾 Uyumlu Ekim · Ön yüz

**Çiftçi, il komisyonu ve kurumlar için tek panel: ne ekileceğine ekmeden önce, birlikte karar verin.**

[![Canlı demo](https://img.shields.io/badge/Canl%C4%B1%20demo-uyumlu--tarim--frontend.vercel.app-a6262e?style=for-the-badge)](https://uyumlu-tarim-frontend.vercel.app/)

![React 19](https://img.shields.io/badge/React-19-61dafb)
![Vite 6](https://img.shields.io/badge/Vite-6-646cff)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Bağımlılık](https://img.shields.io/badge/aray%C3%BCz%20k%C3%BCt%C3%BCphanesi-yok-374151)

<img src="https://raw.githubusercontent.com/DogukanDursoy/uyumlu-ekim/main/docs/ekran/03_ne_ekmeliyim.png" alt="Çiftçi ekranı: yapay zekâ önerisi ve ürün kartları" width="900">

</div>

---

Bu depo, **[Uyumlu Ekim](https://github.com/DogukanDursoy/uyumlu-ekim)** platformunun web panelidir. Projenin tanıtımı,
modelleri, doğrulama sonuçları ve kaynakçası ana depodadır: **[Uyumlu Ekim README](https://github.com/DogukanDursoy/uyumlu-ekim#readme)**.

Uyumlu Ekim, çiftçilerin ekim niyetini ekimden önce toplar ve Türkiye'nin resmî verisiyle eğitilmiş 19 modelle birleştirir.
Her ürün için **toprak-iklim verimi**, **ülkenin ihtiyacı**, **ildeki ekim dengesi** ve **su tasarrufuna** göre canlı bir
uygunluk puanı hesaplanır. Amaç kâr maksimizasyonu değil, gıda arzının dengesidir: her ürün en verimli yetiştiği yerde,
ülkenin ihtiyacı kadar ve bir ilde yığılmadan ekilsin.

## Ekranlar

Tek giriş ekranında hesap türü seçilir; site hesap türüne göre ilgili panele yönlenir ve her rol yalnızca kendi sekmelerini görür.

| Rol | Giriş | Ne görür? |
|---|---|---|
| **Üretici** | Telefon ya da doğrulanmış e-posta + 6 haneli kod; isteğe bağlı "bu cihazda açık kalsın" | **Ana Sayfa**: hesap özeti, yapay zekâ önerisi ve en uygun üç ürün, bölgenin iklimi ve yağış grafikleri, araziler, duyurular · **Ekim Talebi** ("Ne ekmeliyim?"): arazi seçimi (il ve sulu/kuru), ürün kartları, puanın nedenleri ve gidişatı, talep gönderme · **Üretim Geçmişim** · **Bilgilerim**: profil, e-posta doğrulama, birden çok ilde arazi, hesap silme |
| **İl komisyonu** | Kullanıcı adı + şifre | **Genel Bakış**: yapay zekâ il raporu, ürün durum panosu, model önerileri (teşvik et / caydır), duyuru yayımlama · **Ürün Analizi** · **Ulusal Üretim** · **İl Bazında Arz** · **Fiyat ve Takvim** · **Gerçekleşen Verim** · **Test Kipi** (demo) · **Yöntem** |
| **Kurumsal** | API anahtarı | Ulusal Üretim · İl Bazında Arz · Fiyat ve Takvim · Gerçekleşen Verim · İl Ürün Analizi · API Kullanımı · **API Rehberi** (kod örnekleri ve canlı deneme) |

<table>
<tr>
<td width="62%"><img src="https://raw.githubusercontent.com/DogukanDursoy/uyumlu-ekim/main/docs/ekran/04_urun_ayrinti.png" alt="Ürün ayrıntısı ve puanın gidişatı"></td>
<td width="38%"><img src="https://raw.githubusercontent.com/DogukanDursoy/uyumlu-ekim/main/docs/ekran/09_mobil.png" alt="Mobil görünüm"></td>
</tr>
<tr>
<td align="center"><i>Ürün ayrıntısı: puanın dört bileşeni, uyarılar ve sezon içindeki gidişatı</i></td>
<td align="center"><i>Mobilde alt sekme çubuğu, kartlar ve büyük dokunma alanları</i></td>
</tr>
<tr>
<td colspan="2"><img src="https://raw.githubusercontent.com/DogukanDursoy/uyumlu-ekim/main/docs/ekran/05_komisyon_yz_rapor.png" alt="Komisyon: yapay zekâ il raporu ve ürün durum panosu"></td>
</tr>
<tr>
<td colspan="2" align="center"><i>İl komisyonu: yapay zekâ il raporu ve ürün durum panosu</i></td>
</tr>
</table>

## Öne çıkanlar

- **Çiftçi dili.** Her ürün için tek karar (*Çok uygun · Uygun · Az uygun · Önerilmez*), dört sade gösterge
  (toprak ve iklim, ülkenin ihtiyacı, su, bu yıl ilde) ve günlük dille uyarılar. Ayrıntılı tablo isteğe bağlıdır.
- **Açıklanabilir puan.** "Puan neden 84?" bölümü bileşenleri ağırlıklarıyla gösterir. Puanın sezon içindeki gidişatı
  karar bantlı bir grafikte görülür ve tek cümlelik bir nedenle özetlenir.
- **Gerçek arazi koşulları.** Kuru arazide sulama isteyen ürünler önerilmez; talep formu il bazında çalışır ve sulu
  kapasiteyi aşamaz. İkamet dışındaki illerde de arazi tanımlanabilir.
- **Canlı geri bildirim.** Talep gönderilince puanlar yeniden hesaplanır ve değişen ürünler ▲▼ ile işaretlenir.
- **Erişilebilir ve hafif.** Arayüz kütüphanesi yok; grafikler elle çizilmiş SVG'dir. Mobilde sekmeler alt çubuğa iner,
  tablolar karta dönüşür. Seçiciler `radiogroup` ve klavyeyle kullanılabilir.

## Canlı demo

**https://uyumlu-tarim-frontend.vercel.app/**

| Rol | Demo girişi |
|---|---|
| Üretici | Herhangi bir cep numarası → **Kod gönder** (SMS gitmez, kod kendiliğinden yazılır) |
| İl komisyonu | `burdur-demo` / `burdur-demo-sifre` |
| Kurumsal | `ue_demo_anahtar_yalnizca_yerel` |

> Demo, 81 ilin tamamına yüklenmiş **sentetik** bir talep havuzuyla çalışır ve bu veriler `SENTETIK` olarak etiketlidir.
> Modellerin eğitildiği veriler gerçek ve resmîdir (TÜİK, FAOSTAT, Open-Meteo vb.).

## Çalıştırma

1. Backend'i çalıştırın (ayrıntılar: [ana depo](https://github.com/DogukanDursoy/uyumlu-ekim#h%C4%B1zl%C4%B1-ba%C5%9Flang%C4%B1%C3%A7-yerel)):
   ```bash
   cd uyumlu-ekim/backend
   export VERITABANI_URL=sqlite:///demo.db GELISTIRME_MODU=1 TELEFON_TUZU=yerel-deneme-tuzu
   python -m app.demo                     # 81 il için demo verisi, komite hesabı, ticari anahtar
   uvicorn app.main:app --port 8000
   ```
2. Ön yüzü çalıştırın:
   ```bash
   npm install
   npm run dev            # http://localhost:5173
   ```
   Geliştirme sunucusu `/v1` ve `/saglik` isteklerini `http://127.0.0.1:8000`'e yönlendirir. Başka bir adres için
   `BACKEND_ADRESI=http://...` verin.

Geliştirme modunda giriş ekranında demo kısayolları görünür: komite bilgileri ve "Yerel demo anahtarını doldur" düğmesi.
Doğrulama kodu (SMS ve e-posta) kendiliğinden dolar. Kısayollar yalnızca `npm run dev` ile ya da derlemede
`VITE_DEMO_IPUCLARI=1` verildiğinde görünür. Backend de canlı modda demo hesaplarını kapatır.

## Yayına alma

```bash
npm run build          # dist/ klasörü: düz statik dosyalar
```

- **Vercel (canlı demo böyle çalışır):** [`vercel.json`](vercel.json) `/v1` ve `/saglik` isteklerini backend'e yönlendirir;
  ön yüz ve API tarayıcı için aynı adresten gelir, CORS gerekmez.
- **Aynı adresten yayın:** `dist/` klasörünü backend'le aynı adresten yayınlayın (ör. nginx ters vekili).
- **Farklı adresten yayın:** derlemeden önce `VITE_API_ADRESI=https://api.ornek.gov.tr` verin. Backend'de de
  `CORS_KAYNAKLARI` değişkenine bu ön yüzün adresini yazın.

Yönlendirme `#/` ile yapılır, bu yüzden sunucuda ek ayar gerekmez.

## Kod yapısı

| Dosya | İçerik |
|---|---|
| `src/Uygulama.tsx` | Roller, sekmeler, yönlendirme |
| `src/oturum.tsx` | Oturum (rol, belirteç); sekme ya da "bu cihazda açık kalsın" saklama |
| `src/api.ts`, `src/api-sema.ts` | API istemcisi; tipler OpenAPI sözleşmesinden üretilir |
| `src/UrunKartlari.tsx` | Çiftçi ürün kartları, "Puan neden?" ve yapay zekâ önerisi |
| `src/PuanGidisati.tsx` | Puanın sezon içindeki gidişatı (karar bantlı SVG grafik) |
| `src/UygunlukTablosu.tsx` | Ayrıntılı tablo, doygunluk eğrisi, ürün ayrıntısı |
| `src/sayfalar/Uretici.tsx` | Üretici sayfaları: ana sayfa, ekim talebi, geçmiş, bilgilerim |
| `src/sayfalar/Komite.tsx` | Komisyon genel bakış: il raporu, durum panosu, öneriler, duyurular |
| `src/sayfalar/TicariVeriler.tsx` | Ulusal üretim, arz, fiyat, verim (komisyon ve kurumsal ortak) |
| `src/sayfalar/ApiRehberi.tsx`, `TestKipi.tsx` | API rehberi; demo test kipi |
| `src/grafikler.tsx`, `src/ortak.tsx` | SVG grafikler ve ortak bileşenler |

## API tipleri

Tipler `sema/openapi-v1.json` dosyasından üretilir. Alan adlarını elle yazmayın. Backend sözleşmesi değişirse:

```bash
cp ../uyumlu-ekim/docs/openapi-v1.json sema/
npm run tipler         # src/api-sema.ts yeniden üretilir, şema public/ altına da kopyalanır
npx tsc -b             # kırılan yerleri gösterir
```

## Dikkat edilenler

- **İki ayrı fiyat gösterilir.** Ürün kartındaki fiyat tarladan çıkış (üretici) fiyatıdır ve KODROTA ulusal fiyat
  modelinden gelir. Ayrıntıdaki grafik ve Fiyat ve Takvim sekmesindeki "hal" fiyatı İzmir hal (toptan) fiyatıdır.
  Ekranda ikisi etiketleriyle ayrılır.
- **Talep araziyi aşamaz.** Talep formu, seçilen ildeki araziyle sınırlıdır; sulama isteyen ürünler yalnız sulu araziye
  sığar. Bir üründe ilde en az 3 üretici bildirmeden talep hesaba katılmaz; sonuç ekranı bunu açıkça yazar.
- **Oturum saklama.** Oturum varsayılan olarak `sessionStorage`'da tutulur ve sekme kapanınca silinir. Üretici "bu
  cihazda oturumum açık kalsın" derse `localStorage`'da tutulur; çıkışta ikisi de silinir. Belirteç URL'ye ya da günlüğe yazılmaz.
- **Kullanıcı metni HTML olarak basılmaz.** Duyurular ve ilçe adları düz metin olarak gösterilir; `innerHTML` kullanılmaz.
- **Tanınmayan değerler uygulamayı çökertmez.** Backend'den bilinmeyen bir `durum`, `oneri`, `karar` ya da `tur` değeri
  gelirse olduğu gibi gösterilir.
- **Kişisel veri gösterilmez.** Komisyon ve kurumlar üretici verisini yalnızca toplam olarak görür (komisyon en az 3,
  kurum en az 5 üretici). Üreticinin adı, telefonu, e-postası ve adresi hiçbir rolde gösterilmez.

## Belgeler

- [Uyumlu Ekim ana README](https://github.com/DogukanDursoy/uyumlu-ekim#readme): tanıtım, ekran görüntüleri, kaynakça
- [Sunum raporları](https://github.com/DogukanDursoy/uyumlu-ekim/blob/main/docs/raporlar/README.md): mimari, modeller, öngörüler, veri kaynakları, etki
- [Geliştirici kılavuzu](https://github.com/DogukanDursoy/uyumlu-ekim/blob/main/docs/GELISTIRICI.md): backend kurulumu ve API özeti
- [Entegrasyon kılavuzu](https://github.com/DogukanDursoy/uyumlu-ekim/blob/main/AGENTS.md): örnek cevaplar ve hata kodları
- [OpenAPI sözleşmesi](sema/openapi-v1.json)
