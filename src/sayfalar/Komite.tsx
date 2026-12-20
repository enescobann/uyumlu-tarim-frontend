import { useEffect, useState, type FormEvent } from "react";
import { ApiHatasi, api, type DuyuruGirdisi, type TesvikOnerisi } from "../api";
import { ayAdi, duyuruE, durumE, guvenE, isaretliYuzde, oneriE, sayi, tarih, yuzde } from "../bicim";
import { CizgiGrafik, HataKutusu, Kutucuk, Rozet, YatayCubuklar, Yukleniyor, useBelirtec, useVeri } from "../ortak";

export default function Komite() {
  const [belirtec, setBelirtec] = useBelirtec("ue_komite");
  if (!belirtec) return <Giris onGiris={setBelirtec} />;
  return (
    <Panel
      belirtec={belirtec}
      cikis={() => {
        api.komiteCikis(belirtec).catch(() => undefined);
        setBelirtec(null);
      }}
      oturumBitti={() => setBelirtec(null)}
    />
  );
}

function Giris({ onGiris }: { onGiris: (b: string) => void }) {
  const [ad, setAd] = useState("");
  const [sifre, setSifre] = useState("");
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [bekle, setBekle] = useState(false);
  const gir = async (e: FormEvent) => {
    e.preventDefault();
    setBekle(true);
    setHata(null);
    try {
      onGiris((await api.komiteGiris(ad, sifre)).belirtec);
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };
  return (
    <section className="kart dar">
      <h1>İl komitesi paneli</h1>
      <p>İldeki ekim yönelimini izleyin, ürün bazında teşvik ve caydırma önerilerini görün, çiftçilere duyuru yayımlayın.</p>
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
      {import.meta.env.DEV && (
        <p className="bilgi">
          Yerel demo hesabı: <code>burdur-demo</code> / <code>burdur-demo-sifre</code>{" "}
          <button className="metin-dugme" onClick={() => (setAd("burdur-demo"), setSifre("burdur-demo-sifre"))}>
            doldur
          </button>
        </p>
      )}
    </section>
  );
}

function Panel({ belirtec, cikis, oturumBitti }: { belirtec: string; cikis: () => void; oturumBitti: () => void }) {
  const ozet = useVeri(() => api.komiteOzet(belirtec), [belirtec]);
  const tesvik = useVeri(() => api.komiteTesvik(belirtec), [belirtec]);
  const urunler = useVeri(() => api.urunler(), []);
  const [seciliUrun, setSeciliUrun] = useState<string | null>(null);
  const [taslak, setTaslak] = useState<Partial<DuyuruGirdisi> | null>(null);

  const oturumHatasi = [ozet.hata, tesvik.hata].find((h) => h?.durum === 401);
  useEffect(() => {
    if (oturumHatasi) oturumBitti();
  }, [oturumHatasi, oturumBitti]);
  if (oturumHatasi) return null;

  const o = ozet.veri;
  const urunAdi = (k: string) => urunler.veri?.ogeler.find((u) => u.kod === k)?.ad ?? k;

  const duyuruTaslagi = (t: TesvikOnerisi) => {
    setTaslak(
      t.oneri === "caydir"
        ? {
            tur: "uyari",
            urun: t.urun,
            baslik: `${t.ad} ekiminde yığılma riski`,
            metin: `${t.gerekceler.join(" ")} Ekim kararı vermeden önce uygunluk listesindeki alternatiflere bakmanızı öneririz.`,
          }
        : {
            tur: "tesvik",
            urun: t.urun,
            baslik: `${t.ad} için uygun sezon`,
            metin: `${t.gerekceler.join(" ")} Bu ürünü düşünen üreticilere destek ve danışmanlık için il müdürlüğüne başvurabilirsiniz.`,
          },
    );
    document.getElementById("duyuru-formu")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <div className="baslik-satiri">
        <h1>{o ? `${o.il} il komitesi` : "İl komitesi"}</h1>
        <span className="sessiz">
          {o && `${o.sezon} sezonu · `}
          <button className="metin-dugme" onClick={cikis}>
            Çıkış
          </button>
        </span>
      </div>
      <HataKutusu hata={ozet.hata} yenile={ozet.yenile} />
      {ozet.yukleniyor && !o && <Yukleniyor />}

      {o && (
        <>
          <div className="kutucuklar">
            <Kutucuk ad="Niyet bildiren çiftçi" deger={sayi(o.niyet_bildiren_ciftci)} alt={`ildeki ${sayi(o.il_ciftci_sayisi)} çiftçinin ${yuzde(o.il_katilimi)}'i`} />
            <Kutucuk ad="Bildirilen alan" deger={`${sayi(o.toplam_niyet_dekar)} da`} />
            <Kutucuk ad="Uygulamadan" deger={sayi(o.kanallar.uygulama)} />
            <Kutucuk ad="SMS ile" deger={sayi(o.kanallar.sms)} />
          </div>
          {o.uyarilar.length > 0 && (
            <div className="uyari-kutusu">
              {o.uyarilar.map((u) => (
                <p key={u}>⚠ {u}</p>
              ))}
            </div>
          )}
        </>
      )}

      <section className="kart">
        <div className="kart-baslik">
          <h2>Teşvik önerileri</h2>
          <span className="sessiz">uygunluk, ulusal yeterlilik, ildeki yönelim ve su ihtiyacına göre</span>
        </div>
        <HataKutusu hata={tesvik.hata} yenile={tesvik.yenile} />
        {tesvik.yukleniyor && !tesvik.veri && <Yukleniyor />}
        <div className="tablo-sar">
          <table className="tablo">
            <thead>
              <tr>
                <th>Ürün</th>
                <th>Öneri</th>
                <th className="sag">Katsayı</th>
                <th className="sag" title="Ülkenin kendine yeterlilik derecesi (100'ün altı = ithalatçı)">Yeterlilik</th>
                <th>İlde yönelim</th>
                <th>Gerekçe</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {tesvik.veri?.ogeler.map((t) => (
                <tr key={t.urun}>
                  <td>
                    <strong>{t.ad}</strong>
                  </td>
                  <td>
                    <Rozet sinif={oneriE(t.oneri).sinif}>{oneriE(t.oneri).ad}</Rozet>
                  </td>
                  <td className="sag">{sayi(t.uygunluk_katsayisi)}</td>
                  <td className="sag">{t.yeterlilik_yuzde != null ? `%${sayi(t.yeterlilik_yuzde)}` : "—"}</td>
                  <td>{t.kalabalik !== "veri_yok" ? durumE(t.kalabalik).ad : <span className="sessiz">niyet yok</span>}</td>
                  <td className="gerekce">
                    {t.gerekceler.map((g) => (
                      <div key={g}>{g}</div>
                    ))}
                  </td>
                  <td>
                    {t.oneri !== "notr" && (
                      <button className="dugme ikincil kucuk" onClick={() => duyuruTaslagi(t)}>
                        Duyuru yaz
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {o && (
        <section className="kart">
          <h2>Ürün bazında ekim yönelimi</h2>
          <div className="tablo-sar">
            <table className="tablo">
              <thead>
                <tr>
                  <th>Ürün</th>
                  <th>Durum</th>
                  <th className="sag">Niyet (çiftçi)</th>
                  <th className="sag">Niyet (da)</th>
                  <th className="sag">Geçen yıla göre</th>
                  <th>Güven</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {o.urunler.map((g) => (
                  <tr key={g.urun} className={seciliUrun === g.urun ? "secili-satir" : ""}>
                    <td>
                      <strong>{urunAdi(g.urun)}</strong>
                    </td>
                    <td>
                      <Rozet sinif={durumE(g.durum).sinif}>{durumE(g.durum).ad}</Rozet>
                    </td>
                    <td className="sag">{sayi(g.niyet_ciftci)}</td>
                    <td className="sag">{sayi(g.niyet_dekar)}</td>
                    <td className="sag">{g.oran != null ? isaretliYuzde(g.oran - 1) : "—"}</td>
                    <td>{guvenE(g.guven)}</td>
                    <td>
                      <button className="metin-dugme" onClick={() => setSeciliUrun(seciliUrun === g.urun ? null : g.urun)}>
                        {seciliUrun === g.urun ? "Kapat" : "Ayrıntı"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {seciliUrun && <UrunDetayi belirtec={belirtec} urun={seciliUrun} ad={urunAdi(seciliUrun)} />}
        </section>
      )}

      <Duyurular belirtec={belirtec} urunler={urunler.veri?.ogeler ?? []} taslak={taslak} />
    </>
  );
}

function UrunDetayi({ belirtec, urun, ad }: { belirtec: string; urun: string; ad: string }) {
  const d = useVeri(() => api.komiteUrun(belirtec, urun), [belirtec, urun]);
  if (d.yukleniyor && !d.veri) return <Yukleniyor />;
  if (d.hata) return <HataKutusu hata={d.hata} />;
  if (!d.veri) return null;
  const v = d.veri;
  return (
    <div className="detay">
      <h3>{ad}: ayrıntı</h3>
      <p>{v.gosterge.aciklama}</p>
      <div className="uc-sutun">
        <div>
          <h4>İlçeler (dekar)</h4>
          <YatayCubuklar satirlar={v.ilceler.map((i) => ({ ad: i.ilce, deger: i.dekar }))} bicim={(x) => sayi(x)} />
        </div>
        <div>
          <h4>Ekim ayları (dekar)</h4>
          <YatayCubuklar
            satirlar={Object.entries(v.ekim_aylari).map(([ay, da]) => ({ ad: ayAdi(ay), deger: da }))}
            bicim={(x) => sayi(x)}
          />
        </div>
        <div>
          <h4>Bildirimlerin birikimi</h4>
          <CizgiGrafik
            yukseklik={200}
            genislik={360}
            xEtiketAdim={Math.max(1, Math.ceil(v.gunluk_birikim.length / 4))}
            noktalar={v.gunluk_birikim.map((g) => ({
              x: g.tarih.slice(5),
              y: g.toplam_dekar,
              ipucu: `${tarih(g.tarih)}: toplam ${sayi(g.toplam_dekar)} da (+${sayi(g.yeni_dekar)})`,
            }))}
          />
        </div>
      </div>
    </div>
  );
}

function Duyurular({
  belirtec,
  urunler,
  taslak,
}: {
  belirtec: string;
  urunler: { kod: string; ad: string }[];
  taslak: Partial<DuyuruGirdisi> | null;
}) {
  const liste = useVeri(() => api.komiteDuyurular(belirtec), [belirtec]);
  const bos: DuyuruGirdisi = { tur: "bilgi", urun: null, baslik: "", metin: "", gecerlilik_gun: 30 };
  const [f, setF] = useState<DuyuruGirdisi>(bos);
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [bekle, setBekle] = useState(false);
  const [tamam, setTamam] = useState(false);

  useEffect(() => {
    // Duyuru yalnızca backend'in ürün listesindeki ürünlere bağlanabilir; diğerleri "Genel" olur.
    if (taslak)
      setF((eski) => ({
        ...eski,
        ...taslak,
        urun: taslak.urun && urunler.some((u) => u.kod === taslak.urun) ? taslak.urun : null,
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taslak]);

  const yayimla = async (e: FormEvent) => {
    e.preventDefault();
    setBekle(true);
    setHata(null);
    setTamam(false);
    try {
      await api.komiteDuyuruYayimla(belirtec, f);
      setF(bos);
      setTamam(true);
      liste.yenile();
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };
  const kaldir = async (id: number) => {
    try {
      await api.komiteDuyuruKaldir(belirtec, id);
      liste.yenile();
    } catch (e) {
      setHata(e as ApiHatasi);
    }
  };

  return (
    <div className="iki-sutun" id="duyuru-formu">
      <section className="kart">
        <h2>Duyuru yayımla</h2>
        <HataKutusu hata={hata} />
        {tamam && <p className="bilgi">Duyuru yayımlandı; ildeki çiftçiler görecek.</p>}
        <form onSubmit={yayimla} className="form">
          <div className="yan-yana">
            <label>
              Tür
              <select value={f.tur} onChange={(e) => setF({ ...f, tur: e.target.value as DuyuruGirdisi["tur"] })}>
                <option value="bilgi">Bilgi</option>
                <option value="tesvik">Teşvik</option>
                <option value="uyari">Uyarı</option>
              </select>
            </label>
            <label>
              Ürün
              <select value={f.urun ?? ""} onChange={(e) => setF({ ...f, urun: e.target.value || null })}>
                <option value="">Genel</option>
                {urunler.map((u) => (
                  <option key={u.kod} value={u.kod}>
                    {u.ad}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Geçerlilik (gün)
              <input
                inputMode="numeric"
                value={f.gecerlilik_gun ?? ""}
                onChange={(e) => setF({ ...f, gecerlilik_gun: e.target.value ? Number(e.target.value) : null })}
              />
            </label>
          </div>
          <label>
            Başlık
            <input value={f.baslik} onChange={(e) => setF({ ...f, baslik: e.target.value })} required maxLength={120} />
          </label>
          <label>
            Metin
            <textarea value={f.metin} onChange={(e) => setF({ ...f, metin: e.target.value })} required rows={4} />
          </label>
          <button className="dugme" disabled={bekle}>
            Yayımla
          </button>
        </form>
      </section>
      <section className="kart">
        <h2>Yayımlanan duyurular</h2>
        {liste.veri?.ogeler.length === 0 && <p className="sessiz">Henüz duyuru yok.</p>}
        <ul className="duyurular">
          {liste.veri?.ogeler.map((d) => (
            <li key={d.id}>
              <Rozet sinif={duyuruE(d.tur).sinif}>{duyuruE(d.tur).ad}</Rozet> <strong>{d.baslik}</strong>
              <p>{d.metin}</p>
              <span className="sessiz">
                {tarih(d.olusturma)}
                {d.bitis && ` · ${tarih(d.bitis)} tarihine kadar`} ·{" "}
                <button className="metin-dugme" onClick={() => kaldir(d.id)}>
                  Kaldır
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
