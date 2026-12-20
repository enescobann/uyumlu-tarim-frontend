// Test kipi (yalnız demo sunucusu): bir ekim talebini N ayrı üretici bildirmiş gibi çoğaltıp göstergenin,
// ulusal üretimin, fiyatın ve uygunluk katsayısının nasıl değiştiğini tek seferde gözlemlemek için.
// Eklenen talepler sentetiktir; gerçek kayıtlarla karışmaz ve buradan tek tuşla silinir.
import { useEffect, useState } from "react";
import { ApiHatasi, api, saglikBilgisi, type Anlik, type TopluNiyetCevabi } from "../api";
import { durumE, isaretliYuzde, KODROTA_URUNLERI, sayi } from "../bicim";
import { HataKutusu, Panel, Rozet, Yukleniyor, useVeri } from "../ortak";
import { IlSecici, UrunSecici } from "./TicariVeriler";

/** Sunucu test kipini açtı mı? (demo modunda açık, canlıda kapalı). Bilinmiyorken null. */
export function useTestKipi(): boolean | null {
  const [acik, setAcik] = useState<boolean | null>(null);
  useEffect(() => {
    let iptal = false;
    saglikBilgisi()
      .then((s) => !iptal && setAcik(!!s.test_kipi))
      .catch(() => !iptal && setAcik(false));
    return () => {
      iptal = true;
    };
  }, []);
  return acik;
}

export const CARPAN_SECENEKLERI = [1, 10, 100, 500, 1000];
const EN_FAZLA_CARPAN = 5000;

/** Talep formunda: "bu talebi kaç üretici bildirmiş gibi say" alanı (yalnız test kipinde görünür). */
export function TestCarpani({ carpan, setCarpan }: { carpan: number; setCarpan: (n: number) => void }) {
  return (
    <div className="test-kutusu">
      <div>
        <strong>Test kipi</strong> <span className="kucuk-yazi">(yalnız demo sunucusunda)</span>
        <p className="kucuk-yazi">
          Talebiniz <strong>×{sayi(carpan)}</strong> sayılır: her ürün için {carpan > 1 ? sayi(carpan - 1) : "hiç"} sentetik üretici daha aynı
          dönümü bildirmiş gibi eklenir. Tek talep katsayıyı çoğu zaman 1 puandan az oynatır; çarpanla doygunluğun nasıl biriktiğini görebilirsiniz.
        </p>
      </div>
      <div className="secici" role="group" aria-label="Test çarpanı">
        {CARPAN_SECENEKLERI.map((c) => (
          <button key={c} type="button" className={carpan === c ? "secili" : ""} onClick={() => setCarpan(c)}>
            ×{sayi(c)}
          </button>
        ))}
      </div>
      <label className="donum-girdi">
        <span className="gizli-etiket">Özel çarpan</span>
        <input
          inputMode="numeric"
          value={String(carpan)}
          onChange={(e) => setCarpan(Math.min(EN_FAZLA_CARPAN, Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1)))}
        />
        <span>kat</span>
      </label>
    </div>
  );
}

type Adim = TopluNiyetCevabi & { no: number; dekar: number };

const fiyatFarki = (a: Anlik, b: Anlik) =>
  a.fiyat_orta_tl_kg && b.fiyat_orta_tl_kg ? b.fiyat_orta_tl_kg / a.fiyat_orta_tl_kg - 1 : null;

function Fark({ once, sonra, basamak = 0, ters = false }: { once: number | null; sonra: number | null; basamak?: number; ters?: boolean }) {
  if (once == null || sonra == null || Math.abs(sonra - once) < 10 ** -basamak / 2) return null;
  const dusus = sonra < once;
  return (
    <span className={`fark ${dusus !== ters ? "dusus" : "artis"}`}>
      {dusus ? "▼" : "▲"} {sayi(Math.abs(sonra - once), basamak)}
    </span>
  );
}

/** Komisyon ve kurumsal panellerde "Test Kipi" sekmesi. */
export function TestKipiSayfa({ varsayilanIl }: { varsayilanIl: string }) {
  const acik = useTestKipi();
  const [il, setIl] = useState(varsayilanIl || "Burdur");
  const [urun, setUrun] = useState("karpuz");
  const [dekar, setDekar] = useState("40");
  const [carpan, setCarpan] = useState(100);
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState<ApiHatasi | null>(null);
  const [adimlar, setAdimlar] = useState<Adim[]>([]);
  const durum = useVeri(() => (acik ? api.testDurum() : Promise.resolve(null)), [acik]);

  if (acik === null) return <Yukleniyor />;
  if (!acik)
    return (
      <Panel baslik="Test kipi kapalı">
        <p>Bu sunucu canlı modda çalışıyor; sentetik talep eklenemez. Test kipi yalnız demo sunucusunda açıktır.</p>
      </Panel>
    );

  const dekarSayi = Number(dekar.replace(",", "."));
  const gecerli = Number.isFinite(dekarSayi) && dekarSayi >= 0.1 && dekarSayi <= 20000;
  const urunAdi = (k: string) => KODROTA_URUNLERI.find((u) => u.kod === k)?.ad ?? k;

  const uygula = async () => {
    setBekle(true);
    setHata(null);
    try {
      const c = await api.testTopluNiyet({ il, urun, dekar: dekarSayi, carpan });
      setAdimlar((a) => [{ ...c, no: a.length + 1, dekar: dekarSayi }, ...a]);
      durum.yenile();
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };
  const sifirla = async (i?: string, u?: string) => {
    setBekle(true);
    setHata(null);
    try {
      await api.testSifirla(i, u);
      setAdimlar((a) => a.filter((x) => (i && x.il !== i) || (u && x.urun !== u)));
      durum.yenile();
    } catch (e) {
      setHata(e as ApiHatasi);
    } finally {
      setBekle(false);
    }
  };

  const son = adimlar[0];
  return (
    <>
      <div className="uyari-kutusu">
        <strong>Test kipi · sentetik veri.</strong> Buradan eklenen talepler gerçek üreticilere ait değildir; demo sunucusunda doygunluğun
        nasıl biriktiğini göstermek içindir. İl katılım oranını değiştirmezler (her biri, ildeki gerçek bir katılımcı gibi il geneline ölçeklenir) ve “Test
        verisini sıfırla” ile tamamen silinir.
      </div>
      <Panel baslik="Toplu talep ekle" aciklama="Seçilen il ve üründe, aynı dönümü bildiren N ayrı üretici eklenir. Sonuç, eklemeden önceki ve sonraki durumu yan yana gösterir.">
        <div className="filtre-seridi">
          <IlSecici il={il} setIl={setIl} />
          <UrunSecici urun={urun} setUrun={setUrun} />
          <label className="satir-secici">
            Üretici başına dönüm
            <input className="kisa-girdi" inputMode="decimal" value={dekar} onChange={(e) => setDekar(e.target.value.replace(/[^0-9.,]/g, ""))} />
          </label>
        </div>
        <TestCarpani carpan={carpan} setCarpan={setCarpan} />
        <HataKutusu hata={hata} />
        <div className="dugmeler">
          <button className="dugme buyuk" disabled={!gecerli || bekle} onClick={uygula}>
            {bekle ? "Hesaplanıyor…" : `${sayi(carpan)} üretici × ${sayi(dekarSayi || 0, 1)} dönüm ekle`}
          </button>
          <span className="kucuk-yazi">
            Toplam {sayi(carpan * (dekarSayi || 0))} dönüm · {il} · {urunAdi(urun)}
          </span>
        </div>
      </Panel>

      {son && (
        <Panel baslik={`Son adım: ${son.il} · ${urunAdi(son.urun)} · +${sayi(son.eklenen)} üretici`}>
          <div className="tablo-sar">
            <table className="tablo">
              <thead>
                <tr>
                  <th>Gösterge</th>
                  <th className="sag">Önce</th>
                  <th className="sag">Sonra</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>İldeki durum</td>
                  <td className="sag"><Rozet sinif={durumE(son.once.durum).sinif}>{durumE(son.once.durum).ad}</Rozet></td>
                  <td className="sag"><Rozet sinif={durumE(son.sonra.durum).sinif}>{durumE(son.sonra.durum).ad}</Rozet></td>
                </tr>
                <tr>
                  <td>Tahmini ekim alanı / geçen yıl</td>
                  <td className="sag">{son.once.oran != null ? `${sayi(son.once.oran, 2)}×` : "—"}</td>
                  <td className="sag"><strong>{son.sonra.oran != null ? `${sayi(son.sonra.oran, 2)}×` : "—"}</strong></td>
                </tr>
                <tr>
                  <td>Talep bildiren üretici</td>
                  <td className="sag">{sayi(son.once.niyet_ciftci)}</td>
                  <td className="sag"><strong>{sayi(son.sonra.niyet_ciftci)}</strong></td>
                </tr>
                <tr>
                  <td>İlde tahmini ekim alanı (dönüm)</td>
                  <td className="sag">{sayi(son.once.tahmini_dekar)}</td>
                  <td className="sag"><strong>{sayi(son.sonra.tahmini_dekar)}</strong> <span className="kucuk-yazi">geçen yıl {sayi(son.sonra.baz_dekar)}</span></td>
                </tr>
                <tr>
                  <td>Ülke üretimi beklentisi</td>
                  <td className="sag">{isaretliYuzde(son.once.ulusal_uretim_degisimi, 2)}</td>
                  <td className="sag"><strong>{isaretliYuzde(son.sonra.ulusal_uretim_degisimi, 2)}</strong></td>
                </tr>
                <tr>
                  <td>Beklenen üretici fiyatı (orta, TL/kg)</td>
                  <td className="sag">{sayi(son.once.fiyat_orta_tl_kg, 2)}</td>
                  <td className="sag">
                    <strong>{sayi(son.sonra.fiyat_orta_tl_kg, 2)}</strong>{" "}
                    {fiyatFarki(son.once, son.sonra) != null && <span className="kucuk-yazi">({isaretliYuzde(fiyatFarki(son.once, son.sonra), 1)})</span>}
                  </td>
                </tr>
                <tr>
                  <td>Uygunluk katsayısı (dengeli profil)</td>
                  <td className="sag">{sayi(son.once.katsayi)}</td>
                  <td className="sag">
                    <strong>{sayi(son.sonra.katsayi)}</strong> <Fark once={son.once.katsayi} sonra={son.sonra.katsayi} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="yardim">{son.sonra.aciklama}</p>
        </Panel>
      )}

      {adimlar.length > 1 && (
        <Panel baslik="Bu oturumdaki adımlar" aciklama="Aynı il ve ürüne art arda talep ekledikçe doygunluğun birikimi: oran büyüdükçe fiyat ve katsayı düşer.">
          <div className="tablo-sar">
            <table className="tablo">
              <thead>
                <tr>
                  <th>#</th>
                  <th>İl · ürün</th>
                  <th className="sag">Eklenen</th>
                  <th className="sag">Duran test talebi</th>
                  <th className="sag">Oran</th>
                  <th className="sag">Ülke üretimi</th>
                  <th className="sag">Fiyat (TL/kg)</th>
                  <th className="sag">Katsayı</th>
                </tr>
              </thead>
              <tbody>
                {adimlar.map((a) => (
                  <tr key={a.no}>
                    <td data-etiket="#">{a.no}</td>
                    <td data-etiket="İl · ürün">{a.il} · {urunAdi(a.urun)}</td>
                    <td data-etiket="Eklenen" className="sag">{sayi(a.eklenen)} × {sayi(a.dekar, 1)} da</td>
                    <td data-etiket="Duran" className="sag">{sayi(a.test_niyeti_toplam)}</td>
                    <td data-etiket="Oran" className="sag">{a.sonra.oran != null ? `${sayi(a.sonra.oran, 2)}×` : "—"}</td>
                    <td data-etiket="Ülke üretimi" className="sag">{isaretliYuzde(a.sonra.ulusal_uretim_degisimi, 2)}</td>
                    <td data-etiket="Fiyat" className="sag">{sayi(a.sonra.fiyat_orta_tl_kg, 2)}</td>
                    <td data-etiket="Katsayı" className="sag">
                      {sayi(a.once.katsayi)} → <strong>{sayi(a.sonra.katsayi)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel
        baslik="Sunucuda duran test verisi"
        sag={
          <button className="dugme kucuk ikincil" disabled={bekle || !durum.veri?.toplam_niyet} onClick={() => sifirla()}>
            Tüm test verisini sıfırla
          </button>
        }
      >
        <HataKutusu hata={durum.hata} yenile={durum.yenile} />
        {!durum.veri ? (
          <Yukleniyor />
        ) : durum.veri.toplam_niyet === 0 ? (
          <p className="kucuk-yazi">Test verisi yok: tüm göstergeler önceden yüklenmiş senaryo verisiyle hesaplanıyor.</p>
        ) : (
          <table className="tablo sade">
            <thead>
              <tr>
                <th>İl</th>
                <th>Ürün</th>
                <th className="sag">Test talebi</th>
                <th className="sag">Toplam dönüm</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {durum.veri.kalemler.map((k) => (
                <tr key={`${k.il}-${k.urun}`}>
                  <td>{k.il}</td>
                  <td>{urunAdi(k.urun)}</td>
                  <td className="sag">{sayi(k.niyet)}</td>
                  <td className="sag">{sayi(k.dekar)}</td>
                  <td className="sag">
                    <button className="metin-dugme" disabled={bekle} onClick={() => sifirla(k.il, k.urun)}>
                      sil
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </>
  );
}
