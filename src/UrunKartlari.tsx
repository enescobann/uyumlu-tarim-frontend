// Çiftçi için sade ürün kartları: her ürün için tek bir karar (çok uygun … önerilmez), dört anlaşılır gösterge
// (toprak-iklim, kazanç, su, bu yılki talep) ve günlük dille uyarılar. Ayrıntı açılınca doygunluk eğrisi ve sayılar.
import { useState, type ReactNode } from "react";
import type { Profil_, Uyari, UygunlukOgesi } from "./api";
import { sayi } from "./bicim";
import { Ayrinti } from "./UygunlukTablosu";

export const KARAR: Record<string, { ad: string; sinif: string; kisa: string }> = {
  cok_uygun: { ad: "Çok uygun", sinif: "karar-cok", kisa: "Bu yıl için güçlü bir seçenek" },
  uygun: { ad: "Uygun", sinif: "karar-uygun", kisa: "İyi bir seçenek" },
  az_uygun: { ad: "Az uygun", sinif: "karar-az", kisa: "Riskleri iyi tartın" },
  onerilmez: { ad: "Önerilmez", sinif: "karar-hayir", kisa: "Bu yıl için uygun değil" },
  bilinmiyor: { ad: "Bilgi yetersiz", sinif: "karar-bilinmiyor", kisa: "Hesap için veri eksik" },
};

const SEVIYE_SIMGE: Record<string, string> = { risk: "!", dikkat: "!", iyi: "✓", bilgi: "i" };

const toprak = (x: number | null | undefined) =>
  x == null ? { deger: "Bilinmiyor", sinif: "" } : x >= 67 ? { deger: "İyi", sinif: "iyi" } : x >= 34 ? { deger: "Orta", sinif: "orta" } : { deger: "Zayıf", sinif: "kotu" };

function ihtiyac(x: number | null | undefined) {
  if (x == null) return { deger: "Bilinmiyor", alt: undefined, sinif: "" };
  if (x >= 67) return { deger: "Açık var", alt: "ülke yeterince üretmiyor", sinif: "iyi" };
  if (x >= 34) return { deger: "Yeterli", alt: "ihtiyaç kadar üretiliyor", sinif: "" };
  return { deger: "Fazla üretiliyor", alt: "ihtiyacın üzerinde", sinif: "kotu" };
}

function talep(o: UygunlukOgesi) {
  if (o.kalabalik === "kalabalik") return { deger: "Çok ekiliyor", alt: "fiyat düşebilir", sinif: "kotu" };
  if (o.kalabalik === "az") return { deger: "Az ekiliyor", alt: "fırsat olabilir", sinif: "iyi" };
  if (o.kalabalik === "dengede") return { deger: "Normal", alt: "geçen yıl kadar", sinif: "" };
  return { deger: "Talep az", alt: "ilde henüz yeterli bildirim yok", sinif: "" };
}

function Gosterge({ simge, ad, deger, alt, sinif = "" }: { simge: ReactNode; ad: string; deger: ReactNode; alt?: ReactNode; sinif?: string }) {
  return (
    <div className="kart-gosterge">
      <span className="kart-gosterge-simge" aria-hidden>
        {simge}
      </span>
      <div>
        <div className="kart-gosterge-ad">{ad}</div>
        <div className={`kart-gosterge-deger ${sinif}`}>{deger}</div>
        {alt && <div className="kart-gosterge-alt">{alt}</div>}
      </div>
    </div>
  );
}

export function UyariSatiri({ u }: { u: Uyari }) {
  return (
    <li className={`uyari-satiri seviye-${u.seviye}`}>
      <span className="uyari-isaret" aria-hidden>
        {SEVIYE_SIMGE[u.seviye] ?? "i"}
      </span>
      <span>{u.metin}</span>
    </li>
  );
}

const BILESEN = [
  { kod: "yer", ad: "Toprak-iklim verimi", pay: "%45", acik: "bu ürün bölgenizde Türkiye'nin öteki bölgelerine göre ne kadar verimli ve kuraklığa dayanıklı" },
  { kod: "ihtiyac", ad: "Ülkenin ihtiyacı", pay: "%30", acik: "Türkiye bu üründe kendine yetiyor mu; bu yılki ekim talepleriyle açık mı fazla mı oluşuyor" },
  { kod: "il_dengesi", ad: "İlde ekim dengesi", pay: "%15", acik: "ilinizde bu yıl geçen yıla göre az mı çok mu ekiliyor" },
  { kod: "su_tasarrufu", ad: "Su tasarrufu", pay: "%10", acik: "ilinizdeki ürünler arasında ne kadar az sulama suyu istiyor" },
] as const;

/** Puanın neden yüksek/düşük olduğunu gösterir: puan ürünleri birbiriyle kıyaslar, mutlak "iyi" anlamına gelmez. */
function PuanNeden({ o }: { o: UygunlukOgesi }) {
  const b = o.bilesenler as Record<string, number | null | undefined>;
  const degerler = BILESEN.map((x) => ({ ...x, d: (x.kod === "yer" && o.profil === "su" ? b.yer_su : b[x.kod]) ?? null }));
  const guclu = degerler.filter((x) => (x.d ?? 0) >= 67).map((x) => x.ad.toLowerCase());
  const zayif = degerler.filter((x) => x.d != null && x.d < 34).map((x) => x.ad.toLowerCase());
  return (
    <details className="puan-neden">
      <summary>
        Puan neden {o.katsayi != null ? sayi(o.katsayi) : "—"}?{" "}
        <span className="kucuk-yazi">
          {guclu.length ? `Güçlü: ${guclu.join(", ")}` : ""}
          {guclu.length && zayif.length ? " · " : ""}
          {zayif.length ? `Zayıf: ${zayif.join(", ")}` : ""}
        </span>
      </summary>
      {degerler.map((x) => (
        <div key={x.kod} className="puan-satiri" title={x.acik}>
          <span>
            {x.ad} <span className="kucuk-yazi">{o.profil === "dengeli" ? x.pay : ""}</span>
          </span>
          <span className="puan-cubugu">
            <span style={{ width: `${x.d ?? 0}%` }} />
          </span>
          <span className="sag">{x.d != null ? sayi(x.d) : "—"}</span>
        </div>
      ))}
      <p className="kucuk-yazi">
        Puanın amacı gıda arzını dengelemektir: her ürün en verimli yetiştiği yerde, ülkenin ihtiyacı kadar ve bir ilde
        yığılmadan ekilsin. <strong>Kazanç puana girmez</strong>; zarar riski varsa uyarı olarak gösterilir.
      </p>
    </details>
  );
}

function UrunKarti({ o, sira, il, profil, onceki }: { o: UygunlukOgesi; sira: number; il: string; profil: Profil_; onceki?: number | null }) {
  const [acik, setAcik] = useState(false);
  const k = KARAR[o.karar] ?? KARAR.bilinmiyor;
  const t = toprak(o.bilesenler.yer);
  const ta = talep(o);
  const uyarilar = [...(o.uyari_ayrintilari ?? [])].sort((a, b) => "risk dikkat iyi bilgi".indexOf(a.seviye) - "risk dikkat iyi bilgi".indexOf(b.seviye));
  const degisim = onceki != null && o.katsayi != null && onceki !== o.katsayi ? o.katsayi - onceki : null;
  return (
    <article className={`urun-karti ${k.sinif}`}>
      <header className="urun-karti-ust">
        <span className="urun-sira">{sira}</span>
        <div className="urun-karti-ad">
          <h3>{o.ad}</h3>
          <span className="kucuk-yazi">{o.karar_notu ?? (o.uyari_ayrintilari?.some((u) => u.seviye === "risk") && o.karar !== "onerilmez" ? "İyi seçenek ama riskleri var" : k.kisa)}</span>
        </div>
        <div className="urun-karti-karar">
          <span className={`karar-rozet ${k.sinif}`}>{k.ad}</span>
          <span className="kucuk-yazi" title="Uygunluk puanı (0–100)">
            puan {o.katsayi != null ? sayi(o.katsayi) : "—"}
            {degisim != null && <span className={`fark ${degisim < 0 ? "dusus" : "artis"}`}> {degisim < 0 ? "▼" : "▲"}{sayi(Math.abs(degisim))}</span>}
          </span>
        </div>
      </header>
      <div className="kart-gostergeler">
        <Gosterge simge="🌱" ad="Toprak ve iklim" deger={t.deger} sinif={t.sinif} alt={o.verim_kg_da ? `dönümde ~${sayi(o.verim_kg_da)} kg` : undefined} />
        <Gosterge simge="🇹🇷" ad="Ülkenin ihtiyacı" {...ihtiyac(o.bilesenler.ihtiyac)} />
        <Gosterge
          simge="💧"
          ad="Su"
          deger={!o.sulama_gerekir ? "Yağmurla yetişir" : o.sulama_ihtiyaci_mm ? `Sulama ister` : "Sulama ister"}
          sinif={!o.sulama_gerekir ? "iyi" : (o.sulama_ihtiyaci_mm ?? 0) >= 600 ? "kotu" : "orta"}
          alt={o.sulama_gerekir && o.sulama_ihtiyaci_mm ? `dönüme ~${sayi(o.sulama_ihtiyaci_mm)} ton su` : undefined}
        />
        <Gosterge simge="📈" ad="Bu yıl ilinizde" deger={ta.deger} sinif={ta.sinif} alt={ta.alt} />
      </div>
      <div className="kucuk-yazi kazanc-satiri">
        Tahmini net kazanç:{" "}
        {o.net_gelir_tl_da == null
          ? "hesaplanamadı"
          : o.net_gelir_tl_da >= 0
            ? `dönüm başı ~${sayi(Math.round(o.net_gelir_tl_da / 100) * 100)} TL`
            : "zarar riski (destek gerekebilir)"}{" "}
        · tarla fiyatı ~{sayi(o.fiyat_tl_kg.orta, 1)} TL/kg
      </div>
      <PuanNeden o={o} />
      {uyarilar.length > 0 && (
        <ul className="uyari-satirlari">
          {uyarilar.slice(0, acik ? undefined : 2).map((u) => (
            <UyariSatiri key={u.metin} u={u} />
          ))}
        </ul>
      )}
      <button className="metin-dugme" onClick={() => setAcik(!acik)} aria-expanded={acik}>
        {acik ? "Ayrıntıları gizle" : uyarilar.length > 2 ? `Tüm uyarılar (${uyarilar.length}) ve ayrıntılar` : "Ayrıntılar: fiyat, gelir, doygunluk eğrisi"}
      </button>
      {acik && <Ayrinti o={o} il={il} profil={profil} egriYenile={0} />}
    </article>
  );
}

export default function UrunKartlari({
  ogeler,
  il,
  profil,
  onceki,
}: {
  ogeler: UygunlukOgesi[];
  il: string;
  profil: Profil_;
  onceki?: Record<string, number | null>;
}) {
  return (
    <div className="urun-kartlari">
      {ogeler.map((o, i) => (
        <UrunKarti key={o.urun} o={o} sira={i + 1} il={il} profil={profil} onceki={onceki?.[o.urun]} />
      ))}
    </div>
  );
}

/** Yapay zekâ önerisi: en uygun üç ürün, gerekçeleriyle tek cümle. */
export function YapayZekaOnerisi({ ogeler, il, arazi }: { ogeler: UygunlukOgesi[]; il: string; arazi?: string }) {
  const iyi = ogeler.filter((o) => o.karar === "cok_uygun" || o.karar === "uygun").slice(0, 3);
  const kacin = ogeler.filter((o) => o.kalabalik === "kalabalik" || o.karar === "onerilmez").slice(0, 3);
  const firsat = ogeler
    .filter((o) => (o.bilesenler.ihtiyac ?? 0) >= 67 && o.karar !== "onerilmez" && !iyi.includes(o))
    .slice(0, 2);
  return (
    <section className="yz-oneri">
      <div className="yz-ust">
        <span className="yz-rozet">Yapay zekâ önerisi</span>
        <span className="kucuk-yazi">
          19 model · TÜİK üretim ve arz-talep dengesi · 35 yıllık iklim · ülke genelindeki ekim talepleri
        </span>
      </div>
      {iyi.length > 0 ? (
        <p className="yz-metin">
          {il} {arazi === "sulu" ? "sulu araziniz" : arazi === "kuru" ? "kuru (yağmura bağlı) araziniz" : "araziniz"} için bu yıl en uygun ürünler (bölgenizde verimli ve ülkenin ihtiyacı olan):{" "}
          {iyi.map((o, i) => (
            <span key={o.urun}>
              <strong>{o.ad}</strong>
              {i < iyi.length - 2 ? ", " : i === iyi.length - 2 ? " ve " : ""}
            </span>
          ))}
          .
        </p>
      ) : (
        <p className="yz-metin">Bu arazi için bu yıl belirgin olarak uygun bir ürün çıkmadı; ayrıntılara bakarak karar verin.</p>
      )}
      <div className="yz-ipuclari">
        {firsat.length > 0 && (
          <span className="yz-ipucu iyi">
            Ülkede açık var: {firsat.map((o) => o.ad).join(", ")}
          </span>
        )}
        {kacin.length > 0 && (
          <span className="yz-ipucu kotu">
            Kaçının: {kacin.map((o) => o.ad).join(", ")} (fazla üretim, yığılma ya da verim düşük)
          </span>
        )}
      </div>
    </section>
  );
}
