// Elle çizilmiş SVG grafikler: doygunluk eğrisi (küçük ve büyük), iklim grafikleri.
import { useState } from "react";
import type { BolgeBilgisi, UygunlukEgrisi } from "./api";
import { AYLAR, sayi } from "./bicim";

/** Tablo satırındaki küçük doygunluk eğrisi: ülkede ekim alanı arttıkça katsayı. Nokta = bugün. */
export function Kivilcim({ e, genislik = 120, yukseklik = 36 }: { e: UygunlukEgrisi | null; genislik?: number; yukseklik?: number }) {
  if (!e) return <span className="kivilcim-bos" style={{ width: genislik, height: yukseklik }} />;
  const n = e.noktalar.filter((p) => p.katsayi != null);
  if (n.length < 2) return <span className="sessiz">—</span>;
  const xs = n.map((p) => p.ulusal_alan_orani);
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs);
  const X = (v: number) => 3 + ((v - x0) / (x1 - x0)) * (genislik - 6);
  const Y = (k: number) => 3 + (1 - k / 100) * (yukseklik - 6);
  const yol = n.map((p, i) => `${i ? "L" : "M"}${X(p.ulusal_alan_orani).toFixed(1)} ${Y(p.katsayi!).toFixed(1)}`).join("");
  const bx = Math.max(x0, Math.min(x1, e.bugun_ulusal_alan_orani));
  return (
    <svg width={genislik} height={yukseklik} viewBox={`0 0 ${genislik} ${yukseklik}`} className="kivilcim" aria-hidden>
      <line x1={X(1)} x2={X(1)} y1={0} y2={yukseklik} className="kivilcim-orta" />
      <path d={yol} className="kivilcim-cizgi" />
      {e.bugun_katsayi != null && <circle cx={X(bx)} cy={Y(e.bugun_katsayi)} r={3.5} className="kivilcim-nokta" />}
    </svg>
  );
}

/** Büyük doygunluk eğrisi: x = ülkede ekim alanı (geçen yıl = %100), y = uygunluk katsayısı. Fiyat ipucunda. */
export function EgriGrafik({ e }: { e: UygunlukEgrisi }) {
  const [sec, setSec] = useState<number | null>(null);
  const n = e.noktalar;
  const G = 640,
    H = 240,
    sol = 44,
    sag = 16,
    ust = 18,
    alt = 40;
  const xs = n.map((p) => p.ulusal_alan_orani);
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs);
  const X = (v: number) => sol + ((v - x0) / (x1 - x0)) * (G - sol - sag);
  const Y = (k: number) => ust + (1 - k / 100) * (H - ust - alt);
  const gecerli = n.filter((p) => p.katsayi != null);
  const yol = gecerli.map((p, i) => `${i ? "L" : "M"}${X(p.ulusal_alan_orani).toFixed(1)} ${Y(p.katsayi!).toFixed(1)}`).join("");
  const s = sec != null ? n.at(sec) : undefined;
  const bx = Math.max(x0, Math.min(x1, e.bugun_ulusal_alan_orani));
  return (
    <div className="grafik">
      <svg
        viewBox={`0 0 ${G} ${H}`}
        role="img"
        aria-label={`${e.ad}: ülkede ekim alanı arttıkça uygunluk katsayısı`}
        onMouseLeave={() => setSec(null)}
        onMouseMove={(ev) => {
          const r = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
          const xv = ((ev.clientX - r.left) / r.width) * G;
          let en = 0;
          n.forEach((p, i) => {
            if (Math.abs(X(p.ulusal_alan_orani) - xv) < Math.abs(X(n.at(en)!.ulusal_alan_orani) - xv)) en = i;
          });
          setSec(en);
        }}
      >
        {[0, 25, 50, 75, 100].map((t) => (
          <g key={t}>
            <line x1={sol} x2={G - sag} y1={Y(t)} y2={Y(t)} className="izgara" />
            <text x={sol - 8} y={Y(t) + 4} textAnchor="end" className="eksen-yazi">
              {t}
            </text>
          </g>
        ))}
        {n
          .filter((_, i) => i % 2 === 0)
          .map((p) => (
            <text key={p.ulusal_alan_orani} x={X(p.ulusal_alan_orani)} y={H - alt + 18} textAnchor="middle" className="eksen-yazi">
              %{Math.round(p.ulusal_alan_orani * 100)}
            </text>
          ))}
        <text x={(sol + G - sag) / 2} y={H - 4} textAnchor="middle" className="eksen-yazi">
          Ülkede ekim alanı (geçen yıl = %100)
        </text>
        <line x1={X(1)} x2={X(1)} y1={ust} y2={H - alt} className="referans" />
        <path d={yol} className="cizgi" />
        {e.bugun_katsayi != null && (
          <g>
            <circle cx={X(bx)} cy={Y(e.bugun_katsayi)} r={6} className="nokta vurgu" />
            <text x={X(bx) + 10} y={Y(e.bugun_katsayi) - 10} className="eksen-yazi vurgu-yazi">
              bugün {sayi(e.bugun_katsayi)}
            </text>
          </g>
        )}
        {s && sec != null && s.katsayi != null && (
          <g>
            <line x1={X(s.ulusal_alan_orani)} x2={X(s.ulusal_alan_orani)} y1={ust} y2={H - alt} className="izgara koyu" />
            <circle cx={X(s.ulusal_alan_orani)} cy={Y(s.katsayi)} r={5} className="nokta" />
          </g>
        )}
      </svg>
      <div className="grafik-ipucu" aria-live="polite">
        {s
          ? `Ülkede ekim alanı %${Math.round(s.ulusal_alan_orani * 100)} olursa: katsayı ${sayi(s.katsayi)}, beklenen fiyat ${sayi(s.fiyat_tl_kg, 2)} TL/kg, net gelir ${s.net_gelir_tl_da != null ? sayi(s.net_gelir_tl_da) + " TL/dönüm" : "—"}`
          : "Çizginin üzerine gelin: o senaryodaki katsayı, fiyat ve net gelir."}
      </div>
    </div>
  );
}

/** Aylık yağış: 1991–2020 normali (gri) ve son tam yıl (kırmızı) yan yana. */
export function YagisGrafik({ b }: { b: NonNullable<BolgeBilgisi["iklim"]> }) {
  const [sec, setSec] = useState<number | null>(null);
  const G = 640,
    H = 220,
    sol = 40,
    sag = 10,
    ust = 14,
    alt = 30;
  const enb = Math.max(...b.aylik.flatMap((a) => [a.yagis_mm ?? 0, a.son_yil_yagis_mm ?? 0])) * 1.1 || 1;
  const bant = (G - sol - sag) / 12;
  const Y = (v: number) => ust + (1 - v / enb) * (H - ust - alt);
  const tik = [0, enb / 2, enb].map((t) => Math.round(t / 10) * 10);
  const a = sec != null ? b.aylik.at(sec) : undefined;
  return (
    <div className="grafik">
      <div className="lejant">
        <span>
          <i className="lejant-kutu normal" /> 1991–2020 ortalaması
        </span>
        <span>
          <i className="lejant-kutu son" /> {b.son_tam_yil}
        </span>
      </div>
      <svg viewBox={`0 0 ${G} ${H}`} role="img" aria-label="Aylık yağış, normal ve son yıl" onMouseLeave={() => setSec(null)}>
        {tik.map((t) => (
          <g key={t}>
            <line x1={sol} x2={G - sag} y1={Y(t)} y2={Y(t)} className="izgara" />
            <text x={sol - 6} y={Y(t) + 4} textAnchor="end" className="eksen-yazi">
              {t}
            </text>
          </g>
        ))}
        {b.aylik.map((m, i) => {
          const x = sol + i * bant;
          const w = bant * 0.34;
          return (
            <g key={m.ay} onMouseEnter={() => setSec(i)}>
              <rect x={x} y={ust} width={bant} height={H - ust - alt} fill="transparent" />
              <rect x={x + bant * 0.14} y={Y(m.yagis_mm ?? 0)} width={w} height={H - alt - Y(m.yagis_mm ?? 0)} className="cubuk-normal" />
              <rect
                x={x + bant * 0.14 + w + 2}
                y={Y(m.son_yil_yagis_mm ?? 0)}
                width={w}
                height={H - alt - Y(m.son_yil_yagis_mm ?? 0)}
                className="cubuk-son"
              />
              <text x={x + bant / 2} y={H - 10} textAnchor="middle" className="eksen-yazi">
                {AYLAR.at(i)?.slice(0, 3)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="grafik-ipucu">
        {a
          ? `${AYLAR.at(a.ay - 1)}: normal ${sayi(a.yagis_mm)} mm, ${b.son_tam_yil} ${sayi(a.son_yil_yagis_mm)} mm · ortalama sıcaklık ${sayi(a.t_ort, 1)} °C`
          : "Ayın üzerine gelin. Yağış mm (1 mm = dönüm başına 1 ton su)."}
      </div>
    </div>
  );
}

/** Aylık ortalama sıcaklık (normal) ve son yıl. */
export function SicaklikGrafik({ b }: { b: NonNullable<BolgeBilgisi["iklim"]> }) {
  const G = 640,
    H = 150,
    sol = 40,
    sag = 10,
    ust = 12,
    alt = 26;
  const deg = b.aylik.flatMap((a) => [a.t_ort ?? 0, a.son_yil_t_ort ?? 0]);
  const yMin = Math.floor(Math.min(0, ...deg) / 5) * 5,
    yMax = Math.ceil(Math.max(...deg) / 5) * 5;
  const X = (i: number) => sol + (i + 0.5) * ((G - sol - sag) / 12);
  const Y = (v: number) => ust + (1 - (v - yMin) / (yMax - yMin)) * (H - ust - alt);
  const yol = (k: "t_ort" | "son_yil_t_ort") => b.aylik.map((a, i) => `${i ? "L" : "M"}${X(i)} ${Y(a[k] ?? 0)}`).join("");
  return (
    <div className="grafik">
      <svg viewBox={`0 0 ${G} ${H}`} role="img" aria-label="Aylık ortalama sıcaklık">
        {[yMin, (yMin + yMax) / 2, yMax].map((t) => (
          <g key={t}>
            <line x1={sol} x2={G - sag} y1={Y(t)} y2={Y(t)} className="izgara" />
            <text x={sol - 6} y={Y(t) + 4} textAnchor="end" className="eksen-yazi">
              {t}°
            </text>
          </g>
        ))}
        <path d={yol("t_ort")} className="cizgi gri" />
        <path d={yol("son_yil_t_ort")} className="cizgi kirmizi" />
        {b.aylik.map((a, i) => (
          <text key={a.ay} x={X(i)} y={H - 8} textAnchor="middle" className="eksen-yazi">
            {AYLAR.at(i)?.slice(0, 3)}
          </text>
        ))}
      </svg>
    </div>
  );
}
