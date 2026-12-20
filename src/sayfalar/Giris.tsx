// Giriş: hesap türü seçilir, her tür kendi yöntemiyle girer; site hesap türüne göre ilgili panele yönlenir.
import { useState, type FormEvent, type ReactNode } from "react";
import { ApiHatasi, api, type OturumCevabi } from "../api";
import { useOturum, type Rol } from "../oturum";
import { HataKutusu, Simge } from "../ortak";

// Demo hesap bilgileri yalnızca yerelde ya da demo yayınında (VITE_DEMO_IPUCLARI=1) gösterilir.
const DEMO_IPUCLARI = import.meta.env.DEV || import.meta.env.VITE_DEMO_IPUCLARI === "1";

const TURLER: { rol: Rol; ad: string; aciklama: string; simge: ReactNode }[] = [
  { rol: "uretici", ad: "Üretici (çiftçi)", aciklama: "Cep telefonunuzla girin. Ne ekeceğinize karar verin, ekim talebi gönderin.", simge: Simge.arazi },
  { rol: "komisyon", ad: "İl komisyonu", aciklama: "Kullanıcı adı ve şifreyle girin. İldeki ekim talebini izleyin, teşvik önerileri alın.", simge: Simge.grafik },
  { rol: "kurumsal", ad: "Kurumsal / ticari", aciklama: "API anahtarıyla girin. Ulusal üretim tahmini ve arz verileri.", simge: Simge.cubuk },
];

export default function Giris() {
  const [rol, setRol] = useState<Rol | null>(null);
  return (
    <div className="giris-sayfasi">
      <section className="panel giris-tanitim">
        <div className="panel-govde">
          <h2>Uyumlu Ekim'e hoş geldiniz</h2>
          <p>
            Bu portal, çiftçilerin ekimden önce ne ekeceklerini bildirmesini ve herkesin aynı ürüne yığılmasını önlemeyi
            amaçlar. Amaç gıda arzını dengelemek: her ürün en verimli yetiştiği yerde, ülkenin ihtiyacı kadar üretilsin. Her ürün
            için bölgenizin toprak-iklim verimine, ülkenin ihtiyacına, ildeki ekim dengesine ve su tüketimine göre hesaplanmış bir{" "}
            <strong>uygunluk puanı</strong> (100 üzerinden) gösterilir. Bildirilen talepler puanı canlı olarak
            günceller.
          </p>
        </div>
      </section>
      <h2 className="bolum-basligi">Hesap türünüzü seçin</h2>
      <div className="hesap-turleri">
        {TURLER.map((t) => (
          <button key={t.rol} className={`hesap-turu ${rol === t.rol ? "secili" : ""}`} onClick={() => setRol(t.rol)} aria-pressed={rol === t.rol}>
            <span className="hesap-simge">{t.simge}</span>
            <span className="hesap-ad">{t.ad}</span>
            <span className="hesap-aciklama">{t.aciklama}</span>
          </button>
        ))}
      </div>
      {rol === "uretici" && <UreticiGirisi />}
      {rol === "komisyon" && <KomisyonGirisi />}
      {rol === "kurumsal" && <KurumsalGiris />}
    </div>
  );
}

function karsilamaMetni(c: OturumCevabi): string | undefined {
  if (c.yeni_kayit && c.parsel_sayisi === 0) return undefined;
  const parca = [`${c.parsel_sayisi} arazi`, c.niyet_sayisi ? `${c.niyet_sayisi} ekim talebi` : null].filter(Boolean).join(" ve ");
  return `Tekrar hoş geldiniz${c.ad_soyad ? `, ${c.ad_soyad}` : ""}. Hesabınız bulundu: ${parca} kayıtlı.`;
}

function UreticiGirisi() {
  const { ac } = useOturum();
  const [yontem, setYontem] = useState<"telefon" | "eposta">("telefon");
  const [anahtar, setAnahtar] = useState("");
  const [kod, setKod] = useState("");
  const [asama, setAsama] = useState<"anahtar" | "kod">("anahtar");
  const [gelistirme, setGelistirme] = useState(false);
  const [mesaj, setMesaj] = useState("");
  const [kalici, setKalici] = useState(true);
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [bekle, setBekle] = useState(false);

  const kodIste = async (e: FormEvent) => {
    e.preventDefault();
    setBekle(true);
    setHata(null);
    setGelistirme(false);
    try {
      const c = yontem === "telefon" ? await api.ciftciGiris(anahtar) : await api.ciftciGirisEposta(anahtar);
      setMesaj(c.mesaj);
      if (c.gelistirme_kodu) {
        setKod(c.gelistirme_kodu);
        setGelistirme(true);
      } else setKod("");
      setAsama("kod");
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };
  const dogrula = async (e: FormEvent) => {
    e.preventDefault();
    setBekle(true);
    setHata(null);
    try {
      const c = yontem === "telefon" ? await api.ciftciDogrula(anahtar, kod) : await api.ciftciDogrulaEposta(anahtar, kod);
      ac({ rol: "uretici", belirtec: c.belirtec, yeniKayit: c.yeni_kayit, kalici, karsilama: karsilamaMetni(c) });
      if (c.yeni_kayit) window.location.hash = "#/bilgilerim";
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };
  const yontemSec = (y: "telefon" | "eposta") => (setYontem(y), setAnahtar(""), setAsama("anahtar"), setHata(null));
  return (
    <section className="panel giris-formu">
      <header className="panel-baslik">
        <h2>Üretici girişi</h2>
      </header>
      <div className="panel-govde">
        <div className="secici giris-yontemi" role="radiogroup" aria-label="Giriş yöntemi">
          <button type="button" role="radio" aria-checked={yontem === "telefon"} className={yontem === "telefon" ? "secili" : ""} onClick={() => yontemSec("telefon")}>
            📱 Telefon
          </button>
          <button type="button" role="radio" aria-checked={yontem === "eposta"} className={yontem === "eposta" ? "secili" : ""} onClick={() => yontemSec("eposta")}>
            ✉ E-posta
          </button>
        </div>
        <HataKutusu hata={hata} />
        {asama === "anahtar" ? (
          <form onSubmit={kodIste} className="form buyuk-form">
            {yontem === "telefon" ? (
              <label>
                Cep telefonu numaranız
                <input value={anahtar} onChange={(e) => setAnahtar(e.target.value)} inputMode="tel" placeholder="05xx xxx xx xx" autoComplete="tel" required />
              </label>
            ) : (
              <label>
                E-posta adresiniz
                <input value={anahtar} onChange={(e) => setAnahtar(e.target.value)} type="email" placeholder="ornek@eposta.com" autoComplete="email" required />
              </label>
            )}
            <p className="yardim">
              {yontem === "telefon"
                ? "Numaranıza 6 haneli bir doğrulama kodu gönderilir. Şifre gerekmez. Aynı numarayla her girişte kendi hesabınıza girersiniz; ilk girişte hesabınız açılır."
                : "Bilgilerim sayfasında doğruladığınız e-postayla girebilirsiniz. Hesabınız telefon numaranıza bağlıdır; e-posta ikinci bir giriş yoludur."}
            </p>
            <label className="onay-kutusu">
              <input type="checkbox" checked={kalici} onChange={(e) => setKalici(e.target.checked)} />
              <span>Bu cihazda oturumum açık kalsın (ortak kullanılan cihazlarda işaretlemeyin)</span>
            </label>
            <button className="dugme buyuk" disabled={bekle}>
              Kod gönder
            </button>
          </form>
        ) : (
          <form onSubmit={dogrula} className="form buyuk-form">
            <p className="sessiz">{mesaj}</p>
            <label>
              {yontem === "telefon" ? "Telefonunuza gelen kod" : "E-postanıza gelen kod"}
              <input value={kod} onChange={(e) => setKod(e.target.value)} inputMode="numeric" autoComplete="one-time-code" required />
            </label>
            {gelistirme && (
              <p className="bilgi">Deneme sürümü: {yontem === "telefon" ? "SMS" : "e-posta"} gönderilmedi, kod kendiliğinden yazıldı.</p>
            )}
            <div className="dugmeler">
              <button type="button" className="dugme ikincil buyuk" onClick={() => setAsama("anahtar")}>
                Geri
              </button>
              <button className="dugme buyuk" disabled={bekle}>
                Giriş yap
              </button>
            </div>
          </form>
        )}
        <p className="yardim">
          Akıllı telefonunuz yoksa SMS ile de talep bildirebilirsiniz: ürün adını ve dönümü yazıp gönderin, örneğin{" "}
          <code>PATATES 20</code>.
        </p>
      </div>
    </section>
  );
}

function KomisyonGirisi() {
  const { ac } = useOturum();
  const [ad, setAd] = useState("");
  const [sifre, setSifre] = useState("");
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [bekle, setBekle] = useState(false);
  const gir = async (e: FormEvent) => {
    e.preventDefault();
    setBekle(true);
    setHata(null);
    try {
      const c = await api.komiteGiris(ad, sifre);
      ac({ rol: "komisyon", belirtec: c.belirtec, il: c.il, kurum: c.kurum });
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };
  return (
    <section className="panel giris-formu">
      <header className="panel-baslik">
        <h2>İl komisyonu girişi</h2>
      </header>
      <div className="panel-govde">
        <HataKutusu hata={hata} />
        <form onSubmit={gir} className="form">
          <label>
            Kullanıcı adı
            <input value={ad} onChange={(e) => setAd(e.target.value)} autoComplete="username" required />
          </label>
          <label>
            Şifre
            <input type="password" value={sifre} onChange={(e) => setSifre(e.target.value)} autoComplete="current-password" required />
          </label>
          <button className="dugme" disabled={bekle}>
            Giriş yap
          </button>
        </form>
        {DEMO_IPUCLARI && (
          <p className="bilgi">
            Yerel demo hesabı: <code>burdur-demo</code> / <code>burdur-demo-sifre</code>{" "}
            <button className="metin-dugme" onClick={() => (setAd("burdur-demo"), setSifre("burdur-demo-sifre"))}>
              doldur
            </button>
          </p>
        )}
      </div>
    </section>
  );
}

function KurumsalGiris() {
  const { ac } = useOturum();
  const [anahtar, setAnahtar] = useState("");
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [bekle, setBekle] = useState(false);
  const gir = async (e: FormEvent) => {
    e.preventDefault();
    setBekle(true);
    setHata(null);
    try {
      const k = await api.kullanim(anahtar); // anahtarı doğrular
      ac({ rol: "kurumsal", anahtar, kurum: k.musteri });
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };
  return (
    <section className="panel giris-formu">
      <header className="panel-baslik">
        <h2>Kurumsal giriş</h2>
      </header>
      <div className="panel-govde">
        <HataKutusu hata={hata} />
        <form onSubmit={gir} className="form">
          <label>
            API anahtarı
            <input type="password" value={anahtar} onChange={(e) => setAnahtar(e.target.value)} autoComplete="off" required />
          </label>
          <button className="dugme" disabled={bekle}>
            Giriş yap
          </button>
        </form>
        {DEMO_IPUCLARI && (
          <p className="bilgi">
            <button className="metin-dugme" onClick={() => setAnahtar("ue_demo_anahtar_yalnizca_yerel")}>
              Yerel demo anahtarını doldur
            </button>
          </p>
        )}
      </div>
    </section>
  );
}
