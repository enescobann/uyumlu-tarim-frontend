// Giriş: hesap türü seçilir, her tür kendi yöntemiyle girer; site hesap türüne göre ilgili panele yönlenir.
import { useState, type FormEvent, type ReactNode } from "react";
import { ApiHatasi, api } from "../api";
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
            amaçlar. Her ürün için bölgenizin iklimine, beklenen fiyata, maliyete ve su ihtiyacına göre hesaplanmış bir{" "}
            <strong>uygunluk katsayısı</strong> (100 üzerinden) gösterilir. Bildirilen talepler katsayıyı canlı olarak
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

function UreticiGirisi() {
  const { ac } = useOturum();
  const [telefon, setTelefon] = useState("");
  const [kod, setKod] = useState("");
  const [asama, setAsama] = useState<"telefon" | "kod">("telefon");
  const [gelistirme, setGelistirme] = useState(false);
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [bekle, setBekle] = useState(false);

  const kodIste = async (e: FormEvent) => {
    e.preventDefault();
    setBekle(true);
    setHata(null);
    try {
      const c = await api.ciftciGiris(telefon);
      if (c.gelistirme_kodu) {
        setKod(c.gelistirme_kodu);
        setGelistirme(true);
      }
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
      const c = await api.ciftciDogrula(telefon, kod);
      ac({ rol: "uretici", belirtec: c.belirtec, yeniKayit: c.yeni_kayit });
      if (c.yeni_kayit) window.location.hash = "#/bilgilerim";
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };
  return (
    <section className="panel giris-formu">
      <header className="panel-baslik">
        <h2>Üretici girişi</h2>
      </header>
      <div className="panel-govde">
        <HataKutusu hata={hata} />
        {asama === "telefon" ? (
          <form onSubmit={kodIste} className="form buyuk-form">
            <label>
              Cep telefonu numaranız
              <input value={telefon} onChange={(e) => setTelefon(e.target.value)} inputMode="tel" placeholder="05xx xxx xx xx" autoComplete="tel" required />
            </label>
            <p className="yardim">Numaranıza 6 haneli bir doğrulama kodu gönderilecek. Şifre gerekmez.</p>
            <button className="dugme buyuk" disabled={bekle}>
              Kod gönder
            </button>
          </form>
        ) : (
          <form onSubmit={dogrula} className="form buyuk-form">
            <label>
              Telefonunuza gelen kod
              <input value={kod} onChange={(e) => setKod(e.target.value)} inputMode="numeric" autoComplete="one-time-code" required />
            </label>
            {gelistirme && <p className="bilgi">Deneme sürümü: SMS gönderilmedi, kod kendiliğinden yazıldı.</p>}
            <div className="dugmeler">
              <button type="button" className="dugme ikincil buyuk" onClick={() => setAsama("telefon")}>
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
