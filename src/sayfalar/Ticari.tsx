import { useState } from "react";
import { api } from "../api";
import { KODROTA_URUNLERI, sayi, yuzde } from "../bicim";
import { HataKutusu, Kutucuk, YatayCubuklar, Yukleniyor, useVeri } from "../ortak";

const DEMO_ANAHTAR = "ue_demo_anahtar_yalnizca_yerel";

export default function Ticari() {
  const [anahtar, setAnahtar] = useState(() => sessionStorage.getItem("ue_api_anahtari") ?? "");
  const [girilen, setGirilen] = useState(anahtar);
  const [urun, setUrun] = useState("patates");
  const v = useVeri(anahtar ? () => api.uretimGorunumu(anahtar, urun) : null, [anahtar, urun]);
  const g = v.veri;

  return (
    <>
      <section className="kahraman">
        <h1>Kurumsal üretim görünümü</h1>
        <p>
          Sanayici, hal ve alıcılar için: sezon başında ulusal üretim tahmini, çiftçi niyetleriyle güncellenmiş üretim,
          bölge dağılımı ve fiyat aralığı. API anahtarıyla, ücretli erişim.
        </p>
        <form
          className="filtreler"
          onSubmit={(e) => {
            e.preventDefault();
            sessionStorage.setItem("ue_api_anahtari", girilen);
            setAnahtar(girilen);
          }}
        >
          <label className="genis">
            API anahtarı
            <input value={girilen} onChange={(e) => setGirilen(e.target.value)} type="password" autoComplete="off" />
          </label>
          <button className="dugme">Bağlan</button>
          {import.meta.env.DEV && (
            <button type="button" className="metin-dugme" onClick={() => setGirilen(DEMO_ANAHTAR)}>
              yerel demo anahtarı
            </button>
          )}
        </form>
        {anahtar && (
          <div className="secici sarili" role="radiogroup" aria-label="Ürün">
            {KODROTA_URUNLERI.map((u) => (
              <button key={u.kod} role="radio" aria-checked={urun === u.kod} className={urun === u.kod ? "secili" : ""} onClick={() => setUrun(u.kod)}>
                {u.ad}
              </button>
            ))}
          </div>
        )}
      </section>

      <HataKutusu hata={v.hata} yenile={v.yenile} />
      {v.yukleniyor && !g && <Yukleniyor />}

      {g && (
        <div className={v.yukleniyor ? "soluk" : ""}>
          <section className="kart">
            <div className="kart-baslik">
              <h2>
                {g.ad} · {g.sezon} sezonu ulusal üretim
              </h2>
            </div>
            {g.uretim_t && (
              <div className="aralik">
                <div>
                  <span>alt</span>
                  <strong>{sayi(g.uretim_t.alt / 1000)}</strong>
                </div>
                <div className="orta">
                  <span>beklenen</span>
                  <strong>{sayi(g.uretim_t.orta / 1000)} bin ton</strong>
                </div>
                <div>
                  <span>üst</span>
                  <strong>{sayi(g.uretim_t.ust / 1000)}</strong>
                </div>
              </div>
            )}
            <div className="kutucuklar">
              <Kutucuk ad="Geçen yıl" deger={g.onceki_yil_t != null ? `${sayi(g.onceki_yil_t / 1000)} bin t` : "—"} />
              <Kutucuk
                ad="Niyetlerle güncellenmiş"
                deger={g.niyet_duzeltmeli_uretim_t != null ? `${sayi(g.niyet_duzeltmeli_uretim_t / 1000)} bin t` : "—"}
                alt={`niyet kapsamı ${yuzde(g.niyet_kapsami, 2)}`}
              />
              <Kutucuk ad="Ekim alanı" deger={g.alan_ha != null ? `${sayi(g.alan_ha / 1000)} bin ha` : "—"} />
              <Kutucuk ad="Verim" deger={g.verim_t_ha != null ? `${sayi(g.verim_t_ha, 1)} t/ha` : "—"} />
              <Kutucuk
                ad="Üretici fiyatı"
                deger={g.fiyat_tl_kg ? `${sayi(g.fiyat_tl_kg.orta, 1)} TL/kg` : "—"}
                alt={g.fiyat_tl_kg ? `${sayi(g.fiyat_tl_kg.alt, 1)}–${sayi(g.fiyat_tl_kg.ust, 1)}` : undefined}
              />
              <Kutucuk ad="Fiyat esnekliği" deger={sayi(g.esneklik, 2)} alt="üretim %1 artınca fiyat değişimi (%)" />
            </div>
            <p className="dipnot">
              {g.yontem}
              {g.geriye_donuk_hata && <> · {g.geriye_donuk_hata}</>}
            </p>
          </section>

          <section className="kart">
            <h2>Bölgelere göre üretim payı</h2>
            <YatayCubuklar satirlar={g.bolgeler.slice(0, 12).map((b) => ({ ad: b.bolge, deger: b.uretim_payi }))} bicim={(x) => yuzde(x, 1)} />
            <div className="tablo-sar">
              <table className="tablo">
                <thead>
                  <tr>
                    <th>Bölge</th>
                    <th className="sag">Pay</th>
                    <th className="sag">Verim (kg/da)</th>
                    <th className="sag">Ülkeye göre</th>
                    <th className="sag">Kurak yıl kaybı</th>
                  </tr>
                </thead>
                <tbody>
                  {g.bolgeler.slice(0, 12).map((b) => (
                    <tr key={b.bolge_kodu}>
                      <td>
                        <span className="sessiz">{b.bolge_kodu}</span> {b.bolge}
                      </td>
                      <td className="sag">{yuzde(b.uretim_payi, 1)}</td>
                      <td className="sag">{sayi(b.verim_kg_da)}</td>
                      <td className="sag">{b.goreli_verim != null ? `${sayi(b.goreli_verim, 2)}×` : "—"}</td>
                      <td className="sag">{b.kurak_yil_kaybi != null ? yuzde(b.kurak_yil_kaybi) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
