import { useEffect, useState, type FormEvent } from "react";
import { ApiHatasi, api, type DuyuruGirdisi, type TesvikOnerisi } from "../api";
import { ayAdi, duyuruE, durumE, guvenE, isaretliYuzde, oneriE, sayi, tarih, yuzde } from "../bicim";
import { CizgiGrafik, HataKutusu, IstatistikKarti, Rozet, Simge, YatayCubuklar, Yukleniyor, useVeri } from "../ortak";

const DURUM_SIRASI = ["kalabalik", "az", "dengede", "veri_yok"];

/** Komisyon genel bakış: il özeti, teşvik önerileri, ürün bazında yönelim, duyurular */
export function KomisyonGenel({ belirtec, oturumBitti }: { belirtec: string; oturumBitti: () => void }) {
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

  const tesvikler = tesvik.veri?.ogeler ?? [];
  const oneriOf = (k: string) => tesvikler.find((t) => t.urun === k);
  const urunlerSirali = [...(o?.urunler ?? [])].sort(
    (a, b) => DURUM_SIRASI.indexOf(a.durum) - DURUM_SIRASI.indexOf(b.durum) || Math.abs((b.oran ?? 1) - 1) - Math.abs((a.oran ?? 1) - 1),
  );
  const kalabalik = urunlerSirali.filter((g) => g.durum === "kalabalik");
  const az = urunlerSirali.filter((g) => g.durum === "az");
  const ulusalYuksek = tesvikler.filter((t) => t.ulusal_uretim_degisimi > 0.05).sort((a, b) => b.ulusal_uretim_degisimi - a.ulusal_uretim_degisimi);
  const eylemler = tesvikler.filter((t) => t.oneri !== "notr").sort((a, b) => b.oncelik - a.oncelik);

  return (
    <>
      <HataKutusu hata={ozet.hata} yenile={ozet.yenile} />
      {ozet.yukleniyor && !o && <Yukleniyor metin="İl raporu hazırlanıyor…" />}

      {o && (
        <section className="yz-rapor">
          <div className="yz-ust">
            <span className="yz-rozet">Yapay zekâ il raporu</span>
            <span className="kucuk-yazi">{o.sezon} sezonu · üretici talepleri + 19 KODROTA modeli · anlık</span>
          </div>
          <h2>
            {o.il}: {sayi(o.niyet_bildiren_ciftci)} üretici {sayi(o.toplam_niyet_dekar)} dönüm için ekim talebi bildirdi
          </h2>
          <ul className="yz-maddeler">
            {o.il_katilimi != null && (
              <li>
                İldeki çiftçilerin <strong>{yuzde(o.il_katilimi)}</strong>'i talep bildirdi
                {o.il_katilimi >= 0.1 ? "; tahminler güvenilir düzeyde." : "; katılım arttıkça tahminler netleşir."}
              </li>
            )}
            {kalabalik.length > 0 && (
              <li className="kotu">
                <strong>Yığılma riski:</strong>{" "}
                {kalabalik.map((g, i) => (
                  <span key={g.urun}>
                    {urunAdi(g.urun)} (geçen yıldan {yuzde((g.oran ?? 1) - 1)} fazla){i < kalabalik.length - 1 ? ", " : ""}
                  </span>
                ))}
                . Aynı ürüne yığılma fiyatı düşürür.
              </li>
            )}
            {az.length > 0 && (
              <li className="iyi">
                <strong>Az ekilen ürünler:</strong>{" "}
                {az.map((g, i) => (
                  <span key={g.urun}>
                    {urunAdi(g.urun)} (geçen yıldan {yuzde(1 - (g.oran ?? 1))} az){i < az.length - 1 ? ", " : ""}
                  </span>
                ))}
                . Teşvik için fırsat.
              </li>
            )}
            {ulusalYuksek.length > 0 && (
              <li>
                <strong>Ülke genelinde:</strong>{" "}
                {ulusalYuksek.slice(0, 3).map((t, i) => (
                  <span key={t.urun}>
                    {t.ad} üretimi {isaretliYuzde(t.ulusal_uretim_degisimi)}
                    {i < Math.min(3, ulusalYuksek.length) - 1 ? ", " : ""}
                  </span>
                ))}{" "}
                artış yolunda; bu ürünlerde fiyat baskısı beklenir.
              </li>
            )}
          </ul>
          {eylemler.length > 0 && (
            <div className="yz-eylemler">
              <span className="kucuk-yazi">Önerilen adımlar:</span>
              {eylemler.slice(0, 4).map((t) => (
                <button key={t.urun} className={`eylem-dugme ${t.oneri === "caydir" ? "kotu" : "iyi"}`} onClick={() => duyuruTaslagi(t)}>
                  {t.oneri === "caydir" ? `${t.ad}: yığılma uyarısı yaz` : `${t.ad}: teşvik duyurusu yaz`}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {o && (
        <div className="istatistikler">
          <IstatistikKarti vurgulu baslik="Katılım" deger={o.il_katilimi != null ? yuzde(o.il_katilimi) : "—"} alt={`${sayi(o.il_ciftci_sayisi)} çiftçiden ${sayi(o.niyet_bildiren_ciftci)}'i`} simge={Simge.grafik} />
          <IstatistikKarti baslik="Talep edilen alan" deger={`${sayi(o.toplam_niyet_dekar)} da`} alt={`${o.urunler.length} ürün`} simge={Simge.arazi} />
          <IstatistikKarti baslik="Yığılma riski" deger={`${kalabalik.length} ürün`} alt={kalabalik.map((g) => urunAdi(g.urun)).join(", ") || "yok"} simge={Simge.cubuk} />
          <IstatistikKarti baslik="Kanal" deger={`${sayi(o.kanallar.uygulama)} / ${sayi(o.kanallar.sms)}`} alt="uygulama / SMS" simge={Simge.belge} />
        </div>
      )}

      {o && (
        <section className="kart">
          <div className="kart-baslik">
            <h2>Ürün durum panosu</h2>
            <span className="sessiz">Çubuk: bu yıl tahmini ekim alanı, geçen yıla göre (orta çizgi = geçen yıl kadar)</span>
          </div>
          <div className="durum-panosu">
            {urunlerSirali.map((g) => {
              const t = oneriOf(g.urun);
              const oran = g.oran ?? null;
              const konum = oran == null ? null : Math.max(0, Math.min(100, ((Math.min(oran, 2) - 0.5) / 1.5) * 100));
              return (
                <button key={g.urun} className={`durum-karti durum-${g.durum} ${seciliUrun === g.urun ? "secili" : ""}`} onClick={() => setSeciliUrun(seciliUrun === g.urun ? null : g.urun)}>
                  <div className="durum-karti-ust">
                    <strong>{urunAdi(g.urun)}</strong>
                    <Rozet sinif={durumE(g.durum).sinif}>{durumE(g.durum).ad}</Rozet>
                  </div>
                  <div className="durum-deger">{oran != null ? `${isaretliYuzde(oran - 1)}` : "veri yok"}</div>
                  <div className="durum-cubuk" aria-hidden>
                    <span className="durum-bant" />
                    <span className="durum-orta" />
                    {konum != null && <span className="durum-nokta" style={{ left: `${konum}%` }} />}
                  </div>
                  <div className="kucuk-yazi">
                    {g.niyet_ciftci != null ? `${sayi(g.niyet_ciftci)} üretici · ${sayi(g.niyet_dekar)} da` : "henüz yeterli talep yok"}
                  </div>
                  {t && t.oneri !== "notr" && <span className={`oneri-cip ${t.oneri === "caydir" ? "kotu" : "iyi"}`}>{oneriE(t.oneri).ad}</span>}
                </button>
              );
            })}
          </div>
          {seciliUrun && <UrunDetayi belirtec={belirtec} urun={seciliUrun} ad={urunAdi(seciliUrun)} />}
        </section>
      )}

      <section className="kart">
        <div className="kart-baslik">
          <h2>Model önerileri: ne yapılmalı?</h2>
          <span className="sessiz">uygunluk, ülkenin kendine yeterliliği, ildeki yönelim ve su ihtiyacına göre</span>
        </div>
        <HataKutusu hata={tesvik.hata} yenile={tesvik.yenile} />
        {tesvik.yukleniyor && !tesvik.veri && <Yukleniyor metin="Modeller ürünleri değerlendiriyor…" />}
        <div className="oneri-kartlari">
          {eylemler.map((t) => (
            <article key={t.urun} className={`oneri-karti ${t.oneri === "caydir" ? "kotu" : "iyi"}`}>
              <div className="oneri-karti-ust">
                <strong>{t.ad}</strong>
                <Rozet sinif={oneriE(t.oneri).sinif}>{oneriE(t.oneri).ad}</Rozet>
              </div>
              <ul>
                {t.gerekceler.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
              <div className="oneri-karti-alt">
                <span className="kucuk-yazi">
                  uygunluk {sayi(t.uygunluk_katsayisi)}
                  {t.yeterlilik_yuzde != null ? ` · ülke yeterliliği %${sayi(t.yeterlilik_yuzde)}` : ""}
                </span>
                <button className="dugme ikincil kucuk" onClick={() => duyuruTaslagi(t)}>
                  Duyuru yaz
                </button>
              </div>
            </article>
          ))}
          {tesvik.veri && eylemler.length === 0 && <p className="sessiz">Şu an öne çıkan bir eylem yok: ürünlerin hepsi dengede.</p>}
        </div>
        {tesvikler.some((t) => t.oneri === "notr") && (
          <p className="kucuk-yazi">
            İzlenen (eylem gerektirmeyen): {tesvikler.filter((t) => t.oneri === "notr").map((t) => t.ad).join(", ")}
          </p>
        )}
      </section>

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

export function Duyurular({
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
