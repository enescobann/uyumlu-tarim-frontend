// Üretici paneli: Ana sayfa, Ekim talebi (tablo + talep gönderme), Üretim geçmişim, Bilgilerim.
// Teknolojiye yatkın olmayan kullanıcı için: büyük düğmeler, kısa cümleler, her adımda ne olacağı yazılı.
import { createContext, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ApiHatasi, api, type AraziTuru, type NiyetCikti, type ParselCikti, type Profil, type Profil_, type UygunlukOgesi } from "../api";
import { ayAdi, durumE, ILLER, isaretliYuzde, katsayiSinifi, sayi, tarih, yuzde } from "../bicim";
import { SicaklikGrafik, YagisGrafik } from "../grafikler";
import { useAcikOturum } from "../oturum";
import {
  AnahtarDeger,
  HataKutusu,
  IstatistikKarti,
  Panel,
  Rozet,
  Simge,
  Yukleniyor,
  useVeri,
  type Yuk,
} from "../ortak";
import UrunKartlari, { KARAR, YapayZekaOnerisi } from "../UrunKartlari";
import UygunlukTablosu, { ProfilSecici, useUygunluk } from "../UygunlukTablosu";
import { TestCarpani, useTestKipi } from "./TestKipi";

// ---------- ortak üretici verisi ----------
function useOturumHatasi(...yukler: Yuk<unknown>[]) {
  const { kapat } = useAcikOturum();
  const yetkisiz = yukler.some((y) => y.hata?.durum === 401);
  useEffect(() => {
    if (yetkisiz) kapat();
  }, [yetkisiz, kapat]);
}

function useUreticiVerisi() {
  const { belirtec } = useAcikOturum();
  const b = belirtec!;
  const profil = useVeri(() => api.profil(b), [b]);
  const parseller = useVeri(() => api.parseller(b), [b]);
  const niyetler = useVeri(() => api.niyetler(b), [b]);
  useOturumHatasi(profil, parseller, niyetler);
  const arazi = (parseller.veri?.ogeler ?? []).reduce((t, p) => t + p.dekar, 0);
  const aktif = (niyetler.veri?.ogeler ?? []).filter((n) => n.durum === "aktif");
  // İl bazında arazi: ikamet dışındaki illerdeki araziler de (parselin ili boşsa profildeki il)
  const ilArazileri: Record<string, { sulu: number; kuru: number }> = {};
  for (const p of parseller.veri?.ogeler ?? []) {
    const il = p.il ?? profil.veri?.il ?? "";
    if (!il) continue;
    ilArazileri[il] ??= { sulu: 0, kuru: 0 };
    ilArazileri[il][p.sulu ? "sulu" : "kuru"] += p.dekar;
  }
  return { b, profil, parseller, niyetler, arazi, aktif, ilArazileri };
}

const UreticiBaglami = createContext<ReturnType<typeof useUreticiVerisi> | null>(null);

/** Üretici verisi (profil, araziler, talepler) tek yerden yüklenir; üst kutu ve tüm sekmeler aynı veriyi görür. */
export function UreticiSaglayici({ children }: { children: ReactNode }) {
  const v = useUreticiVerisi();
  return <UreticiBaglami.Provider value={v}>{children}</UreticiBaglami.Provider>;
}

export function useUretici() {
  const v = useContext(UreticiBaglami);
  if (!v) throw new Error("UreticiSaglayici yok");
  return v;
}

const IlYokKutusu = () => (
  <div className="bilgi-kutusu">
    <strong>Önce bilgilerinizi tamamlayın.</strong> Bölgenize göre bilgi verebilmemiz için ilinizi ve arazinizi girin.{" "}
    <a className="dugme kucuk" href="#/bilgilerim">
      Bilgilerime git
    </a>
  </div>
);

// ---------- 1. Ana sayfa ----------
export function UreticiAnaSayfa() {
  const u = useUretici();
  const { karsilama } = useAcikOturum();
  const il = u.profil.veri?.il;
  const bolge = useVeri(il ? () => api.bolge(il) : null, [il]);
  const anaArazi = il ? u.ilArazileri[il] : undefined;
  const anaTur: AraziTuru | undefined = anaArazi ? (anaArazi.sulu > 0 ? "sulu" : "kuru") : undefined;
  const uyg = useVeri(il ? () => api.uygunluk(il, "dengeli", undefined, anaTur) : null, [il, anaTur]);
  const duyurular = useVeri(il ? () => api.duyurular(il) : null, [il]);
  if (u.profil.yukleniyor) return <Yukleniyor />;
  const p = u.profil.veri;
  const ik = bolge.veri?.iklim;
  const ta = bolge.veri?.tarim_alani;
  const enIyi = (uyg.veri?.ogeler ?? []).find((o) => o.katsayi != null);
  const talepDa = u.aktif.reduce((t, n) => t + n.dekar, 0);
  const sulu = (u.parseller.veri?.ogeler ?? []).filter((x) => x.sulu).reduce((t, x) => t + x.dekar, 0);
  return (
    <>
      <div className="karsilama">
        <h2>{p?.ad_soyad ? `Hoş geldiniz, ${p.ad_soyad}` : "Hoş geldiniz"}</h2>
        <p>
          {il ? (
            <>
              {il}
              {p?.ilce ? ` / ${p.ilce}` : ""} için bölge bilgileri ve arazinizin özeti.
            </>
          ) : (
            "Bölgenize göre bilgi görmek için ilinizi girin."
          )}
        </p>
      </div>
      {karsilama && <div className="basari-kutusu">{karsilama}</div>}
      {!il && <IlYokKutusu />}
      <div className="istatistikler">
        <IstatistikKarti vurgulu baslik="Kayıtlı arazim" alt={`${u.parseller.veri?.ogeler.length ?? 0} parsel`} deger={`${sayi(u.arazi)} dönüm`} simge={Simge.arazi} href="#/gecmis" />
        <IstatistikKarti baslik="Bu sezon talebim" alt={`${u.aktif.length} ürün`} deger={`${sayi(talepDa)} dönüm`} simge={Simge.belge} href="#/ekim-talebi" />
        <IstatistikKarti
          baslik="En uygun ürün"
          alt="dengeli profile göre"
          deger={enIyi ? `${enIyi.ad} · ${sayi(enIyi.katsayi)}` : "—"}
          simge={Simge.grafik}
          href="#/ekim-talebi"
        />
        <IstatistikKarti
          baslik={ik ? `${ik.bu_yil} yağışı` : "Bu yıl yağış"}
          alt={ik ? `${ayAdi(ik.bu_yil_son_ay)} sonuna kadar` : undefined}
          deger={ik ? `${isaretliYuzde(ik.bu_yil_yagis_sapma)}` : "—"}
          simge={Simge.damla}
        />
      </div>
      {il && uyg.veri && (
        <>
          <YapayZekaOnerisi ogeler={uyg.veri.ogeler} il={il} arazi={anaTur} />
          <div className="mini-kartlar">
            {uyg.veri.ogeler.slice(0, 3).map((o) => (
              <a key={o.urun} className={`mini-kart ${(KARAR[o.karar] ?? KARAR.bilinmiyor).sinif}`} href="#/ekim-talebi">
                <span className={`karar-rozet ${(KARAR[o.karar] ?? KARAR.bilinmiyor).sinif}`}>{(KARAR[o.karar] ?? KARAR.bilinmiyor).ad}</span>
                <strong>{o.ad}</strong>
                <span className="kucuk-yazi">
                  dönümde ~{sayi(o.verim_kg_da)} kg · {(o.bilesenler.ihtiyac ?? 50) >= 67 ? "ülkede açık var" : (o.bilesenler.ihtiyac ?? 50) < 34 ? "ülkede fazla" : "ihtiyaç kadar"} ·{" "}
                  {o.sulama_gerekir ? "sulama ister" : "yağmurla yetişir"}
                </span>
              </a>
            ))}
          </div>
        </>
      )}
      {il && (
        <div className="iki-sutun">
          <Panel baslik="Bölgenizin iklimi ve tarımı" sag={bolge.veri && <span className="etiket">{bolge.veri.bolge_kodu}</span>}>
            <HataKutusu hata={bolge.hata} />
            {bolge.yukleniyor && <Yukleniyor />}
            {bolge.veri && (
              <AnahtarDeger
                satirlar={[
                  ["Bölge", bolge.veri.bolge],
                  ["İldeki tarım alanı", ta ? `${sayi(ta.toplam_da)} dönüm` : "—"],
                  ["Ekilen alan", ta ? `${sayi(ta.ekili_da)} dönüm` : "—"],
                  ["Nadas", ta ? `${sayi(ta.nadas_da)} dönüm` : "—"],
                  ["Sebze / meyve", ta ? `${sayi(ta.sebze_da)} / ${sayi(ta.meyve_da)} dönüm` : "—"],
                  ["Yıllık yağış (normal)", ik ? `${sayi(ik.yillik_yagis_normal_mm)} mm` : "—"],
                  ["Yıllık buharlaşma", ik ? `${sayi(ik.yillik_et0_normal_mm)} mm` : "—"],
                  [
                    "Kuraklık durumu",
                    ik?.kuraklik_indeksi != null ? (
                      <>
                        {sayi(ik.kuraklik_indeksi, 2)} <Rozet sinif={ik.kuraklik_indeksi < 0.5 ? "orta" : "iyi"}>{kuraklikAdi(ik.kuraklik_indeksi)}</Rozet>
                      </>
                    ) : (
                      "—"
                    ),
                  ],
                  ["Ortalama sıcaklık", ik ? `${sayi(ik.yillik_t_ort_normal, 1)} °C` : "—"],
                  ["32 °C üstü gün (yılda)", ik ? `${sayi(ik.sicak_gun_normal)} gün` : "—"],
                  [`${ik?.son_tam_yil ?? "Geçen yıl"} yağışı`, ik ? `${sayi(ik.son_yil_yagis_mm)} mm (${isaretliYuzde(ik.son_yil_yagis_sapma)})` : "—"],
                ]}
              />
            )}
          </Panel>
          <Panel baslik="Arazilerim" sag={<a href="#/bilgilerim">Düzenle</a>}>
            {u.parseller.yukleniyor ? (
              <Yukleniyor />
            ) : u.arazi === 0 ? (
              <div className="bos-durum">
                <p>Henüz arazi eklemediniz. Ekim talebi gönderebilmek için en az bir arazi girin.</p>
                <a className="dugme" href="#/bilgilerim">
                  Arazi ekle
                </a>
              </div>
            ) : (
              <>
                <AnahtarDeger
                  satirlar={[
                    ["Toplam", `${sayi(u.arazi)} dönüm`],
                    ["Sulu", `${sayi(sulu)} dönüm`],
                    ["Kuru (yağmura bağlı)", `${sayi(u.arazi - sulu)} dönüm`],
                    ["Talep edilen", `${sayi(talepDa)} dönüm`],
                    ["Boş kalan", `${sayi(Math.max(0, u.arazi - talepDa))} dönüm`],
                  ]}
                />
                <div className="doluluk" aria-label="Arazinin talep edilen kısmı">
                  <span style={{ width: `${Math.min(100, (talepDa / u.arazi) * 100)}%` }} />
                </div>
                <ul className="sade-liste">
                  {(u.parseller.veri?.ogeler ?? []).map((x) => (
                    <li key={x.id}>
                      <strong>{x.ad}</strong> · {sayi(x.dekar)} dönüm · {x.sulu ? "💧 sulu" : "☀ kuru"} · {x.il ?? il}
                      {x.ilce ? ` / ${x.ilce}` : ""}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Panel>
        </div>
      )}
      {ik && (
        <div className="iki-sutun">
          <Panel baslik="Aylık yağış" aciklama={`Bölgenin uzun yıllar ortalaması ile ${ik.son_tam_yil} karşılaştırması.`}>
            <YagisGrafik b={ik} />
          </Panel>
          <Panel baslik="Aylık ortalama sıcaklık" aciklama={`Gri: 1991–2020 ortalaması · Kırmızı: ${ik.son_tam_yil}`}>
            <SicaklikGrafik b={ik} />
            <p className="kaynak">Kaynak: {ik.kaynak}</p>
          </Panel>
        </div>
      )}
      {il && (
        <div className="iki-sutun">
          <Panel baslik="Bölgede çok yetişen ürünler" aciklama="Bölgenin Türkiye üretimindeki payı.">
            {bolge.veri && (
              <table className="tablo sade">
                <thead>
                  <tr>
                    <th>Ürün</th>
                    <th className="sag">Ülke üretimindeki pay</th>
                    <th className="sag">İlde tahmini alan</th>
                  </tr>
                </thead>
                <tbody>
                  {bolge.veri.urunler.slice(0, 8).map((x) => (
                    <tr key={x.urun}>
                      <td>{x.ad}</td>
                      <td className="sag">{yuzde(x.bolge_uretim_payi, 1)}</td>
                      <td className="sag">{x.il_tahmini_alan_da != null ? `${sayi(x.il_tahmini_alan_da)} da` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
          <Panel baslik="Duyurular">
            {duyurular.veri && duyurular.veri.ogeler.length === 0 && <p className="sessiz">Şu an duyuru yok.</p>}
            <ul className="duyuru-listesi">
              {(duyurular.veri?.ogeler ?? []).map((d) => (
                <li key={d.id}>
                  <strong>{d.baslik}</strong>
                  <span className="kucuk-yazi">
                    {" "}
                    · {d.kurum} · {tarih(d.olusturma)}
                  </span>
                  <p>{d.metin}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </>
  );
}

const kuraklikAdi = (k: number) => (k < 0.2 ? "kurak" : k < 0.5 ? "yarı kurak" : k < 0.65 ? "kuru-yarı nemli" : "nemli");

// ---------- 2. Ekim talebi ----------
/** Hangi ildeki, hangi tür arazi için bakılıyor (sekme değişince korunur). */
function useAraziSecimi(u: Ureticiler) {
  const profilIli = u.profil.veri?.il ?? "";
  const iller = Array.from(new Set([profilIli, ...Object.keys(u.ilArazileri)].filter(Boolean)));
  const [secim, setSecimHam] = useState<{ il: string; arazi: AraziTuru | "" }>(() => {
    try {
      return JSON.parse(sessionStorage.getItem("ue_arazi_secimi") ?? "") as { il: string; arazi: AraziTuru | "" };
    } catch {
      return { il: "", arazi: "" };
    }
  });
  const setSecim = (x: { il: string; arazi: AraziTuru | "" }) => (sessionStorage.setItem("ue_arazi_secimi", JSON.stringify(x)), setSecimHam(x));
  const il = iller.includes(secim.il) ? secim.il : profilIli || iller[0] || "";
  const a = u.ilArazileri[il] ?? { sulu: 0, kuru: 0 };
  const arazi: AraziTuru | "" = secim.arazi && il === secim.il ? secim.arazi : a.sulu > 0 ? "sulu" : a.kuru > 0 ? "kuru" : "";
  return { il, iller, arazi, a, setSecim };
}

function AraziSecici({ s, u }: { s: ReturnType<typeof useAraziSecimi>; u: Ureticiler }) {
  return (
    <div className="arazi-secici">
      <div>
        <span className="arazi-secici-baslik">Hangi araziniz için?</span>
        <div className="secici" role="radiogroup" aria-label="İl">
          {s.iller.map((x) => {
            const a = u.ilArazileri[x];
            return (
              <button key={x} role="radio" aria-checked={s.il === x} className={s.il === x ? "secili" : ""} onClick={() => s.setSecim({ il: x, arazi: "" })}>
                {x}
                {a ? ` · ${sayi(a.sulu + a.kuru)} dönüm` : ""}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <span className="arazi-secici-baslik">Arazi türü</span>
        <div className="secici" role="radiogroup" aria-label="Arazi türü">
          <button role="radio" aria-checked={s.arazi === "sulu"} className={s.arazi === "sulu" ? "secili" : ""} onClick={() => s.setSecim({ il: s.il, arazi: "sulu" })}>
            💧 Sulu {s.a.sulu ? `· ${sayi(s.a.sulu)} dönüm` : ""}
          </button>
          <button role="radio" aria-checked={s.arazi === "kuru"} className={s.arazi === "kuru" ? "secili" : ""} onClick={() => s.setSecim({ il: s.il, arazi: "kuru" })}>
            ☀ Kuru (yağmura bağlı) {s.a.kuru ? `· ${sayi(s.a.kuru)} dönüm` : ""}
          </button>
        </div>
      </div>
      <a className="kucuk-yazi" href="#/bilgilerim">
        + Başka ilde arazi ekle
      </a>
    </div>
  );
}

export function EkimTalebi({ gonder }: { gonder: boolean }) {
  const u = useUretici();
  const s = useAraziSecimi(u);
  const il = s.il;
  const [profil, setProfil] = useState<Profil_>("dengeli");
  const [yenile, setYenile] = useState(0);
  const [uzman, setUzman] = useState(false);
  const [onceki, setOnceki] = useState<Record<string, number | null> | undefined>();
  const uyg = useUygunluk(il, profil, yenile, s.arazi || undefined);
  if (u.profil.yukleniyor || u.parseller.yukleniyor) return <Yukleniyor />;
  if (!il) return <IlYokKutusu />;
  const ogeler = uyg.veri?.ogeler ?? [];

  if (gonder && uyg.veri)
    return (
      <TalepFormu
        u={u}
        il={il}
        a={s.a}
        ogeler={ogeler}
        bitti={(oncekiK) => {
          setOnceki(oncekiK);
          setYenile((x) => x + 1);
          u.niyetler.yenile();
        }}
      />
    );

  return (
    <>
      <div className="sayfa-ust">
        <div>
          <h2>Ne ekmeliyim? · {il}</h2>
          <p>Ürünler arazinize en uygun olandan başlayarak sıralandı. Her kartta tek bir karar ve nedenleri var; ayrıntı için karta dokunun.</p>
        </div>
        <a className="dugme buyuk" href="#/ekim-talebi/gonder">
          Ekim talebi gönder →
        </a>
      </div>
      <AraziSecici s={s} u={u} />
      {onceki && <div className="basari-kutusu">Talebiniz alındı ve puanlar güncellendi. Değişen ürünlerde ▲▼ işareti var.</div>}
      {uyg.veri && <YapayZekaOnerisi ogeler={ogeler} il={il} arazi={s.arazi || undefined} />}
      <div className="filtre-seridi aralikli">
        <div>
          <span className="arazi-secici-baslik">Neye öncelik verelim?</span>
          <ProfilSecici profil={profil} setProfil={setProfil} />
        </div>
        <button className="metin-dugme" onClick={() => setUzman(!uzman)}>
          {uzman ? "Kart görünümüne dön" : "Tablo görünümü (ayrıntılı)"}
        </button>
      </div>
      <HataKutusu hata={uyg.hata} yenile={uyg.yenile} />
      {uyg.yukleniyor && !uyg.veri && <Yukleniyor metin="Yapay zekâ ürünleri değerlendiriyor…" />}
      {uyg.veri &&
        (uzman ? (
          <Panel baslik="Ayrıntılı tablo">
            <UygunlukTablosu il={il} profil={profil} ogeler={ogeler} onceki={onceki} egriYenile={yenile} />
          </Panel>
        ) : (
          <UrunKartlari ogeler={ogeler} il={il} profil={profil} onceki={onceki} />
        ))}
      <p className="kaynak">
        Fiyatlar üretici (tarla) fiyatıdır, 2027 sezonu tahminidir. Hesap: TÜİK üretim ve fiyat verisi, Open-Meteo iklim, FAO-56 su
        ihtiyacı, maliyet çalışmaları ve ülke genelindeki ekim talepleri. Karar sizindir; bu bir öneridir.
      </p>
    </>
  );
}

type Ureticiler = ReturnType<typeof useUretici>;

function TalepFormu({
  u,
  il,
  a,
  ogeler,
  bitti,
}: {
  u: Ureticiler;
  il: string;
  a: { sulu: number; kuru: number };
  ogeler: UygunlukOgesi[];
  bitti: (onceki: Record<string, number | null>) => void;
}) {
  const mevcut = useMemo(() => Object.fromEntries(u.aktif.filter((n) => n.il === il).map((n) => [n.urun, n])), [u.aktif, il]) as Record<
    string,
    NiyetCikti
  >;
  const [miktar, setMiktar] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(mevcut).map(([k, n]) => [k, String(n.dekar)])),
  );
  const [adim, setAdim] = useState<1 | 2 | 3>(1);
  const [onay, setOnay] = useState({ dogru: false, baglayici: false, kvkk: false });
  const testKipi = useTestKipi();
  const [carpan, setCarpan] = useState(1);
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [bekle, setBekle] = useState(false);
  const [sonuc, setSonuc] = useState<
    { urun: string; ad: string; once: number | null; sonra: number | null; dekar: number; ulusalOnce: number; ulusalSonra: number; bekliyor: boolean }[]
  >([]);

  const sayiOku = (s: string | undefined) => {
    const v = Number((s ?? "").replace(",", "."));
    return Number.isFinite(v) && v > 0 ? v : 0;
  };
  const toplam = ogeler.reduce((t, o) => t + sayiOku(miktar[o.urun]), 0);
  // Bu ildeki arazi: sulama isteyen ürünler yalnız sulu araziye sığar
  const sinir = a.sulu + a.kuru;
  const suluTalep = ogeler.filter((o) => o.sulama_gerekir).reduce((t, o) => t + sayiOku(miktar[o.urun]), 0);
  const suluAsim = suluTalep > a.sulu + 1e-9;
  const asim = toplam > sinir + 1e-9 || suluAsim;
  const secilen = ogeler.filter((o) => sayiOku(miktar[o.urun]) > 0);
  const kaldirilan = Object.values(mevcut).filter((n) => sayiOku(miktar[n.urun]) === 0);
  const degisti =
    secilen.some((o) => sayiOku(miktar[o.urun]) !== (mevcut[o.urun]?.dekar ?? 0)) || kaldirilan.length > 0 || (carpan > 1 && secilen.length > 0);

  if (u.parseller.yukleniyor) return <Yukleniyor />;
  if (sinir === 0)
    return (
      <Panel baslik={`Ekim talebi gönder · ${il}`}>
        <div className="bos-durum">
          <p>{il} ilinde kayıtlı araziniz yok. Talep gönderebilmek için önce bu ildeki arazinizi girin; talep arazinizi aşamaz.</p>
          <a className="dugme buyuk" href="#/bilgilerim">
            Arazimi ekle
          </a>
        </div>
      </Panel>
    );

  const gonder = async () => {
    setBekle(true);
    setHata(null);
    const once = Object.fromEntries(ogeler.map((o) => [o.urun, o.katsayi]));
    try {
      for (const n of kaldirilan) await api.niyetVazgec(u.b, n.id);
      for (const o of secilen) {
        const d = sayiOku(miktar[o.urun]);
        if (d !== (mevcut[o.urun]?.dekar ?? 0)) await api.niyetEkle(u.b, { urun: o.urun, dekar: d, il });
      }
      // Test kipi: aynı talebi (çarpan − 1) sentetik üretici daha bildirmiş gibi say
      if (testKipi && carpan > 1)
        for (const o of secilen) await api.testTopluNiyet({ il, urun: o.urun, dekar: sayiOku(miktar[o.urun]), carpan: carpan - 1 });
      const yeni = await api.uygunluk(il, "dengeli");
      const sonra = Object.fromEntries(yeni.ogeler.map((o) => [o.urun, o]));
      setSonuc(
        [...secilen.map((o) => o.urun), ...kaldirilan.map((n) => n.urun)].map((k) => ({
          urun: k,
          ad: ogeler.find((o) => o.urun === k)?.ad ?? k,
          once: once[k] ?? null,
          sonra: sonra[k]?.katsayi ?? null,
          dekar: sayiOku(miktar[k]),
          ulusalOnce: ogeler.find((o) => o.urun === k)?.ulusal_uretim_degisimi ?? 0,
          ulusalSonra: sonra[k]?.ulusal_uretim_degisimi ?? 0,
          bekliyor: (sonra[k]?.kalabalik ?? "veri_yok") === "veri_yok",
        })),
      );
      setAdim(3);
      bitti(once);
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };

  return (
    <div className="talep-akisi">
      <ol className="adim-seridi" aria-label="Adımlar">
        <li className={adim === 1 ? "aktif" : "tamam"}>1. Ürün ve dönüm seçin</li>
        <li className={adim === 2 ? "aktif" : adim > 2 ? "tamam" : ""}>2. Kontrol edin ve onaylayın</li>
        <li className={adim === 3 ? "aktif" : ""}>3. Sonuç</li>
      </ol>
      <HataKutusu hata={hata} />

      {adim === 1 && (
        <Panel
          baslik="Hangi üründen kaç dönüm ekmek istiyorsunuz?"
          aciklama="Ekmek istediğiniz ürünün kutusuna dönüm yazın. Boş bırakılan ürün talep edilmez. Toplam, arazinizi geçemez."
        >
          <div className="arazi-sayaci" aria-live="polite">
            <div>
              {il} arazim: <strong>{sayi(sinir)} dönüm</strong>{" "}
              <span className="kucuk-yazi">
                (💧 sulu {sayi(a.sulu)} · ☀ kuru {sayi(a.kuru)})
              </span>
            </div>
            <div className={asim ? "kotu-yazi" : ""}>
              Seçilen: <strong>{sayi(toplam, 1)} dönüm</strong> · Kalan: <strong>{sayi(Math.max(0, sinir - toplam), 1)} dönüm</strong>
            </div>
            <div className={`doluluk ${asim ? "tasti" : ""}`}>
              <span style={{ width: `${Math.min(100, (toplam / (sinir || 1)) * 100)}%` }} />
            </div>
            {toplam > sinir + 1e-9 && <p className="kotu-yazi">Toplam, arazinizden {sayi(toplam - sinir, 1)} dönüm fazla. Lütfen azaltın.</p>}
            {suluAsim && (
              <p className="kotu-yazi">
                Sulama isteyen ürünler ({sayi(suluTalep, 1)} dönüm) sulu arazinizi ({sayi(a.sulu)} dönüm) aşıyor. Kuru arazinize buğday, arpa,
                nohut ya da ayçiçeği gibi yağmurla yetişen ürünler seçin.
              </p>
            )}
          </div>
          <ul className="secim-listesi">
            {ogeler.map((o) => {
              const d = durumE(o.kalabalik);
              return (
                <li key={o.urun} className={sayiOku(miktar[o.urun]) > 0 ? "secili" : ""}>
                  <span className={`katsayi-rozet buyuk ${katsayiSinifi(o.katsayi)}`}>{o.katsayi == null ? "—" : sayi(o.katsayi)}</span>
                  <div className="secim-ad">
                    <strong>{o.ad}</strong>
                    <span className="kucuk-yazi">
                      <span className={`karar-rozet kucuk ${(KARAR[o.karar] ?? KARAR.bilinmiyor).sinif}`}>{(KARAR[o.karar] ?? KARAR.bilinmiyor).ad}</span>{" "}
                      {o.sulama_gerekir ? "💧 sulama ister" : "☀ yağmurla yetişir"} · <Rozet sinif={d.sinif}>{d.ad}</Rozet>
                      {o.net_gelir_tl_da != null && ` · net ~${sayi(o.net_gelir_tl_da)} TL/dönüm`}
                      {mevcut[o.urun] && ` · önceki talebiniz ${sayi(mevcut[o.urun]!.dekar)} dönüm`}
                    </span>
                  </div>
                  <label className="donum-girdi">
                    <span className="gizli-etiket">{o.ad} için dönüm</span>
                    <input
                      inputMode="decimal"
                      value={miktar[o.urun] ?? ""}
                      placeholder="0"
                      onChange={(e) => setMiktar({ ...miktar, [o.urun]: e.target.value.replace(/[^0-9.,]/g, "") })}
                    />
                    <span>dönüm</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {testKipi && <TestCarpani carpan={carpan} setCarpan={setCarpan} />}
          <div className="dugmeler sag">
            <a className="dugme ikincil buyuk" href="#/ekim-talebi">
              Vazgeç
            </a>
            <button className="dugme buyuk" disabled={asim || !degisti} onClick={() => setAdim(2)}>
              Devam et →
            </button>
          </div>
        </Panel>
      )}

      {adim === 2 && (
        <Panel baslik="Talebinizi kontrol edin">
          <table className="tablo sade">
            <thead>
              <tr>
                <th>Ürün</th>
                <th className="sag">Dönüm</th>
                <th className="sag">Bugünkü katsayı</th>
              </tr>
            </thead>
            <tbody>
              {secilen.map((o) => (
                <tr key={o.urun}>
                  <td>{o.ad}</td>
                  <td className="sag">{sayi(sayiOku(miktar[o.urun]), 1)}</td>
                  <td className="sag">{sayi(o.katsayi)}</td>
                </tr>
              ))}
              {kaldirilan.map((n) => (
                <tr key={n.urun} className="soluk">
                  <td>{ogeler.find((o) => o.urun === n.urun)?.ad ?? n.urun}</td>
                  <td className="sag">talep geri çekilecek</td>
                  <td />
                </tr>
              ))}
              <tr className="toplam-satiri">
                <td>Toplam</td>
                <td className="sag">{sayi(toplam, 1)} dönüm</td>
                <td />
              </tr>
            </tbody>
          </table>
          {testKipi && carpan > 1 && (
            <div className="test-kutusu">
              <span>
                <strong>Test kipi ×{sayi(carpan)}:</strong> seçilen her ürün için {sayi(carpan - 1)} sentetik üretici aynı dönümü bildirmiş gibi
                eklenecek (toplam {sayi(toplam * (carpan - 1))} dönüm sentetik talep).
              </span>
            </div>
          )}
          <fieldset className="onaylar">
            <legend>Göndermeden önce lütfen onaylayın</legend>
            <Onay deger={onay.dogru} degis={(v) => setOnay({ ...onay, dogru: v })}>
              Girdiğim ürün ve dönüm bilgileri doğrudur ve kendi arazime aittir.
            </Onay>
            <Onay deger={onay.baglayici} degis={(v) => setOnay({ ...onay, baglayici: v })}>
              Bu bir <strong>ekim niyeti</strong> bildirimidir; ekim zorunluluğu getirmez. Sezon başlayana kadar değiştirebilir ya da
              geri çekebilirim.
            </Onay>
            <Onay deger={onay.kvkk} degis={(v) => setOnay({ ...onay, kvkk: v })}>
              Talebimin, kimliğim gizli kalacak şekilde yalnızca toplam olarak (il komisyonuyla en az 3, kurumlarla en az 5 üreticinin toplamı) paylaşılmasını ve
              uygunluk katsayılarının hesaplanmasında kullanılmasını kabul ediyorum (KVKK aydınlatma metni).
            </Onay>
          </fieldset>
          <div className="dugmeler sag">
            <button className="dugme ikincil buyuk" onClick={() => setAdim(1)}>
              ← Geri
            </button>
            <button className="dugme buyuk" disabled={!onay.dogru || !onay.baglayici || !onay.kvkk || bekle} onClick={gonder}>
              {bekle ? "Gönderiliyor…" : "Talebi gönder"}
            </button>
          </div>
        </Panel>
      )}

      {adim === 3 && (
        <Panel baslik="Talebiniz alındı">
          <div className="basari-kutusu">Teşekkürler. Talebiniz kaydedildi ve uygunluk katsayıları yeniden hesaplandı.</div>
          {testKipi && carpan > 1 && <TestSonucNotu il={il} carpan={carpan} />}
          <table className="tablo sade">
            <thead>
              <tr>
                <th>Ürün</th>
                <th className="sag">Dönüm</th>
                <th className="sag">Ülke üretimi beklentisi (önce → sonra)</th>
                <th className="sag">Katsayı (önce → sonra)</th>
              </tr>
            </thead>
            <tbody>
              {sonuc.map((s) => (
                <tr key={s.urun}>
                  <td>{s.ad}</td>
                  <td className="sag">{s.dekar ? sayi(s.dekar, 1) : "geri çekildi"}</td>
                  <td className="sag">
                    {s.bekliyor ? (
                      <span className="kucuk-yazi">ilde en az 3 üretici bildirince hesaba katılacak</span>
                    ) : (
                      <>
                        {isaretliYuzde(s.ulusalOnce, 3)} → <strong>{isaretliYuzde(s.ulusalSonra, 3)}</strong>
                      </>
                    )}
                  </td>
                  <td className="sag">
                    {sayi(s.once)} → <strong>{sayi(s.sonra)}</strong>
                    {s.once != null && s.sonra != null && s.sonra !== s.once && (
                      <span className={`fark ${s.sonra < s.once ? "dusus" : "artis"}`}>
                        {s.sonra < s.once ? "▼" : "▲"} {sayi(Math.abs(s.sonra - s.once))}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="yardim">
            Talebiniz ülke genelindeki üretim beklentisine eklendi (ortadaki sütun). Bir ürünü ne kadar çok kişi talep ederse
            beklenen fiyatı ve katsayısı o kadar düşer. Tek bir çiftçinin talebi katsayıyı çoğu zaman 1 puandan az değiştirir (katsayı
            tam sayıya yuvarlanır); binlerce talep biriktikçe etki büyür. Bu yüzden ne kadar çok üretici bildirirse tablo o kadar doğru olur.
          </p>
          <div className="dugmeler">
            <a className="dugme buyuk" href="#/ekim-talebi">
              Tabloya dön
            </a>
            <a className="dugme ikincil buyuk" href="#/">
              Ana sayfa
            </a>
          </div>
        </Panel>
      )}
    </div>
  );
}

function TestSonucNotu({ il, carpan }: { il: string; carpan: number }) {
  const [silindi, setSilindi] = useState<number | null>(null);
  return (
    <div className="test-kutusu">
      <span>
        <strong>Test kipi ×{sayi(carpan)}:</strong> aşağıdaki değişim, talebinizle birlikte {sayi(carpan - 1)} sentetik talebi de içerir.
      </span>
      {silindi == null ? (
        <button className="dugme kucuk ikincil" onClick={() => api.testSifirla(il).then((r) => setSilindi(r.silinen), () => setSilindi(-1))}>
          {il} test verisini sıfırla
        </button>
      ) : (
        <span className="kucuk-yazi">{silindi >= 0 ? `${sayi(silindi)} sentetik talep silindi.` : "Silinemedi."}</span>
      )}
    </div>
  );
}

const Onay = ({ deger, degis, children }: { deger: boolean; degis: (v: boolean) => void; children: ReactNode }) => (
  <label className="onay-kutusu">
    <input type="checkbox" checked={deger} onChange={(e) => degis(e.target.checked)} />
    <span>{children}</span>
  </label>
);

// ---------- 3. Üretim geçmişim ve arazilerim ----------
export function UretimGecmisi() {
  const u = useUretici();
  const hasatlar = useVeri(() => api.hasatlar(u.b), [u.b]);
  const urunler = useVeri(() => api.urunler(), []);
  const ad = (k: string) => urunler.veri?.ogeler.find((x) => x.kod === k)?.ad ?? k;
  const parsel = (id: number | null) => u.parseller.veri?.ogeler.find((p) => p.id === id)?.ad;
  const [form, setForm] = useState(false);
  const tum = [...(u.niyetler.veri?.ogeler ?? [])].sort((a, b) => b.sezon - a.sezon || a.urun.localeCompare(b.urun));
  return (
    <>
      <div className="sayfa-ust">
        <div>
          <h2>Üretim geçmişim ve arazilerim</h2>
          <p>Geçmiş hasatlarınızı girerseniz bölgenin gerçek verim bilgisi oluşur; size ve komşularınıza daha doğru öneri verilir.</p>
        </div>
        <button className="dugme buyuk" onClick={() => setForm(!form)}>
          {form ? "Formu kapat" : "+ Hasat ekle"}
        </button>
      </div>
      {form && (
        <HasatFormu
          u={u}
          urunler={urunler.veri?.ogeler ?? []}
          tamam={() => {
            setForm(false);
            hasatlar.yenile();
          }}
        />
      )}
      <Panel baslik="Hasatlarım">
        <HataKutusu hata={hasatlar.hata} />
        {hasatlar.veri && hasatlar.veri.ogeler.length === 0 && <p className="sessiz">Henüz hasat kaydı yok.</p>}
        {hasatlar.veri && hasatlar.veri.ogeler.length > 0 && (
          <div className="tablo-sar">
            <table className="tablo">
              <thead>
                <tr>
                  <th>Sezon</th>
                  <th>Ürün</th>
                  <th>Arazi</th>
                  <th className="sag">Dönüm</th>
                  <th className="sag">Üretim (kg)</th>
                  <th className="sag">Verim (kg/dönüm)</th>
                  <th className="sag">Satış fiyatı (TL/kg)</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {hasatlar.veri.ogeler.map((h) => (
                  <tr key={h.id}>
                    <td data-etiket="Sezon">{h.sezon}</td>
                    <td data-etiket="Ürün">{ad(h.urun)}</td>
                    <td data-etiket="Arazi">{parsel(h.parsel_id) ?? "—"}</td>
                    <td data-etiket="Dönüm" className="sag">{sayi(h.dekar, 1)}</td>
                    <td data-etiket="Üretim (kg)" className="sag">{sayi(h.uretim_kg)}</td>
                    <td data-etiket="Verim" className="sag">{sayi(h.verim_kg_da)}</td>
                    <td data-etiket="Satış fiyatı" className="sag">{sayi(h.satis_fiyati_tl_kg, 2)}</td>
                    <td className="sag">
                      <SilDugmesi soru="Bu hasat kaydı silinsin mi?" sil={() => api.hasatSil(u.b, h.id).then(hasatlar.yenile)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <div className="iki-sutun">
        <Panel baslik="Ekim taleplerim (tüm sezonlar)">
          {tum.length === 0 && <p className="sessiz">Henüz talep göndermediniz.</p>}
          <ul className="sade-liste">
            {tum.map((n) => (
              <li key={n.id} className={n.durum !== "aktif" ? "soluk" : ""}>
                <strong>{n.sezon}</strong> · {ad(n.urun)} · {sayi(n.dekar, 1)} dönüm · {n.il}
                {n.durum !== "aktif" ? " · geri çekildi" : ""} <span className="kucuk-yazi">({n.kanal === "sms" ? "SMS" : "uygulama"}, {tarih(n.guncelleme)})</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel baslik="Arazilerim" sag={<a href="#/bilgilerim">Düzenle</a>}>
          <ParselTablosu parseller={u.parseller.veri?.ogeler ?? []} />
        </Panel>
      </div>
    </>
  );
}

function HasatFormu({ u, urunler, tamam }: { u: Ureticiler; urunler: { kod: string; ad: string }[]; tamam: () => void }) {
  const [f, setF] = useState({ sezon: "2026", urun: "", dekar: "", uretim: "", fiyat: "", parsel: "" });
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const n = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
  const kaydet = async (e: FormEvent) => {
    e.preventDefault();
    setHata(null);
    try {
      await api.hasatEkle(u.b, {
        sezon: Number(f.sezon),
        urun: f.urun,
        dekar: n(f.dekar) ?? 0,
        uretim_kg: n(f.uretim),
        satis_fiyati_tl_kg: n(f.fiyat),
        parsel_id: f.parsel ? Number(f.parsel) : null,
      });
      tamam();
    } catch (e) {
      setHata(e as ApiHatasi);
    }
  };
  return (
    <Panel baslik="Hasat ekle">
      <HataKutusu hata={hata} />
      <form className="form izgara-form" onSubmit={kaydet}>
        <label>
          Sezon (yıl)
          <select value={f.sezon} onChange={(e) => setF({ ...f, sezon: e.target.value })}>
            {[2026, 2025, 2024, 2023, 2022].map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label>
          Ürün
          <select value={f.urun} onChange={(e) => setF({ ...f, urun: e.target.value })} required>
            <option value="">Seçin</option>
            {urunler.map((x) => (
              <option key={x.kod} value={x.kod}>
                {x.ad}
              </option>
            ))}
          </select>
        </label>
        <label>
          Arazi (isteğe bağlı)
          <select value={f.parsel} onChange={(e) => setF({ ...f, parsel: e.target.value })}>
            <option value="">—</option>
            {(u.parseller.veri?.ogeler ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.ad}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ekilen alan (dönüm)
          <input inputMode="decimal" value={f.dekar} onChange={(e) => setF({ ...f, dekar: e.target.value })} required />
        </label>
        <label>
          Toplam ürün (kg)
          <input inputMode="decimal" value={f.uretim} onChange={(e) => setF({ ...f, uretim: e.target.value })} />
        </label>
        <label>
          Satış fiyatı (TL/kg)
          <input inputMode="decimal" value={f.fiyat} onChange={(e) => setF({ ...f, fiyat: e.target.value })} />
        </label>
        <div className="dugmeler">
          <button className="dugme buyuk">Kaydet</button>
        </div>
      </form>
    </Panel>
  );
}

function ParselTablosu({ parseller, sil }: { parseller: ParselCikti[]; sil?: (id: number) => Promise<unknown> }) {
  if (parseller.length === 0) return <p className="sessiz">Henüz arazi yok.</p>;
  return (
    <table className="tablo sade">
      <thead>
        <tr>
          <th>Arazi adı</th>
          <th>İl / ilçe</th>
          <th className="sag">Dönüm</th>
          <th>Sulama</th>
          {sil && <th />}
        </tr>
      </thead>
      <tbody>
        {parseller.map((p) => (
          <tr key={p.id}>
            <td>{p.ad}</td>
            <td>
              {p.il ?? "—"}
              {p.ilce ? ` / ${p.ilce}` : ""}
            </td>
            <td className="sag">{sayi(p.dekar, 1)}</td>
            <td>{p.sulu ? "💧 Sulu" : "☀ Kuru"}</td>
            {sil && (
              <td className="sag">
                <SilDugmesi soru={`"${p.ad}" silinsin mi?`} sil={() => sil(p.id)} />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SilDugmesi({ soru, sil }: { soru: string; sil: () => Promise<unknown> }) {
  const [emin, setEmin] = useState(false);
  if (!emin)
    return (
      <button className="metin-dugme" onClick={() => setEmin(true)}>
        Sil
      </button>
    );
  return (
    <span className="emin-misin">
      {soru}{" "}
      <button className="dugme kucuk tehlike" onClick={() => sil().finally(() => setEmin(false))}>
        Evet, sil
      </button>{" "}
      <button className="dugme kucuk ikincil" onClick={() => setEmin(false)}>
        Hayır
      </button>
    </span>
  );
}

// ---------- 4. Bilgilerim ----------
export function Bilgilerim() {
  const u = useUretici();
  const { yeniKayit, guncelle, kapat } = useAcikOturum();
  if (u.profil.yukleniyor || !u.profil.veri) return <Yukleniyor />;
  return (
    <>
      <div className="sayfa-ust">
        <div>
          <h2>Bilgilerim</h2>
          <p>Kişisel bilgileriniz yalnızca size gösterilir. Komisyon ve kurumlar sizi tek tek göremez, yalnızca toplamları görür.</p>
        </div>
      </div>
      {yeniKayit && (
        <div className="bilgi-kutusu">
          <strong>Hoş geldiniz!</strong> Başlamak için ilinizi ve en az bir arazinizi girin.
        </div>
      )}
      <div className="iki-sutun">
        <div>
          <ProfilFormu b={u.b} p={u.profil.veri} kaydedildi={() => (u.profil.yenile(), guncelle({ yeniKayit: false }))} />
          <EpostaPaneli b={u.b} p={u.profil.veri} degisti={u.profil.yenile} />
        </div>
        <ParselYonetimi u={u} />
      </div>
      <Panel baslik="Hesabımı sil">
        <p>Hesabınızı silerseniz telefon kaydınız, arazileriniz ve hasatlarınız silinir. Talepleriniz yalnızca kimliksiz toplam olarak kalır.</p>
        <SilDugmesi soru="Hesabınız kalıcı olarak silinsin mi?" sil={() => api.hesapSil(u.b).then(kapat)} />
      </Panel>
    </>
  );
}

function ProfilFormu({ b, p, kaydedildi }: { b: string; p: Profil; kaydedildi: () => void }) {
  const [f, setF] = useState({
    ad_soyad: p.ad_soyad ?? "",
    ikamet: p.ikamet ?? "",
    il: p.il ?? "",
    ilce: p.ilce ?? "",
    onay: p.veri_paylasim_onayi ?? false,
  });
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [tamam, setTamam] = useState(false);
  const kaydet = async (e: FormEvent) => {
    e.preventDefault();
    setHata(null);
    setTamam(false);
    try {
      await api.profilGuncelle(b, {
        ad_soyad: f.ad_soyad.trim() || null,
        ikamet: f.ikamet.trim() || null,
        il: f.il || null,
        ilce: f.ilce.trim() || null,
        veri_paylasim_onayi: f.onay,
      });
      setTamam(true);
      kaydedildi();
    } catch (e) {
      setHata(e as ApiHatasi);
    }
  };
  return (
    <Panel baslik="Kişisel ve ikamet bilgileri">
      <HataKutusu hata={hata} />
      {tamam && <div className="basari-kutusu">Bilgileriniz kaydedildi.</div>}
      <form className="form buyuk-form" onSubmit={kaydet}>
        <label>
          Adınız soyadınız <span className="kucuk-yazi">(isteğe bağlı)</span>
          <input value={f.ad_soyad} maxLength={100} onChange={(e) => setF({ ...f, ad_soyad: e.target.value })} autoComplete="name" />
        </label>
        <label>
          İl
          <select value={f.il} onChange={(e) => setF({ ...f, il: e.target.value })} required>
            <option value="">Seçin</option>
            {ILLER.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          İlçe
          <input value={f.ilce} maxLength={60} onChange={(e) => setF({ ...f, ilce: e.target.value })} />
        </label>
        <label>
          Köy / mahalle, adres <span className="kucuk-yazi">(isteğe bağlı)</span>
          <input value={f.ikamet} maxLength={200} onChange={(e) => setF({ ...f, ikamet: e.target.value })} autoComplete="street-address" />
        </label>
        <label className="onay-kutusu">
          <input type="checkbox" checked={f.onay} onChange={(e) => setF({ ...f, onay: e.target.checked })} />
          <span>Hasat bilgilerimin, kimliğim gizli kalarak bölge verim istatistiğinde kullanılmasına izin veriyorum.</span>
        </label>
        <button className="dugme buyuk">Kaydet</button>
      </form>
    </Panel>
  );
}

function EpostaPaneli({ b, p, degisti }: { b: string; p: Profil; degisti: () => void }) {
  const [eposta, setEposta] = useState(p.eposta ?? "");
  const [kod, setKod] = useState("");
  const [bekliyor, setBekliyor] = useState(!!p.eposta && !p.eposta_dogrulandi);
  const [not, setNot] = useState("");
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    setHata(null);
    try {
      const c = await api.epostaEkle(b, eposta);
      setNot(c.gelistirme_kodu ? `${c.mesaj} Deneme sürümü: e-posta gönderilmedi, kod kendiliğinden yazıldı.` : c.mesaj);
      setKod(c.gelistirme_kodu ?? "");
      setBekliyor(true);
    } catch (e) {
      setHata(e as ApiHatasi);
    }
  };
  const dogrula = async (e: FormEvent) => {
    e.preventDefault();
    setHata(null);
    try {
      await api.epostaDogrula(b, kod);
      setBekliyor(false);
      setNot("");
      degisti();
    } catch (e) {
      setHata(e as ApiHatasi);
    }
  };
  return (
    <Panel baslik="E-posta ile giriş">
      {p.eposta_dogrulandi && !bekliyor ? (
        <p>
          <span className="karar-rozet karar-cok">Doğrulandı</span> <strong>{p.eposta}</strong>: bu adresle de giriş yapabilirsiniz.
        </p>
      ) : (
        <p className="kucuk-yazi">E-posta eklerseniz telefonunuz yanınızda olmadığında da hesabınıza girebilirsiniz.</p>
      )}
      <HataKutusu hata={hata} />
      {!bekliyor ? (
        <form className="form satir-form" onSubmit={gonder}>
          <label>
            E-posta adresi
            <input type="email" value={eposta} maxLength={254} onChange={(e) => setEposta(e.target.value)} required />
          </label>
          <button className="dugme">{p.eposta_dogrulandi ? "Değiştir" : "Doğrulama kodu gönder"}</button>
        </form>
      ) : (
        <form className="form satir-form" onSubmit={dogrula}>
          {not && <p className="bilgi">{not}</p>}
          <label>
            {eposta || p.eposta} adresine gelen kod
            <input inputMode="numeric" value={kod} onChange={(e) => setKod(e.target.value)} required />
          </label>
          <div className="dugmeler">
            <button type="button" className="dugme ikincil" onClick={() => setBekliyor(false)}>
              Geri
            </button>
            <button className="dugme">Doğrula</button>
          </div>
        </form>
      )}
    </Panel>
  );
}

function ParselYonetimi({ u }: { u: Ureticiler }) {
  const [f, setF] = useState({ ad: "", dekar: "", il: u.profil.veri?.il ?? "", ilce: u.profil.veri?.ilce ?? "", sulu: false });
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const ekle = async (e: FormEvent) => {
    e.preventDefault();
    setHata(null);
    try {
      await api.parselEkle(u.b, {
        ad: f.ad.trim(),
        dekar: Number(f.dekar.replace(",", ".")),
        il: f.il || null,
        ilce: f.ilce.trim() || null,
        sulu: f.sulu,
      });
      setF({ ...f, ad: "", dekar: "" });
      u.parseller.yenile();
    } catch (e) {
      setHata(e as ApiHatasi);
    }
  };
  return (
    <Panel baslik={`Arazilerim · toplam ${sayi(u.arazi, 1)} dönüm`}>
      <ParselTablosu parseller={u.parseller.veri?.ogeler ?? []} sil={(id) => api.parselSil(u.b, id).then(u.parseller.yenile)} />
      <h3 className="ara-baslik">Yeni arazi ekle</h3>
      <HataKutusu hata={hata} />
      <form className="form buyuk-form" onSubmit={ekle}>
        <label>
          Arazinin adı <span className="kucuk-yazi">(örneğin "Çeşme başı tarla")</span>
          <input value={f.ad} maxLength={60} onChange={(e) => setF({ ...f, ad: e.target.value })} required />
        </label>
        <label>
          Büyüklüğü (dönüm)
          <input inputMode="decimal" value={f.dekar} onChange={(e) => setF({ ...f, dekar: e.target.value })} required />
        </label>
        <label>
          Arazinin ili <span className="kucuk-yazi">(ikametinizden farklı olabilir)</span>
          <select value={f.il} onChange={(e) => setF({ ...f, il: e.target.value })}>
            {ILLER.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          İlçe
          <input value={f.ilce} maxLength={60} onChange={(e) => setF({ ...f, ilce: e.target.value })} />
        </label>
        <fieldset className="arazi-turu-secimi">
          <legend>Arazi türü</legend>
          <label className={`tur-kutusu ${f.sulu ? "secili" : ""}`}>
            <input type="radio" name="tur" checked={f.sulu} onChange={() => setF({ ...f, sulu: true })} />
            <span>
              <strong>💧 Sulu</strong>
              <span className="kucuk-yazi">Kuyu, kanal ya da damla sulama var. Sebze, mısır, patates, pancar ekilebilir.</span>
            </span>
          </label>
          <label className={`tur-kutusu ${!f.sulu ? "secili" : ""}`}>
            <input type="radio" name="tur" checked={!f.sulu} onChange={() => setF({ ...f, sulu: false })} />
            <span>
              <strong>☀ Kuru (yağmura bağlı)</strong>
              <span className="kucuk-yazi">Sulama yok. Buğday, arpa, nohut, ayçiçeği gibi ürünler önerilir.</span>
            </span>
          </label>
        </fieldset>
        <button className="dugme buyuk">Araziyi ekle</button>
      </form>
    </Panel>
  );
}
