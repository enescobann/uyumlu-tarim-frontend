import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ApiHatasi } from "./api";
import { katsayiSinifi, sayi } from "./bicim";

// ---------- yönlendirme (hash tabanlı; sunucu ayarı gerekmez) ----------
export interface Rota {
  yol: string[];
  sorgu: URLSearchParams;
}
const rotaOku = (): Rota => {
  const h = window.location.hash.replace(/^#/, "") || "/";
  const [yol, sorgu = ""] = h.split("?");
  return { yol: yol.split("/").filter(Boolean), sorgu: new URLSearchParams(sorgu) };
};
export function useRota(): Rota {
  const [rota, setRota] = useState(rotaOku);
  useEffect(() => {
    const f = () => {
      setRota(rotaOku());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return rota;
}
export const bag = (yol: string, sorgu?: Record<string, string | number | undefined>) => {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(sorgu ?? {})) if (v !== undefined && v !== "") u.set(k, String(v));
  const s = u.toString();
  return `#${yol}${s ? `?${s}` : ""}`;
};

// ---------- veri yükleme ----------
export interface Yuk<T> {
  veri: T | null;
  hata: ApiHatasi | null;
  yukleniyor: boolean;
  yenile: () => void;
}
export function useVeri<T>(getir: (() => Promise<T>) | null, bagimlilik: unknown[]): Yuk<T> {
  const [veri, setVeri] = useState<T | null>(null);
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [sayac, setSayac] = useState(0);
  useEffect(() => {
    if (!getir) return;
    let iptal = false;
    setYukleniyor(true);
    setHata(null);
    getir()
      .then((v) => !iptal && setVeri(v))
      .catch((e) => !iptal && (setHata(e instanceof ApiHatasi ? e : new ApiHatasi(0, "bilinmeyen", String(e))), setVeri(null)))
      .finally(() => !iptal && setYukleniyor(false));
    return () => {
      iptal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...bagimlilik, sayac]);
  const yenile = useCallback(() => setSayac((s) => s + 1), []);
  return { veri, hata, yukleniyor, yenile };
}

/** Oturum belirteci: sekme kapanınca silinir (sessionStorage), URL'ye ya da günlüğe yazılmaz. */
export function useBelirtec(anahtar: string): [string | null, (b: string | null) => void] {
  const [b, setB] = useState<string | null>(() => sessionStorage.getItem(anahtar));
  const ayarla = useCallback(
    (yeni: string | null) => {
      if (yeni) sessionStorage.setItem(anahtar, yeni);
      else sessionStorage.removeItem(anahtar);
      setB(yeni);
    },
    [anahtar],
  );
  return [b, ayarla];
}

// ---------- küçük bileşenler ----------
export const Yukleniyor = ({ metin = "Yükleniyor…" }: { metin?: string }) => (
  <div className="yukleniyor" role="status">
    <span className="donen" aria-hidden /> {metin}
  </div>
);

export const HataKutusu = ({ hata, yenile }: { hata: ApiHatasi | null; yenile?: () => void }) =>
  hata ? (
    <div className="hata-kutusu" role="alert">
      <strong>{hata.mesaj}</strong>
      {hata.alanlar?.length ? (
        <ul>
          {hata.alanlar.map((a) => (
            <li key={a.alan}>
              {a.alan}: {a.mesaj}
            </li>
          ))}
        </ul>
      ) : null}
      {yenile && (
        <button className="dugme ikincil kucuk" onClick={yenile}>
          Yeniden dene
        </button>
      )}
    </div>
  ) : null;

export const Rozet = ({ sinif, children, baslik }: { sinif: string; children: ReactNode; baslik?: string }) => (
  <span className={`rozet ${sinif}`} title={baslik}>
    {children}
  </span>
);

export function KatsayiHalkasi({ k, boyut = 64 }: { k: number | null | undefined; boyut?: number }) {
  const r = boyut / 2 - 5;
  const cevre = 2 * Math.PI * r;
  const oran = k == null ? 0 : Math.max(0, Math.min(100, k)) / 100;
  return (
    <div className={`halka ${katsayiSinifi(k)}`} style={{ width: boyut, height: boyut }}>
      <svg viewBox={`0 0 ${boyut} ${boyut}`} width={boyut} height={boyut} aria-hidden>
        <circle cx={boyut / 2} cy={boyut / 2} r={r} className="halka-zemin" />
        <circle
          cx={boyut / 2}
          cy={boyut / 2}
          r={r}
          className="halka-dolgu"
          strokeDasharray={`${cevre * oran} ${cevre}`}
          transform={`rotate(-90 ${boyut / 2} ${boyut / 2})`}
        />
      </svg>
      <span className="halka-sayi">{k == null ? "—" : sayi(k)}</span>
    </div>
  );
}

export const Cubuk = ({ ad, deger, aciklama }: { ad: string; deger: number | null | undefined; aciklama?: string }) => (
  <div className="cubuk" title={aciklama}>
    <span className="cubuk-ad">{ad}</span>
    <span className="cubuk-iz">
      <span className={`cubuk-dolgu ${katsayiSinifi(deger)}`} style={{ width: `${deger ?? 0}%` }} />
    </span>
    <span className="cubuk-sayi">{deger == null ? "—" : sayi(deger)}</span>
  </div>
);

export const Kutucuk = ({ ad, deger, alt }: { ad: string; deger: ReactNode; alt?: ReactNode }) => (
  <div className="kutucuk">
    <div className="kutucuk-ad">{ad}</div>
    <div className="kutucuk-deger">{deger}</div>
    {alt && <div className="kutucuk-alt">{alt}</div>}
  </div>
);

// ---------- grafikler (elle çizilmiş SVG) ----------
export interface Nokta {
  x: string;
  y: number;
  ipucu?: string;
}
export function CizgiGrafik({
  noktalar,
  yBicim = (v: number) => sayi(v),
  xEtiketAdim = 12,
  yukseklik = 220,
  genislik = 720,
  vurgu,
}: {
  noktalar: Nokta[];
  yBicim?: (v: number) => string;
  xEtiketAdim?: number;
  yukseklik?: number;
  genislik?: number;
  vurgu?: { y: number; ad: string };
}) {
  const [secili, setSecili] = useState<number | null>(null);
  if (noktalar.length < 2) return <p className="sessiz">Grafik için yeterli veri yok.</p>;
  const G = genislik,
    sol = 56,
    sag = 16,
    ust = 16,
    alt = 28;
  const ys = noktalar.map((n) => n.y).concat(vurgu ? [vurgu.y] : []);
  const yMin = Math.min(0, ...ys);
  const yMax = Math.max(...ys) * 1.08 || 1;
  const X = (i: number) => sol + (i / (noktalar.length - 1)) * (G - sol - sag);
  const Y = (v: number) => ust + (1 - (v - yMin) / (yMax - yMin)) * (yukseklik - ust - alt);
  const yol = noktalar.map((n, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(n.y).toFixed(1)}`).join("");
  const tikler = [0, 0.25, 0.5, 0.75, 1].map((t) => yMin + t * (yMax - yMin));
  const s = secili != null ? noktalar.at(secili) : undefined;
  return (
    <div className="grafik">
      <svg
        viewBox={`0 0 ${G} ${yukseklik}`}
        role="img"
        onMouseLeave={() => setSecili(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const xv = ((e.clientX - r.left) / r.width) * G;
          const i = Math.round(((xv - sol) / (G - sol - sag)) * (noktalar.length - 1));
          setSecili(Math.max(0, Math.min(noktalar.length - 1, i)));
        }}
      >
        {tikler.map((t) => (
          <g key={t}>
            <line x1={sol} x2={G - sag} y1={Y(t)} y2={Y(t)} className="izgara" />
            <text x={sol - 8} y={Y(t) + 4} textAnchor="end" className="eksen-yazi">
              {yBicim(t)}
            </text>
          </g>
        ))}
        {noktalar.map((n, i) =>
          i % xEtiketAdim === 0 ? (
            <text key={n.x} x={X(i)} y={yukseklik - 8} textAnchor="middle" className="eksen-yazi">
              {n.x}
            </text>
          ) : null,
        )}
        {vurgu && (
          <g>
            <line x1={sol} x2={G - sag} y1={Y(vurgu.y)} y2={Y(vurgu.y)} className="referans" />
            <text x={sol + 6} y={Y(vurgu.y) - 6} className="eksen-yazi vurgu-yazi">
              {vurgu.ad}
            </text>
          </g>
        )}
        <path d={yol} className="cizgi" />
        {s && secili != null && (
          <g>
            <line x1={X(secili)} x2={X(secili)} y1={ust} y2={yukseklik - alt} className="izgara koyu" />
            <circle cx={X(secili)} cy={Y(s.y)} r={5} className="nokta" />
          </g>
        )}
      </svg>
      <div className="grafik-ipucu" aria-live="polite">
        {s ? s.ipucu ?? `${s.x}: ${yBicim(s.y)}` : "Ayrıntı için grafiğin üzerine gelin."}
      </div>
    </div>
  );
}

export function YatayCubuklar({ satirlar, bicim }: { satirlar: { ad: string; deger: number }[]; bicim: (v: number) => string }) {
  const enb = Math.max(...satirlar.map((s) => s.deger), 0) || 1;
  return (
    <div className="yatay-cubuklar">
      {satirlar.map((s) => (
        <div className="yatay-satir" key={s.ad}>
          <span className="yatay-ad">{s.ad}</span>
          <span className="yatay-iz">
            <span className="yatay-dolgu" style={{ width: `${(s.deger / enb) * 100}%` }} />
          </span>
          <span className="yatay-sayi">{bicim(s.deger)}</span>
        </div>
      ))}
    </div>
  );
}

// ---------- portal yapı taşları ----------
export const Panel = ({
  baslik,
  sag,
  children,
  aciklama,
  id,
}: {
  baslik: ReactNode;
  sag?: ReactNode;
  children: ReactNode;
  aciklama?: ReactNode;
  id?: string;
}) => (
  <section className="panel" id={id}>
    <header className="panel-baslik">
      <h2>{baslik}</h2>
      {sag && <div className="panel-sag">{sag}</div>}
    </header>
    <div className="panel-govde">
      {aciklama && <p className="panel-aciklama">{aciklama}</p>}
      {children}
    </div>
  </section>
);

export const IstatistikKarti = ({
  baslik,
  alt,
  deger,
  simge,
  vurgulu,
  href,
}: {
  baslik: string;
  alt?: ReactNode;
  deger: ReactNode;
  simge?: ReactNode;
  vurgulu?: boolean;
  href?: string;
}) => {
  const ic = (
    <>
      <div className="istatistik-ust">
        <span className="istatistik-baslik">{baslik}</span>
        {simge && <span className="istatistik-simge">{simge}</span>}
      </div>
      {alt && <div className="istatistik-alt">{alt}</div>}
      <div className="istatistik-deger">{deger}</div>
    </>
  );
  return href ? (
    <a href={href} className={`istatistik ${vurgulu ? "vurgulu" : ""}`}>
      {ic}
    </a>
  ) : (
    <div className={`istatistik ${vurgulu ? "vurgulu" : ""}`}>{ic}</div>
  );
};

export const AnahtarDeger = ({ satirlar }: { satirlar: [ReactNode, ReactNode][] }) => (
  <dl className="anahtar-deger">
    {satirlar.map(([a, d], i) => (
      <div key={i}>
        <dt>{a}</dt>
        <dd>{d}</dd>
      </div>
    ))}
  </dl>
);

/** Basit çizgi simgeler (kaynak: elle; renk currentColor) */
export const Simge = {
  arazi: (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="3" y="4" width="18" height="16" />
      <path d="M3 9h18M3 14h18M9 4v16M15 4v16" />
    </svg>
  ),
  grafik: (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M3 19l6-6 4 3 7-8" />
      <path d="M15 8h5v5" />
    </svg>
  ),
  cubuk: (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M4 20h16M6 20v-6M10 20V8M14 20v-9M18 20V5" />
    </svg>
  ),
  belge: (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M6 3h9l3 3v15H6z" />
      <path d="M9 10h6M9 14h6M9 18h4" />
    </svg>
  ),
  damla: (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" />
    </svg>
  ),
  gunes: (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
    </svg>
  ),
};
