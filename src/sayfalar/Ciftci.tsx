import { useState } from "react";
import { api, type Profil_, type UygunlukOgesi } from "../api";
import { ILLER, PROFILLER, durumE, isaretliYuzde, sayi, tl } from "../bicim";
import { Cubuk, HataKutusu, KatsayiHalkasi, Rozet, Yukleniyor, bag, useVeri } from "../ortak";

export default function Ciftci({ sorgu }: { sorgu: URLSearchParams }) {
  const [il, setIl] = useState(sorgu.get("il") || "Burdur");
  const [profil, setProfil] = useState<Profil_>((sorgu.get("profil") as Profil_) || "dengeli");
  const [dekar, setDekar] = useState(sorgu.get("dekar") || "20");
  const dekarSayi = Number(dekar.replace(",", ".")) > 0 ? Number(dekar.replace(",", ".")) : undefined;

  const liste = useVeri(() => api.uygunluk(il, profil, dekarSayi), [il, profil, dekarSayi]);
  const urunler = useVeri(() => api.urunler(), []);
  const niyetliUrunler = new Set(urunler.veri?.ogeler.map((u) => u.kod) ?? []);

  const guncelle = (yeni: { il?: string; profil?: string; dekar?: string }) => {
    const h = bag("/", { il: yeni.il ?? il, profil: yeni.profil ?? profil, dekar: yeni.dekar ?? dekar });
    history.replaceState(null, "", h);
  };

  const ogeler = liste.veri?.ogeler ?? [];
  const enIyi = ogeler.find((o) => o.katsayi != null);

  return (
    <>
      <section className="kahraman">
        <h1>Bu sezon ne eksem?</h1>
        <p>
          Her ürün için 0–100 arası <strong>uygunluk katsayısı</strong>: ilinizin iklimi ve verimi, beklenen net gelir ve
          su ihtiyacı. Çiftçiler niyet bildirdikçe katsayı canlı olarak değişir; bir ürüne yığılma olursa düşer.
        </p>
        <div className="filtreler">
          <label>
            İl
            <select
              value={il}
              onChange={(e) => {
                setIl(e.target.value);
                guncelle({ il: e.target.value });
              }}
            >
              {ILLER.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </label>
          <label>
            Arazi (dekar)
            <input
              inputMode="decimal"
              value={dekar}
              onChange={(e) => {
                setDekar(e.target.value);
                guncelle({ dekar: e.target.value });
              }}
            />
          </label>
          <div className="secici" role="radiogroup" aria-label="Öncelik">
            {PROFILLER.map((p) => (
              <button
                key={p.kod}
                role="radio"
                aria-checked={profil === p.kod}
                className={profil === p.kod ? "secili" : ""}
                title={p.aciklama}
                onClick={() => {
                  setProfil(p.kod);
                  guncelle({ profil: p.kod });
                }}
              >
                {p.ad}
              </button>
            ))}
          </div>
        </div>
      </section>

      <HataKutusu hata={liste.hata} yenile={liste.yenile} />
      {liste.yukleniyor && !liste.veri && <Yukleniyor />}

      {enIyi && (
        <p className="ozet-satir">
          {il} için en uygun ürün ({PROFILLER.find((p) => p.kod === profil)?.ad.toLowerCase()}):{" "}
          <strong>{enIyi.ad}</strong> (katsayı {sayi(enIyi.katsayi)}
          {enIyi.net_gelir_tl_da != null && <>, dekar başına net yaklaşık {tl(enIyi.net_gelir_tl_da)}</>}).
        </p>
      )}

      <div className={`kart-listesi ${liste.yukleniyor ? "soluk" : ""}`}>
        {ogeler.map((o, i) => (
          <UrunKarti key={o.urun} o={o} sira={i + 1} il={il} dekar={dekarSayi} niyetVar={niyetliUrunler.has(o.urun)} />
        ))}
      </div>

      {ogeler.length > 0 && (
        <p className="dipnot">
          Fiyatlar tarladan çıkış (üretici) fiyatıdır, aralık %10–%90 belirsizlik bandıdır. Maliyet il tarım müdürlüğü
          maliyet çizelgelerine dayanır ve kira dahildir; kendi maliyetiniz farklı olabilir. Katsayı tavsiyedir, bağlayıcı
          değildir.
        </p>
      )}
    </>
  );
}

function UrunKarti({
  o,
  sira,
  il,
  dekar,
  niyetVar,
}: {
  o: UygunlukOgesi;
  sira: number;
  il: string;
  dekar?: number;
  niyetVar: boolean;
}) {
  const [acik, setAcik] = useState(false);
  const d = durumE(o.kalabalik);
  return (
    <article className={`kart urun-karti ${o.katsayi == null ? "pasif" : ""}`}>
      <div className="urun-ust">
        <span className="sira">{sira}</span>
        <div className="urun-baslik">
          <h3>{o.ad}</h3>
          <div className="rozetler">
            {o.kalabalik !== "veri_yok" && <Rozet sinif={d.sinif}>{d.ad}</Rozet>}
            {o.fiyat_etkisi != null && Math.abs(o.fiyat_etkisi) >= 0.005 && (
              <Rozet sinif={o.fiyat_etkisi < 0 ? "kotu" : "iyi"} baslik="Bildirilen niyetlere göre ulusal fiyat etkisi">
                fiyat {isaretliYuzde(o.fiyat_etkisi)}
              </Rozet>
            )}
          </div>
        </div>
        <KatsayiHalkasi k={o.katsayi} />
      </div>

      <dl className="olcular">
        <div>
          <dt>Net gelir</dt>
          <dd>{o.net_gelir_tl_da != null ? `${tl(o.net_gelir_tl_da)}/da` : "—"}</dd>
        </div>
        <div>
          <dt>Tarla fiyatı</dt>
          <dd>
            {o.fiyat_tl_kg ? `${sayi(o.fiyat_tl_kg.alt, 1)}–${sayi(o.fiyat_tl_kg.ust, 1)} TL/kg` : "—"}
          </dd>
        </div>
        <div>
          <dt>Verim</dt>
          <dd>{sayi(o.verim_kg_da)} kg/da</dd>
        </div>
        <div>
          <dt>Sulama ihtiyacı</dt>
          <dd>{o.sulama_ihtiyaci_mm != null ? `${sayi(o.sulama_ihtiyaci_mm)} mm` : "—"}</dd>
        </div>
      </dl>
      {dekar && o.net_gelir_tl != null && (
        <p className="toplam">
          {sayi(dekar)} dekar için tahmini net gelir: <strong>{tl(o.net_gelir_tl)}</strong>
        </p>
      )}

      <div className="bilesenler">
        <Cubuk ad="Yer" deger={o.profil === "su" ? o.bilesenler.yer_su : o.bilesenler.yer} aciklama="Bölgenin bu üründeki verim potansiyeli ve kuraklık riski" />
        <Cubuk ad="Kârlılık" deger={o.bilesenler.karlilik} aciklama="İldeki ürünler arasında net gelir sırası" />
        <Cubuk ad="Su verimi" deger={o.bilesenler.su_verimi} aciklama="Kullanılan her m³ suya düşen net gelir" />
      </div>

      {o.uyarilar.length > 0 && (
        <div className="uyarilar">
          <button className="metin-dugme" onClick={() => setAcik(!acik)} aria-expanded={acik}>
            {acik ? "▾" : "▸"} {o.uyarilar.length} not
          </button>
          {acik && (
            <ul>
              {o.uyarilar.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {niyetVar && (
        <div className="kart-alt">
          <a className="dugme ikincil kucuk" href={bag(`/urun/${o.urun}`, { il, dekar })}>
            Fiyat ve gösterge
          </a>
          <a className="dugme kucuk" href={bag("/niyet", { urun: o.urun, dekar })}>
            Niyet bildir
          </a>
        </div>
      )}
    </article>
  );
}
