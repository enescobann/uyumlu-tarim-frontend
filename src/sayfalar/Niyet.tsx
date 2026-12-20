import { useEffect, useState, type FormEvent } from "react";
import { ApiHatasi, api, type NiyetSonucu } from "../api";
import { AYLAR, ayAdi, durumE, sayi, tarih } from "../bicim";
import { HataKutusu, Rozet, Yukleniyor, bag, useBelirtec, useVeri } from "../ortak";

export default function Niyet({ sorgu }: { sorgu: URLSearchParams }) {
  const [belirtec, setBelirtec] = useBelirtec("ue_ciftci");
  const [yeniKayit, setYeniKayit] = useState(false);

  if (!belirtec) return <Giris onGiris={(b, yeni) => (setYeniKayit(yeni), setBelirtec(b))} />;
  return (
    <Panel
      belirtec={belirtec}
      yeniKayit={yeniKayit}
      profilTamam={() => setYeniKayit(false)}
      cikis={() => {
        api.ciftciCikis(belirtec).catch(() => undefined);
        setBelirtec(null);
      }}
      oturumBitti={() => setBelirtec(null)}
      sorgu={sorgu}
    />
  );
}

function Giris({ onGiris }: { onGiris: (b: string, yeni: boolean) => void }) {
  const [telefon, setTelefon] = useState("");
  const [kod, setKod] = useState("");
  const [asama, setAsama] = useState<"telefon" | "kod">("telefon");
  const [gelistirmeKodu, setGelistirmeKodu] = useState<string | null>(null);
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [bekle, setBekle] = useState(false);

  const kodIste = async (e: FormEvent) => {
    e.preventDefault();
    setBekle(true);
    setHata(null);
    try {
      const c = await api.ciftciGiris(telefon);
      setGelistirmeKodu(c.gelistirme_kodu ?? null);
      if (c.gelistirme_kodu) setKod(c.gelistirme_kodu);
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
      onGiris(c.belirtec, c.yeni_kayit);
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };

  return (
    <section className="kart dar">
      <h1>Ekim niyetinizi bildirin</h1>
      <p>
        Ne ekmeyi düşündüğünüzü bildirin; ildeki ve ülkedeki yönelimi herkes görsün, aynı ürüne yığılma olmasın.
        Bildirim bağlayıcı değildir, istediğiniz zaman değiştirebilirsiniz. SMS ile de bildirebilirsiniz:{" "}
        <code>PATATES 20</code>.
      </p>
      <HataKutusu hata={hata} />
      {asama === "telefon" ? (
        <form onSubmit={kodIste} className="form">
          <label>
            Cep telefonu
            <input value={telefon} onChange={(e) => setTelefon(e.target.value)} inputMode="tel" placeholder="05xx xxx xx xx" required />
          </label>
          <button className="dugme" disabled={bekle}>
            Doğrulama kodu gönder
          </button>
        </form>
      ) : (
        <form onSubmit={dogrula} className="form">
          <label>
            Doğrulama kodu
            <input value={kod} onChange={(e) => setKod(e.target.value)} inputMode="numeric" autoComplete="one-time-code" required />
          </label>
          {gelistirmeKodu && <p className="bilgi">Geliştirme modu: SMS gönderilmedi, kod otomatik dolduruldu.</p>}
          <div className="dugmeler">
            <button type="button" className="dugme ikincil" onClick={() => setAsama("telefon")}>
              Geri
            </button>
            <button className="dugme" disabled={bekle}>
              Giriş yap
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function Panel({
  belirtec,
  yeniKayit,
  profilTamam,
  cikis,
  oturumBitti,
  sorgu,
}: {
  belirtec: string;
  yeniKayit: boolean;
  profilTamam: () => void;
  cikis: () => void;
  oturumBitti: () => void;
  sorgu: URLSearchParams;
}) {
  const profil = useVeri(() => api.profil(belirtec), [belirtec]);
  const iller = useVeri(() => api.iller(), []);
  const urunler = useVeri(() => api.urunler(), []);
  const niyetler = useVeri(() => api.niyetler(belirtec), [belirtec]);

  const [urun, setUrun] = useState(sorgu.get("urun") || "");
  const [dekar, setDekar] = useState(sorgu.get("dekar") || "");
  const [ay, setAy] = useState("");
  const [sonuc, setSonuc] = useState<NiyetSonucu | null>(null);
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [bekle, setBekle] = useState(false);

  const [pIl, setPIl] = useState("");
  const [pIlce, setPIlce] = useState("");
  const [onay, setOnay] = useState(true);

  const oturumHatasi = [profil.hata, niyetler.hata].find((h) => h?.durum === 401);
  useEffect(() => {
    if (oturumHatasi) oturumBitti();
  }, [oturumHatasi, oturumBitti]);
  if (oturumHatasi) return null;
  if (profil.yukleniyor && !profil.veri) return <Yukleniyor />;

  const profilEksik = yeniKayit || (profil.veri && !profil.veri.il);
  if (profilEksik) {
    const kaydet = async (e: FormEvent) => {
      e.preventDefault();
      setBekle(true);
      setHata(null);
      try {
        await api.profilGuncelle(belirtec, { il: pIl, ilce: pIlce || null, veri_paylasim_onayi: onay });
        profilTamam();
        profil.yenile();
      } catch (e) {
        setHata(e as ApiHatasi);
      } finally {
        setBekle(false);
      }
    };
    return (
      <section className="kart dar">
        <h1>Hoş geldiniz</h1>
        <p>Niyet bildirebilmek için ilinizi seçin. Şu an pilot il(ler) açık.</p>
        <HataKutusu hata={hata} />
        <form onSubmit={kaydet} className="form">
          <label>
            İl
            <select value={pIl} onChange={(e) => setPIl(e.target.value)} required>
              <option value="">Seçin</option>
              {iller.veri?.ogeler.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </label>
          <label>
            İlçe (isteğe bağlı)
            <input value={pIlce} onChange={(e) => setPIlce(e.target.value)} />
          </label>
          <label className="onay">
            <input type="checkbox" checked={onay} onChange={(e) => setOnay(e.target.checked)} />
            Bildirimlerimin anonim ve toplu olarak il komitesi ve kurumlarla paylaşılmasını kabul ediyorum.
          </label>
          <button className="dugme" disabled={bekle}>
            Kaydet
          </button>
        </form>
      </section>
    );
  }

  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    setBekle(true);
    setHata(null);
    setSonuc(null);
    try {
      const c = await api.niyetEkle(belirtec, {
        urun,
        dekar: Number(dekar.replace(",", ".")),
        ekim_ayi: ay ? Number(ay) : null,
      });
      setSonuc(c);
      niyetler.yenile();
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };
  const vazgec = async (id: number) => {
    try {
      await api.niyetVazgec(belirtec, id);
      niyetler.yenile();
    } catch (e) {
      setHata(e as ApiHatasi);
    }
  };
  const urunAdi = (k: string) => urunler.veri?.ogeler.find((u) => u.kod === k)?.ad ?? k;
  const g = sonuc?.tahmin.gosterge;

  return (
    <>
      <div className="baslik-satiri">
        <h1>Niyetlerim</h1>
        <span className="sessiz">
          {profil.veri?.il}
          {profil.veri?.ilce ? ` / ${profil.veri.ilce}` : ""} ·{" "}
          <button className="metin-dugme" onClick={cikis}>
            Çıkış
          </button>
        </span>
      </div>

      <div className="iki-sutun">
        <section className="kart">
          <h2>Yeni niyet</h2>
          <HataKutusu hata={hata} />
          <form onSubmit={gonder} className="form">
            <label>
              Ürün
              <select value={urun} onChange={(e) => setUrun(e.target.value)} required>
                <option value="">Seçin</option>
                {urunler.veri?.ogeler.map((u) => (
                  <option key={u.kod} value={u.kod}>
                    {u.ad}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Alan (dekar)
              <input value={dekar} onChange={(e) => setDekar(e.target.value)} inputMode="decimal" required />
            </label>
            <label>
              Ekim ayı (isteğe bağlı)
              <select value={ay} onChange={(e) => setAy(e.target.value)}>
                <option value="">Bilmiyorum</option>
                {AYLAR.map((a, i) => (
                  <option key={a} value={i + 1}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <button className="dugme" disabled={bekle}>
              Bildir
            </button>
          </form>
        </section>

        <section className="kart">
          <h2>Bildirimin etkisi</h2>
          {!sonuc && <p className="sessiz">Bildirim yaptığınızda ildeki güncel durum burada görünür.</p>}
          {sonuc && g && (
            <>
              <p>
                <strong>{urunAdi(sonuc.niyet.urun)}</strong>, {sayi(sonuc.niyet.dekar)} da{" "}
                {sonuc.yeni ? "kaydedildi" : "güncellendi"}.
              </p>
              <p>
                İlde durum: <Rozet sinif={durumE(g.durum).sinif}>{durumE(g.durum).ad}</Rozet>
              </p>
              <p>{g.aciklama}</p>
              {sonuc.tahmin.fiyat_tl_kg && (
                <p>
                  Hal fiyatı beklentisi: {sayi(sonuc.tahmin.fiyat_tl_kg.alt, 1)} – {sayi(sonuc.tahmin.fiyat_tl_kg.ust, 1)} TL/kg
                </p>
              )}
              <a className="dugme ikincil kucuk" href={bag("/", { il: sonuc.niyet.il })}>
                Güncel uygunluk listesini gör
              </a>
            </>
          )}
        </section>
      </div>

      <section className="kart">
        <h2>Bu sezonki bildirimlerim</h2>
        {niyetler.yukleniyor && !niyetler.veri && <Yukleniyor />}
        {niyetler.veri?.ogeler.length === 0 && <p className="sessiz">Henüz niyet bildirmediniz.</p>}
        <table className="tablo">
          <tbody>
            {niyetler.veri?.ogeler.map((n) => (
              <tr key={n.id} className={n.durum !== "aktif" ? "soluk" : ""}>
                <td>
                  <strong>{urunAdi(n.urun)}</strong>
                </td>
                <td>{sayi(n.dekar)} da</td>
                <td>{n.ekim_ayi ? ayAdi(n.ekim_ayi) : "—"}</td>
                <td className="sessiz">{n.kanal === "sms" ? "SMS" : "uygulama"} · {tarih(n.guncelleme)}</td>
                <td>
                  {n.durum === "aktif" ? (
                    <button className="metin-dugme" onClick={() => vazgec(n.id)}>
                      Vazgeç
                    </button>
                  ) : (
                    <span className="sessiz">vazgeçildi</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
