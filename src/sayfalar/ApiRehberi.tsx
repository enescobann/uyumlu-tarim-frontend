// Kurumsal müşteriler için API rehberi: anahtarın nasıl kullanılacağı, uç noktalar, örnek kod, sınırlar, hata biçimi.
import { useState } from "react";
import { ApiHatasi, api } from "../api";
import { sayi } from "../bicim";
import { HataKutusu, Panel } from "../ortak";

const TABAN = `${window.location.origin}/v1`;

interface UcNokta {
  yol: string;
  parametreler: string;
  aciklama: string;
  donen: string;
  anahtar: boolean;
}

const TICARI: UcNokta[] = [
  {
    yol: "/ticari/uretim-gorunumu",
    parametreler: "urun",
    aciklama: "Gelecek sezonun ulusal üretim tahmini, niyetlerle güncellenmiş üretim, fiyat aralığı, bölge dağılımı.",
    donen: "uretim_t {alt, orta, ust} (ton), alan_ha, verim_t_ha, onceki_yil_t, niyet_duzeltmeli_uretim_t, niyet_kapsami, fiyat_tl_kg, esneklik, yontem, geriye_donuk_hata, bolgeler[]",
    anahtar: true,
  },
  {
    yol: "/ticari/arz-tahmini",
    parametreler: "urun, il (isteğe bağlı)",
    aciklama: "İl bazında bu sezon tahmini ekim alanı ve beklenen üretim. il verilmezse tüm iller.",
    donen: "ogeler[]: il, durum (az / dengede / kalabalik), guven, il_katilimi, oran, tahmini_dekar, beklenen_uretim_ton {alt, orta, ust}",
    anahtar: true,
  },
  {
    yol: "/ticari/fiyat-gorunumu",
    parametreler: "il, urun",
    aciklama: "Beklenen üretici fiyatı aralığı (TL/kg), yöntemin açıklaması ve ilin kalabalık göstergesi.",
    donen: "fiyat_tl_kg {alt, orta, ust}, yontem, aciklama, gosterge {durum, oran, tahmini_dekar, …}",
    anahtar: true,
  },
  {
    yol: "/ticari/ekim-takvimi",
    parametreler: "il, urun",
    aciklama: "Niyet bildirilen alanın ekim aylarına dağılımı: hasadın ne zaman piyasaya geleceğini planlamak için.",
    donen: "aylara_gore_pay {ay: pay}, diger_pay",
    anahtar: true,
  },
  {
    yol: "/ticari/gerceklesen-verim",
    parametreler: "urun, il (isteğe bağlı)",
    aciklama: "Paylaşım onayı veren üreticilerin geçmiş sezon hasat kayıtlarından ortalama verim ve satış fiyatı.",
    donen: "ogeler[]: il, sezon, ciftci_sayisi, ortalama_verim_kg_da, ortalama_satis_fiyati_tl_kg",
    anahtar: true,
  },
  {
    yol: "/ticari/kullanim",
    parametreler: "—",
    aciklama: "Bugünkü ve son 30 günlük çağrı sayınız, planınız, uç noktalara göre dağılım (faturalama).",
    donen: "musteri, plan, gunluk_limit, bugun, son_30_gun, uc_noktalara_gore",
    anahtar: true,
  },
];

const ACIK: UcNokta[] = [
  { yol: "/urunler", parametreler: "—", aciklama: "Ürün kodları ve adları (urun parametresine bu kodlar yazılır).", donen: "ogeler[]: kod, ad", anahtar: false },
  { yol: "/iller", parametreler: "—", aciklama: "Verisi olan iller.", donen: "ogeler[]: il adı", anahtar: false },
  { yol: "/uygunluk", parametreler: "il, profil (dengeli / su / ekonomi), arazi (sulu / kuru)", aciklama: "İldeki ürünlerin uygunluk puanı (0–100): toprak-iklim verimi, ülkenin ihtiyacı, ildeki denge, su tasarrufu.", donen: "ogeler[]: urun, katsayi, karar, bilesenler, sulama_gerekir, kalabalik, uyari_ayrintilari …", anahtar: false },
  { yol: "/uygunluk/egri", parametreler: "il, urun, profil", aciklama: "Doygunluk eğrisi: ülke genelinde ekim alanı %70–130 olursa katsayı ve fiyat.", donen: "noktalar[]: oran, katsayi, fiyat_tl_kg", anahtar: false },
  { yol: "/gosterge", parametreler: "il, urun", aciklama: "İlde bu ürünün kalabalık göstergesi.", donen: "durum, oran, tahmini_dekar, baz_dekar, guven", anahtar: false },
  { yol: "/bolge", parametreler: "il", aciklama: "İlin bölgesi, aylık iklim (yağış, sıcaklık), tarım alanı, ürün verimleri.", donen: "bolge, iklim, tarim_alani, urunler[]", anahtar: false },
];

const HATALAR: [number, string, string][] = [
  [401, "api_anahtari_gecersiz", "X-Api-Anahtari başlığı yok ya da anahtar geçersiz."],
  [403, "hesap_pasif", "Müşteri hesabı pasifleştirilmiş."],
  [404, "urun_bilinmiyor", "urun parametresi /v1/urunler listesinde yok."],
  [422, "dogrulama_hatasi", "Eksik ya da hatalı parametre; alanlar listesi hangi alanın hatalı olduğunu söyler."],
  [429, "gunluk_limit_doldu", "Planınızın günlük çağrı sınırı doldu (gece yarısı sıfırlanır)."],
  [429, "cok_fazla_hatali_anahtar", "Aynı adresten çok sayıda hatalı anahtar denemesi; bir saat bekleyin."],
];

const ornekCurl = `export UE_API_ANAHTARI="…anahtarınız…"

curl -s "${TABAN}/ticari/uretim-gorunumu?urun=patates" \\
  -H "X-Api-Anahtari: $UE_API_ANAHTARI"

curl -s "${TABAN}/ticari/arz-tahmini?urun=domates&il=Antalya" \\
  -H "X-Api-Anahtari: $UE_API_ANAHTARI"`;

const ornekPython = `import os
import requests

TABAN = "${TABAN}"
BASLIK = {"X-Api-Anahtari": os.environ["UE_API_ANAHTARI"]}

def tum_sayfalar(yol, **parametreler):
    """Sayfalı uç noktalar: 'sonraki' boşalana kadar imlec ile devam et."""
    imlec = None
    while True:
        p = dict(parametreler, imlec=imlec) if imlec else parametreler
        r = requests.get(f"{TABAN}{yol}", params=p, headers=BASLIK, timeout=30)
        if r.status_code == 429:
            raise RuntimeError(r.json()["hata"]["mesaj"])
        r.raise_for_status()
        govde = r.json()
        yield from govde["ogeler"]
        imlec = govde["sonraki"]
        if not imlec:
            return

ulusal = requests.get(f"{TABAN}/ticari/uretim-gorunumu", params={"urun": "patates"},
                      headers=BASLIK, timeout=30).json()
print(ulusal["uretim_t"], ulusal["niyet_duzeltmeli_uretim_t"])

for satir in tum_sayfalar("/ticari/arz-tahmini", urun="patates"):
    print(satir["il"], satir["durum"], satir["beklenen_uretim_ton"]["orta"])`;

const ornekJs = `// Node 18+ ya da kendi sunucunuz (anahtarı tarayıcı koduna koymayın)
const TABAN = "${TABAN}";
const cevap = await fetch(\`\${TABAN}/ticari/gerceklesen-verim?urun=karpuz\`, {
  headers: { "X-Api-Anahtari": process.env.UE_API_ANAHTARI },
});
if (!cevap.ok) {
  const { hata } = await cevap.json();
  throw new Error(\`\${cevap.status} \${hata.kod}: \${hata.mesaj}\`);
}
const { ogeler } = await cevap.json();
console.table(ogeler);`;

const ornekCevap = `{
  "urun": "patates", "ad": "Patates", "sezon": 2027,
  "uretim_t": { "alt": 5395113, "orta": 6797063, "ust": 8163408 },
  "alan_ha": 182837, "verim_t_ha": 37.18,
  "onceki_yil_t": 6200000, "onceki_yil_kaynagi": "TÜİK 2026 2. tahmin",
  "niyet_duzeltmeli_uretim_t": 8504988, "niyet_kapsami": 1.0,   // demo verisiyle
  "fiyat_tl_kg": { "alt": 2.59, "orta": 4.71, "ust": 9.26 },
  "esneklik": -3.42,
  "yontem": "Birleşik alan modeli (ridge, 1996–) × 10 yıllık verim trendi; …",
  "geriye_donuk_hata": "ekim anı ulusal üretim hatası ort. %10,2 (2019–2025); TÜİK 1. tahmini %7,1",
  "bolgeler": [ { "bolge_kodu": "TR72", "bolge": "Kayseri, Sivas, Yozgat", "uretim_payi": 0.2302,
                  "verim_kg_da": 4108, "goreli_verim": 1.187, "kurak_yil_kaybi": 0.007 }, … ]
}`;

const hataOrnegi = `HTTP/1.1 401
{ "hata": { "kod": "api_anahtari_gecersiz", "mesaj": "Geçerli bir X-Api-Anahtari gerekli" } }

HTTP/1.1 422
{ "hata": { "kod": "dogrulama_hatasi", "mesaj": "Gönderilen bilgilerde hata var",
            "alanlar": [ { "alan": "urun", "konum": "query", "kod": "missing", "mesaj": "Bu alan zorunlu" } ] } }`;

function Kod({ metin, baslik }: { metin: string; baslik?: string }) {
  const [kopyalandi, setKopyalandi] = useState(false);
  return (
    <div>
      <div className="kart-baslik" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {baslik ? <strong>{baslik}</strong> : <span />}
        <button
          className="metin-dugme"
          onClick={() =>
            navigator.clipboard?.writeText(metin).then(() => {
              setKopyalandi(true);
              setTimeout(() => setKopyalandi(false), 1500);
            })
          }
        >
          {kopyalandi ? "kopyalandı" : "kopyala"}
        </button>
      </div>
      <pre className="kod">{metin}</pre>
    </div>
  );
}

function UcNoktaTablosu({ liste }: { liste: UcNokta[] }) {
  return (
    <div className="tablo-sar">
      <table className="tablo">
        <thead>
          <tr>
            <th>Uç nokta</th>
            <th>Parametreler</th>
            <th>Ne verir</th>
            <th>Dönen alanlar</th>
          </tr>
        </thead>
        <tbody>
          {liste.map((u) => (
            <tr key={u.yol}>
              <td data-etiket="Uç nokta">
                <span className="yontem-rozet">GET</span>
                <span className="uc-nokta">/v1{u.yol}</span>
              </td>
              <td data-etiket="Parametreler">{u.parametreler}</td>
              <td data-etiket="Ne verir">{u.aciklama}</td>
              <td data-etiket="Dönen alanlar" className="kucuk-yazi">{u.donen}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ApiRehberi({ anahtar }: { anahtar: string }) {
  const [goster, setGoster] = useState(false);
  const [deneme, setDeneme] = useState<{ ms: number; govde: string } | null>(null);
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [sekme, setSekme] = useState<"curl" | "python" | "js">("curl");
  const maskeli = anahtar.length > 10 ? `${anahtar.slice(0, 6)}${"•".repeat(Math.min(24, anahtar.length - 10))}${anahtar.slice(-4)}` : "••••";

  const dene = async () => {
    setHata(null);
    const t0 = performance.now();
    try {
      const g = await api.uretimGorunumu({ anahtar }, "patates");
      const kisa = { ...g, bolgeler: [...g.bolgeler.slice(0, 2), `… ${g.bolgeler.length - 2} bölge daha`] };
      setDeneme({ ms: Math.round(performance.now() - t0), govde: JSON.stringify(kisa, null, 2) });
    } catch (e) {
      setHata(e as ApiHatasi);
    }
  };

  return (
    <>
      <div className="sayfa-ust">
        <div>
          <h2>API rehberi</h2>
          <p>
            Bu paneldeki tüm veriler REST API ile de alınabilir: kendi planlama, satın alma ya da stok sisteminize bağlayın. Cevaplar JSON,
            karakter kodlaması UTF-8, tüm istekler <code className="satir-ici">GET</code>.
          </p>
        </div>
      </div>

      <div className="iki-sutun">
        <Panel baslik="1. Kimlik doğrulama">
          <p>
            Her isteğe <code className="satir-ici">X-Api-Anahtari</code> başlığını ekleyin. Anahtar sorgu dizgisine (URL'ye) yazılmaz; başlıkta
            olmayan istek <strong>401</strong> döner.
          </p>
          <div className="anahtar-deger">
            <div>
              <dt>Taban adres</dt>
              <dd>
                <code className="satir-ici">{TABAN}</code>
              </dd>
            </div>
            <div>
              <dt>Anahtarınız</dt>
              <dd>
                <code className="satir-ici">{goster ? anahtar : maskeli}</code>{" "}
                <button className="metin-dugme" onClick={() => setGoster(!goster)}>
                  {goster ? "gizle" : "göster"}
                </button>{" "}
                <button className="metin-dugme" onClick={() => navigator.clipboard?.writeText(anahtar)}>
                  kopyala
                </button>
              </dd>
            </div>
          </div>
          <ul className="sade-liste">
            <li>Anahtarı yalnız sunucu tarafında (ortam değişkeni, gizli kasa) saklayın; tarayıcı koduna, mobil uygulamaya ya da depoya koymayın.</li>
            <li>Sunucu anahtarı yalnız özet (hash) olarak tutar: kaybederseniz yenisi üretilir, eskisi pasifleştirilir.</li>
            <li>Sızdığından şüphelenirseniz hemen bildirin; anahtar tek işlemle kapatılır.</li>
          </ul>
        </Panel>
        <Panel baslik="2. Sınırlar ve kurallar">
          <div className="anahtar-deger">
            <div>
              <dt>Günlük çağrı</dt>
              <dd>deneme {sayi(100)} · standart {sayi(1000)} · kurumsal {sayi(10000)} (her çağrı sayılır, “Kullanım” dahil)</dd>
            </div>
            <div>
              <dt>Anonimlik</dt>
              <dd>Bir il ve üründe en az 5 üretici yoksa sayılar verilmez; o il listede yer almaz. Kişisel bilgi (ad, telefon, adres) hiçbir uç noktada yoktur.</dd>
            </div>
            <div>
              <dt>Sayfalama</dt>
              <dd>
                Liste dönen uç noktalar <code className="satir-ici">{"{ ogeler: [...], sonraki }"}</code> zarfıyla döner. Ticari listeler bugün tek
                sayfadır (<code className="satir-ici">sonraki</code> boş); dolu gelirse aynı isteği <code className="satir-ici">imlec=sonraki</code> ile tekrarlayın.
              </dd>
            </div>
            <div>
              <dt>Birimler</dt>
              <dd>Alan dekar (1 da = 1 dönüm = 1.000 m²) ya da hektar (_ha); üretim ton; fiyat TL/kg (ulusal fiyat 2025 TL'si ile).</dd>
            </div>
            <div>
              <dt>Güncellik</dt>
              <dd>Niyetler geldikçe tahminler anında değişir; herkese açık uç noktalar 60 sn önbelleklenebilir.</dd>
            </div>
          </div>
        </Panel>
      </div>

      <Panel baslik="3. Ticari uç noktalar (anahtar gerekir)">
        <UcNoktaTablosu liste={TICARI} />
      </Panel>
      <Panel baslik="Herkese açık uç noktalar (anahtar gerekmez)" aciklama="Ürün kodları ve il adları için önce bunları çağırın.">
        <UcNoktaTablosu liste={ACIK} />
      </Panel>

      <Panel
        baslik="4. Örnek kod"
        sag={
          <div className="secici" role="group" aria-label="Dil">
            {(
              [
                ["curl", "curl"],
                ["python", "Python"],
                ["js", "JavaScript"],
              ] as const
            ).map(([k, ad]) => (
              <button key={k} className={sekme === k ? "secili" : ""} onClick={() => setSekme(k)}>
                {ad}
              </button>
            ))}
          </div>
        }
      >
        <Kod metin={sekme === "curl" ? ornekCurl : sekme === "python" ? ornekPython : ornekJs} />
      </Panel>

      <div className="iki-sutun">
        <Panel baslik="Örnek cevap: /ticari/uretim-gorunumu?urun=patates">
          <Kod metin={ornekCevap} />
        </Panel>
        <Panel baslik="5. Hata biçimi">
          <p>Tüm hatalar aynı zarfla döner; programınız <code className="satir-ici">hata.kod</code> alanına göre karar versin, Türkçe ileti ekranda gösterilebilir.</p>
          <Kod metin={hataOrnegi} />
          <table className="tablo sade">
            <tbody>
              {HATALAR.map(([durum, kod, ne]) => (
                <tr key={kod}>
                  <td>{durum}</td>
                  <td>
                    <code className="satir-ici">{kod}</code>
                  </td>
                  <td className="kucuk-yazi">{ne}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>

      <Panel
        baslik="Canlı dene"
        aciklama="Anahtarınızla /ticari/uretim-gorunumu?urun=patates çağrılır (günlük sınırınızdan 1 çağrı düşer)."
        sag={
          <button className="dugme kucuk" onClick={dene}>
            Çağrıyı gönder
          </button>
        }
      >
        <HataKutusu hata={hata} />
        {deneme && (
          <>
            <p className="kucuk-yazi">200 OK · {sayi(deneme.ms)} ms</p>
            <pre className="kod">{deneme.govde}</pre>
          </>
        )}
      </Panel>

      <Panel baslik="Makine tarafından okunabilir şema">
        <p>
          Tüm uç noktaların parametre ve alan tanımları OpenAPI 3 biçiminde:{" "}
          <a href="/openapi-v1.json" download>
            openapi-v1.json
          </a>
          . Bu dosyadan istemci kodu üretebilirsiniz (ör. <code className="satir-ici">openapi-generator</code>,{" "}
          <code className="satir-ici">openapi-typescript</code>). API sürümlüdür: <code className="satir-ici">/v1</code> altında alan kaldırılmaz, yalnız
          eklenir.
        </p>
      </Panel>
    </>
  );
}
