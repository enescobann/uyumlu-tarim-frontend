import { api } from "../api";
import { ayAdi, duyuruE, durumE, guvenE, sayi, tarih, tl, yuzde } from "../bicim";
import { CizgiGrafik, HataKutusu, Kutucuk, Rozet, YatayCubuklar, Yukleniyor, bag, useVeri } from "../ortak";

export default function UrunSayfasi({ kod, sorgu }: { kod: string; sorgu: URLSearchParams }) {
  const il = sorgu.get("il") || "Burdur";
  const dekar = Number(sorgu.get("dekar")) > 0 ? Number(sorgu.get("dekar")) : 20;

  const urunler = useVeri(() => api.urunler(), []);
  const tahmin = useVeri(() => api.tahmin(il, kod, dekar), [il, kod, dekar]);
  const fiyatlar = useVeri(() => api.fiyatlar(kod), [kod]);
  const oneriler = useVeri(() => api.oneriler(il, kod), [il, kod]);
  const takvim = useVeri(() => api.ekimTakvimi(il, kod), [il, kod]);
  const duyurular = useVeri(() => api.duyurular(il), [il]);

  const ad = urunler.veri?.ogeler.find((u) => u.kod === kod)?.ad ?? kod;
  const t = tahmin.veri;
  const g = t?.gosterge;
  const son = (fiyatlar.veri?.ogeler ?? []).slice(-72);
  // Uygunluğu düşük ürünleri alternatif olarak göstermeyiz.
  const alternatifler = (oneriler.veri?.ogeler ?? []).filter((o) => o.uygunluk_katsayisi == null || o.uygunluk_katsayisi >= 35);

  return (
    <>
      <a href={bag("/", { il, dekar })} className="geri">
        ← Uygunluk listesi
      </a>
      <h1>
        {ad} <span className="sessiz">· {il}</span>
      </h1>

      <HataKutusu hata={tahmin.hata} yenile={tahmin.yenile} />
      {tahmin.yukleniyor && !t && <Yukleniyor />}

      {g && (
        <section className="kart">
          <div className="kart-baslik">
            <h2>Bu sezon ilde ekim yönelimi</h2>
            <Rozet sinif={durumE(g.durum).sinif}>{durumE(g.durum).ad}</Rozet>
          </div>
          <p>{g.aciklama}</p>
          <div className="kutucuklar">
            <Kutucuk ad="Niyet bildiren çiftçi" deger={sayi(g.niyet_ciftci)} />
            <Kutucuk ad="Bildirilen alan" deger={g.niyet_dekar != null ? `${sayi(g.niyet_dekar)} da` : "—"} />
            <Kutucuk ad="Tahmini ekim alanı" deger={g.tahmini_dekar != null ? `${sayi(g.tahmini_dekar)} da` : "—"} alt={g.baz_dekar != null ? `geçen yıl ${sayi(g.baz_dekar)} da` : undefined} />
            <Kutucuk ad="İlde katılım" deger={yuzde(g.il_katilimi)} alt={`güven: ${guvenE(g.guven)}`} />
          </div>
        </section>
      )}

      {t && (
        <section className="kart">
          <h2>Hasat dönemi hal fiyatı beklentisi</h2>
          {t.fiyat_tl_kg ? (
            <>
              <div className="aralik">
                <div>
                  <span>kötü senaryo</span>
                  <strong>{sayi(t.fiyat_tl_kg.alt, 2)}</strong>
                </div>
                <div className="orta">
                  <span>beklenen</span>
                  <strong>{sayi(t.fiyat_tl_kg.orta, 2)} TL/kg</strong>
                </div>
                <div>
                  <span>iyi senaryo</span>
                  <strong>{sayi(t.fiyat_tl_kg.ust, 2)}</strong>
                </div>
              </div>
              <p className="sessiz">
                Hal (toptan) fiyatıdır; tarladan çıkış fiyatı daha düşüktür. Maliyet düşülmüş net gelir için{" "}
                <a href={bag("/", { il, dekar })}>uygunluk listesine</a> bakın.
              </p>
            </>
          ) : (
            <p className="sessiz">Bu ürün için fiyat verisi yok.</p>
          )}
          <details>
            <summary>Model açıklaması ({t.yontem})</summary>
            <p className="aciklama">{t.aciklama}</p>
          </details>
        </section>
      )}

      {son.length > 1 && (
        <section className="kart">
          <h2>İzmir hal fiyatı, son {Math.round(son.length / 12)} yıl (cari TL)</h2>
          <CizgiGrafik
            noktalar={son.map((n) => ({ x: n.ay.slice(0, 4), y: n.tl_kg, ipucu: `${ayAdi(n.ay.slice(5))} ${n.ay.slice(0, 4)}: ${sayi(n.tl_kg, 2)} TL/kg` }))}
            yBicim={(v) => `${sayi(v, 0)} TL`}
            vurgu={t?.fiyat_tl_kg ? { y: t.fiyat_tl_kg.orta, ad: `beklenen ${sayi(t.fiyat_tl_kg.orta, 1)} TL` } : undefined}
          />
        </section>
      )}

      <div className="iki-sutun">
        <section className="kart">
          <h2>Yerine düşünülebilecekler</h2>
          <HataKutusu hata={oneriler.hata} />
          {alternatifler.length === 0 && oneriler.veri && <p className="sessiz">Şu an öne çıkan bir alternatif yok.</p>}
          <ul className="duz-liste">
            {alternatifler.map((o) => (
              <li key={o.urun}>
                <a href={bag(`/urun/${o.urun}`, { il, dekar })}>
                  <strong>{o.ad}</strong>
                </a>{" "}
                <Rozet sinif={durumE(o.durum).sinif}>{durumE(o.durum).ad}</Rozet>
                <div className="sessiz">{o.neden}</div>
              </li>
            ))}
          </ul>
        </section>

        <section className="kart">
          <h2>İlde ekim takvimi</h2>
          {takvim.hata ? (
            <p className="sessiz">{takvim.hata.mesaj}</p>
          ) : takvim.veri ? (
            <YatayCubuklar
              satirlar={Object.entries(takvim.veri.aylara_gore_pay).map(([ay, pay]) => ({ ad: ayAdi(ay), deger: pay }))}
              bicim={(v) => yuzde(v)}
            />
          ) : (
            <Yukleniyor />
          )}
        </section>
      </div>

      {duyurular.veri && duyurular.veri.ogeler.length > 0 && (
        <section className="kart">
          <h2>{il} duyuruları</h2>
          <ul className="duyurular">
            {duyurular.veri.ogeler.map((d) => (
              <li key={d.id}>
                <Rozet sinif={duyuruE(d.tur).sinif}>{duyuruE(d.tur).ad}</Rozet> <strong>{d.baslik}</strong>
                <p>{d.metin}</p>
                <span className="sessiz">
                  {d.kurum} · {tarih(d.olusturma)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
