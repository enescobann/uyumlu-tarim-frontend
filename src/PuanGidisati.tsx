// Uygunluk puanının sezon içindeki gidişatı: ekim talepleri geldikçe puan ve karar nasıl değişti.
// Arka plan bantları kararın eşikleridir (çok uygun ≥70, uygun ≥50, az uygun ≥30, önerilmez <30).
import { useState } from "react";
import { api, type Profil_, type UygunlukGecmisi } from "./api";
import { sayi } from "./bicim";
import { HataKutusu, Yukleniyor, useVeri } from "./ortak";
import { KARAR } from "./UrunKartlari";

const G = 620;
const Y = 210;
const SOL = 34;
const SAG = 74;
const UST = 12;
const ALT = 28;
const yKonum = (v: number) => UST + (1 - v / 100) * (Y - UST - ALT);

const BANTLAR = [
  { ust: 100, alt: 70, ad: "Çok uygun", renk: "#e3f1e8" },
  { ust: 70, alt: 50, ad: "Uygun", renk: "#eef6f0" },
  { ust: 50, alt: 30, ad: "Az uygun", renk: "#fbf1e3" },
  { ust: 30, alt: 0, ad: "Önerilmez", renk: "#fbe9e7" },
];

const kisaTarih = (t: string | null | undefined) =>
  t ? new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "short" }) : "—";

function ozet(v: UygunlukGecmisi): string | null {
  const n = v.noktalar.filter((x) => x.katsayi != null);
  if (n.length < 2) return null;
  const ilk = n[0];
  const son = n[n.length - 1];
  const fark = (son.katsayi ?? 0) - (ilk.katsayi ?? 0);
  const kararIlk = (KARAR[ilk.karar] ?? KARAR.bilinmiyor).ad;
  const kararSon = (KARAR[son.karar] ?? KARAR.bilinmiyor).ad;
  const yon = Math.abs(fark) < 3 ? "pek değişmedi" : fark < 0 ? "düştü" : "yükseldi";
  const nedenler: string[] = [];
  const ilkDenge = n.find((x) => x.il_dengesi != null)?.il_dengesi;
  if (ilkDenge != null && son.il_dengesi != null) {
    if (son.il_dengesi - ilkDenge <= -15) nedenler.push("ilinizde bu ürüne talep arttı");
    if (son.il_dengesi - ilkDenge >= 15) nedenler.push("ilinizde bu ürün az ekiliyor");
  }
  if (ilk.ihtiyac != null && son.ihtiyac != null) {
    if (son.ihtiyac - ilk.ihtiyac <= -15) nedenler.push("ülkede bu üründe fazla üretim bekleniyor");
    if (son.ihtiyac - ilk.ihtiyac >= 15) nedenler.push("ülkede bu ürünün açığı büyüyor");
  }
  return (
    `Sezon başından bugüne puan ${sayi(ilk.katsayi)} → ${sayi(son.katsayi)}: ${yon}` +
    (kararIlk !== kararSon ? ` (${kararIlk} → ${kararSon})` : "") +
    (nedenler.length ? `. Neden: ${nedenler.join(", ")}.` : ".")
  );
}

export default function PuanGidisati({ il, urun, profil, yenile = 0 }: { il: string; urun: string; profil: Profil_; yenile?: number }) {
  const d = useVeri(() => api.uygunlukGecmisi(il, urun, profil), [il, urun, profil, yenile]);
  const [secili, setSecili] = useState<number | null>(null);
  if (d.hata) return <HataKutusu hata={d.hata} />;
  if (!d.veri) return <Yukleniyor metin="Puanın gidişatı hesaplanıyor…" />;
  const v = d.veri;
  const n = v.noktalar;
  const xKonum = (i: number) => SOL + (n.length > 1 ? (i / (n.length - 1)) * (G - SOL - SAG) : 0);
  const cizgi = n
    .map((p, i) => (p.katsayi == null ? null : `${xKonum(i)},${yKonum(p.katsayi)}`))
    .filter(Boolean)
    .join(" ");
  const son = n[n.length - 1];
  const s = secili != null ? n[secili] : null;
  const metin = ozet(v);
  return (
    <div className="puan-gidisati">
      <h3>Uygunluğun gidişatı</h3>
      {metin && <p className="gidisat-ozet">{metin}</p>}
      <svg viewBox={`0 0 ${G} ${Y}`} className="gidisat-svg" role="img" aria-label={`${v.ad} uygunluk puanının zaman içindeki değişimi`}>
        {BANTLAR.map((b) => (
          <g key={b.ad}>
            <rect x={SOL} y={yKonum(b.ust)} width={G - SOL - SAG} height={yKonum(b.alt) - yKonum(b.ust)} fill={b.renk} />
            <text x={G - SAG + 10} y={(yKonum(b.ust) + yKonum(b.alt)) / 2 + 4} className="gidisat-bant-yazi">
              {b.ad}
            </text>
          </g>
        ))}
        {[0, 30, 50, 70, 100].map((t) => (
          <text key={t} x={SOL - 6} y={yKonum(t) + 4} textAnchor="end" className="gidisat-eksen">
            {t}
          </text>
        ))}
        {n.map((p, i) =>
          i % 2 === 1 || i === n.length - 1 ? (
            <text key={i} x={xKonum(i)} y={Y - 8} textAnchor="middle" className="gidisat-eksen">
              {i === n.length - 1 ? "bugün" : kisaTarih(p.tarih)}
            </text>
          ) : null,
        )}
        {secili != null && <line x1={xKonum(secili)} x2={xKonum(secili)} y1={UST} y2={Y - ALT} className="gidisat-imlec" />}
        <polyline points={cizgi} fill="none" stroke="var(--vurgu-ikincil)" strokeWidth={2} strokeLinejoin="round" />
        {n.map((p, i) =>
          p.katsayi == null ? null : (
            <g key={i} onMouseEnter={() => setSecili(i)} onMouseLeave={() => setSecili(null)} onFocus={() => setSecili(i)} tabIndex={0}>
              <circle cx={xKonum(i)} cy={yKonum(p.katsayi)} r={14} fill="transparent" />
              <circle cx={xKonum(i)} cy={yKonum(p.katsayi)} r={secili === i ? 6 : 4.5} fill="var(--vurgu-ikincil)" stroke="#fff" strokeWidth={2} />
            </g>
          ),
        )}
        {son.katsayi != null && (
          <text x={xKonum(n.length - 1) - 10} y={yKonum(son.katsayi) - 9} textAnchor="end" className="gidisat-son">
            {sayi(son.katsayi)}
          </text>
        )}
      </svg>
      <div className="gidisat-ipucu" aria-live="polite">
        {s ? (
          <>
            <strong>{secili === n.length - 1 ? "Bugün" : kisaTarih(s.tarih)}</strong>: puan {sayi(s.katsayi)} ·{" "}
            {(KARAR[s.karar] ?? KARAR.bilinmiyor).ad} · ülkenin ihtiyacı {s.ihtiyac != null ? sayi(s.ihtiyac) : "—"} · ildeki denge{" "}
            {s.il_dengesi != null ? sayi(s.il_dengesi) : "yeterli talep yok"}
            {s.il_niyet_dekar != null ? ` · ilde talep ${sayi(s.il_niyet_dekar)} dönüm` : ""}
          </>
        ) : (
          <span className="kucuk-yazi">Noktaların üzerine gelin: o güne kadarki taleplerle puan ve nedenleri.</span>
        )}
      </div>
      <p className="kucuk-yazi">{v.aciklama}</p>
    </div>
  );
}
