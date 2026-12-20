// İl için ürün analiz tablosu: canlı uygunluk katsayısı, bileşenleri, doygunluk eğrisi, fiyat ve gelir.
// Üretici "Ekim Talebi" sekmesinde ve komisyonun "Üretici Verileri" sekmesinde kullanılır.
import { Fragment, useState } from "react";
import { api, type AraziTuru, type Profil_, type UygunlukOgesi } from "./api";
import { ayAdi, durumE, isaretliYuzde, katsayiSinifi, PROFILLER, sayi, tl } from "./bicim";
import { EgriGrafik, Kivilcim } from "./grafikler";
import PuanGidisati from "./PuanGidisati";
import { AnahtarDeger, CizgiGrafik, HataKutusu, Rozet, Yukleniyor, useVeri } from "./ortak";

const HAL_URUNLERI = new Set(["domates", "patates", "sogan"]);

export function useUygunluk(il: string, profil: Profil_, yenile = 0, arazi?: AraziTuru) {
  return useVeri(il ? () => api.uygunluk(il, profil, undefined, arazi) : null, [il, profil, yenile, arazi]);
}

export function ProfilSecici({ profil, setProfil }: { profil: Profil_; setProfil: (p: Profil_) => void }) {
  return (
    <div className="secici" role="radiogroup" aria-label="Neye öncelik verilsin?">
      {PROFILLER.map((p) => (
        <button
          key={p.kod}
          role="radio"
          aria-checked={profil === p.kod}
          className={profil === p.kod ? "secili" : ""}
          title={p.aciklama}
          onClick={() => setProfil(p.kod)}
        >
          {p.ad}
        </button>
      ))}
    </div>
  );
}

export default function UygunlukTablosu({
  il,
  profil,
  ogeler,
  onceki,
  egriYenile = 0,
}: {
  il: string;
  profil: Profil_;
  ogeler: UygunlukOgesi[];
  onceki?: Record<string, number | null>;
  egriYenile?: number;
}) {
  const [acik, setAcik] = useState<string | null>(null);
  return (
    <div className="tablo-sar">
      <table className="tablo analiz-tablosu">
        <thead>
          <tr>
            <th>Sıra</th>
            <th>Ürün</th>
            <th className="sag" title="0–100; 100 en uygun">
              Uygunluk katsayısı
            </th>
            <th title="Ülkede bu ürünü ekenler arttıkça katsayı nasıl değişir (nokta: bugün)">Doygunluk eğrisi</th>
            <th title="Toprak-iklim verimi / Ülkenin ihtiyacı / İlde ekim dengesi / Su tasarrufu (her biri 0–100)">Verim · İhtiyaç · Denge · Su</th>
            <th className="sag">Verim (kg/dönüm)</th>
            <th className="sag">Tarla fiyatı (TL/kg)</th>
            <th className="sag">Net gelir (TL/dönüm)</th>
            <th className="sag">Sulama (mm)</th>
            <th>İlde talep</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {ogeler.map((o, i) => (
            <Fragment key={o.urun}>
              <Satir
                o={o}
                sira={i + 1}
                il={il}
                profil={profil}
                acik={acik === o.urun}
                ac={() => setAcik(acik === o.urun ? null : o.urun)}
                onceki={onceki?.[o.urun]}
                egriYenile={egriYenile}
              />
              {acik === o.urun && (
                <tr className="ayrinti-satiri">
                  <td colSpan={11}>
                    <Ayrinti o={o} il={il} profil={profil} egriYenile={egriYenile} />
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Satir({
  o,
  sira,
  il,
  profil,
  acik,
  ac,
  onceki,
  egriYenile,
}: {
  o: UygunlukOgesi;
  sira: number;
  il: string;
  profil: Profil_;
  acik: boolean;
  ac: () => void;
  onceki?: number | null;
  egriYenile: number;
}) {
  const egri = useVeri(() => api.uygunlukEgrisi(il, o.urun, profil), [il, o.urun, profil, egriYenile]);
  const d = durumE(o.kalabalik);
  const fark = onceki != null && o.katsayi != null ? o.katsayi - onceki : null;
  const yer = o.profil === "su" ? o.bilesenler.yer_su : o.bilesenler.yer;
  return (
    <tr className={`${acik ? "acik" : ""} ${o.katsayi == null ? "soluk" : ""}`} onClick={ac}>
      <td data-etiket="Sıra" className="sira-hucre">
        {sira}
      </td>
      <td data-etiket="Ürün">
        <strong className="urun-adi">{o.ad}</strong>
      </td>
      <td data-etiket="Uygunluk katsayısı" className="sag">
        <span className={`katsayi-rozet ${katsayiSinifi(o.katsayi)}`}>{o.katsayi == null ? "—" : sayi(o.katsayi)}</span>
        {fark != null && fark !== 0 && (
          <span className={`fark ${fark < 0 ? "dusus" : "artis"}`} title="Talebinizden önceki değere göre">
            {fark > 0 ? "▲" : "▼"} {sayi(Math.abs(fark))}
          </span>
        )}
      </td>
      <td data-etiket="Doygunluk eğrisi">
        <Kivilcim e={egri.veri} />
      </td>
      <td data-etiket="Verim · İhtiyaç · Denge · Su" className="bilesen-hucre">
        <span className={katsayiSinifi(yer)}>{sayi(yer)}</span>
        <span className={katsayiSinifi(o.bilesenler.ihtiyac)}>{sayi(o.bilesenler.ihtiyac)}</span>
        <span className={katsayiSinifi(o.bilesenler.il_dengesi)}>{sayi(o.bilesenler.il_dengesi)}</span>
        <span className={katsayiSinifi(o.bilesenler.su_tasarrufu)}>{sayi(o.bilesenler.su_tasarrufu)}</span>
      </td>
      <td data-etiket="Verim (kg/dönüm)" className="sag">
        {sayi(o.verim_kg_da)}
      </td>
      <td data-etiket="Tarla fiyatı (TL/kg)" className="sag">
        {o.fiyat_tl_kg ? (
          <>
            <strong>{sayi(o.fiyat_tl_kg.orta, 1)}</strong>
            <div className="kucuk-yazi">
              {sayi(o.fiyat_tl_kg.alt, 1)}–{sayi(o.fiyat_tl_kg.ust, 1)}
            </div>
          </>
        ) : (
          "—"
        )}
      </td>
      <td data-etiket="Net gelir (TL/dönüm)" className={`sag ${o.net_gelir_tl_da != null && o.net_gelir_tl_da < 0 ? "kotu-yazi" : ""}`}>
        {o.net_gelir_tl_da != null ? sayi(o.net_gelir_tl_da) : "—"}
      </td>
      <td data-etiket="Sulama (mm)" className="sag">
        {sayi(o.sulama_ihtiyaci_mm)}
      </td>
      <td data-etiket="İlde talep">
        <Rozet sinif={d.sinif}>{d.ad}</Rozet>
        {o.fiyat_etkisi != null && Math.abs(o.fiyat_etkisi) >= 0.005 && (
          <div className="kucuk-yazi">fiyat {isaretliYuzde(o.fiyat_etkisi)}</div>
        )}
      </td>
      <td className="sag">
        <button className="dugme ikincil kucuk" aria-expanded={acik} onClick={(e) => (e.stopPropagation(), ac())}>
          {acik ? "Kapat" : "Ayrıntı"}
          {o.uyarilar.length > 0 && !acik && <span className="not-sayisi">{o.uyarilar.length}</span>}
        </button>
      </td>
    </tr>
  );
}

export function Ayrinti({ o, il, profil, egriYenile }: { o: UygunlukOgesi; il: string; profil: Profil_; egriYenile: number }) {
  const egri = useVeri(() => api.uygunlukEgrisi(il, o.urun, profil), [il, o.urun, profil, egriYenile]);
  const hal = useVeri(HAL_URUNLERI.has(o.urun) ? () => api.fiyatlar(o.urun) : null, [o.urun]);
  const son = (hal.veri?.ogeler ?? []).slice(-60);
  return (
    <div className="ayrinti">
      <PuanGidisati il={il} urun={o.urun} profil={profil} yenile={egriYenile} />
      <div className="ayrinti-izgara">
        <div>
          <h3>Doygunluk eğrisi</h3>
          <p className="kucuk-yazi">
            Ülkede bu ürünü eken arttıkça fiyat düşer, ürün daha az uygun hale gelir. Kesikli çizgi: geçen yılla aynı
            ekim alanı.
          </p>
          <HataKutusu hata={egri.hata} />
          {egri.veri ? <EgriGrafik e={egri.veri} /> : <Yukleniyor />}
        </div>
        <div>
          <h3>Bu ürün hakkında</h3>
          <AnahtarDeger
            satirlar={[
              ["Brüt gelir", o.brut_gelir_tl_da != null ? `${tl(o.brut_gelir_tl_da)} / dönüm` : "—"],
              ["Maliyet (kira dahil)", o.maliyet_tl_da != null ? `${tl(o.maliyet_tl_da)} / dönüm` : "veri yok"],
              ["Net gelir", o.net_gelir_tl_da != null ? `${tl(o.net_gelir_tl_da)} / dönüm` : "—"],
              ["Su verimi", o.su_verimi_tl_m3 != null ? `${sayi(o.su_verimi_tl_m3, 1)} TL / m³ su` : "—"],
              ["Bölgeye göre verim", o.goreli_verim != null ? `ülke ortalamasının ${sayi(o.goreli_verim, 2)} katı` : "—"],
              ["Kurak yılda verim kaybı", o.kurak_yil_kaybi != null ? `%${sayi(o.kurak_yil_kaybi * 100, 1)}` : "—"],
              ["Kuraklık indeksi", o.kuraklik_indeksi != null ? `${sayi(o.kuraklik_indeksi, 2)} (0,5 altı yarı kurak)` : "—"],
              ["Ulusal üretim (niyetlere göre)", isaretliYuzde(o.ulusal_uretim_degisimi, 1)],
              ["Tüm ülke bu il gibi ekerse fiyat", o.senaryo_fiyat_etkisi != null ? isaretliYuzde(o.senaryo_fiyat_etkisi) : "—"],
            ]}
          />
          {o.uyarilar.length > 0 && (
            <div className="uyari-listesi">
              <h4>Dikkat edilecekler</h4>
              <ul>
                {o.uyarilar.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      {son.length > 1 && (
        <div className="hal-grafik">
          <h3>İzmir hal fiyatı, son 5 yıl (TL/kg, cari; toptan, tarla fiyatı değildir)</h3>
          <CizgiGrafik
            yukseklik={180}
            noktalar={son.map((n) => ({
              x: n.ay.slice(0, 4),
              y: n.tl_kg,
              ipucu: `${ayAdi(n.ay.slice(5))} ${n.ay.slice(0, 4)}: ${sayi(n.tl_kg, 2)} TL/kg (hal, toptan)`,
            }))}
            yBicim={(v) => `${sayi(v)} TL`}
          />
        </div>
      )}
    </div>
  );
}
