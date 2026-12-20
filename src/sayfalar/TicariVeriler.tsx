// Ticari / kurumsal veriler. Kurumsal müşteri API anahtarıyla, il komisyonu kendi oturumuyla görür.
import { useState } from "react";
import { api, type Yetki } from "../api";
import { ayAdi, durumE, guvenE, ILLER, isaretliYuzde, KODROTA_URUNLERI, sayi, tarih, yuzde } from "../bicim";
import { AnahtarDeger, HataKutusu, IstatistikKarti, Panel, Rozet, Simge, YatayCubuklar, Yukleniyor, useVeri } from "../ortak";

export function UrunSecici({ urun, setUrun }: { urun: string; setUrun: (u: string) => void }) {
  return (
    <label className="satir-secici">
      Ürün
      <select value={urun} onChange={(e) => setUrun(e.target.value)}>
        {KODROTA_URUNLERI.map((u) => (
          <option key={u.kod} value={u.kod}>
            {u.ad}
          </option>
        ))}
      </select>
    </label>
  );
}

export function IlSecici({ il, setIl, bos }: { il: string; setIl: (i: string) => void; bos?: string }) {
  return (
    <label className="satir-secici">
      İl
      <select value={il} onChange={(e) => setIl(e.target.value)}>
        {bos && <option value="">{bos}</option>}
        {ILLER.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}

/** Ulusal üretim görünümü: sezon üretim tahmini (aralık), niyetlerle güncellenmiş üretim, bölge dağılımı. */
export function UlusalUretim({ y, urun }: { y: Yetki; urun: string }) {
  const v = useVeri(() => api.uretimGorunumu(y, urun), [y.anahtar, y.belirtec, urun]);
  const g = v.veri;
  if (v.hata) return <HataKutusu hata={v.hata} yenile={v.yenile} />;
  if (!g) return <Yukleniyor />;
  const fark = g.onceki_yil_t && g.uretim_t ? g.uretim_t.orta / g.onceki_yil_t - 1 : null;
  return (
    <div className={v.yukleniyor ? "soluk" : ""}>
      <div className="istatistikler">
        <IstatistikKarti
          vurgulu
          baslik={`${g.sezon ?? ""} beklenen üretim`}
          alt={g.uretim_t ? `${sayi(g.uretim_t.alt / 1000)}–${sayi(g.uretim_t.ust / 1000)} bin ton aralığı` : undefined}
          deger={g.uretim_t ? `${sayi(g.uretim_t.orta / 1000)} bin t` : "—"}
          simge={Simge.cubuk}
        />
        <IstatistikKarti baslik={g.onceki_yil_kaynagi ? `Geçen yıl · ${g.onceki_yil_kaynagi}` : "Geçen yıl"} alt={fark != null ? `${g.sezon ?? "bu yıl"} tahmini ${isaretliYuzde(fark)}` : undefined} deger={g.onceki_yil_t != null ? `${sayi(g.onceki_yil_t / 1000)} bin t` : "—"} simge={Simge.belge} />
        <IstatistikKarti
          baslik="Niyetlerle güncellenmiş"
          alt={`niyet kapsamı ${yuzde(g.niyet_kapsami, 2)}`}
          deger={g.niyet_duzeltmeli_uretim_t != null ? `${sayi(g.niyet_duzeltmeli_uretim_t / 1000)} bin t` : "—"}
          simge={Simge.grafik}
        />
        <IstatistikKarti
          baslik="Üretici fiyatı"
          alt={g.fiyat_tl_kg ? `${sayi(g.fiyat_tl_kg.alt, 1)}–${sayi(g.fiyat_tl_kg.ust, 1)} TL/kg` : undefined}
          deger={g.fiyat_tl_kg ? `${sayi(g.fiyat_tl_kg.orta, 1)} TL/kg` : "—"}
          simge={Simge.gunes}
        />
      </div>
      <div className="iki-sutun">
        <Panel baslik={`${g.ad}: model özeti`}>
          <AnahtarDeger
            satirlar={[
              ["Ekim alanı", g.alan_ha != null ? `${sayi(g.alan_ha / 1000)} bin ha (${sayi(g.alan_ha * 10)} dönüm)` : "—"],
              ["Verim", g.verim_t_ha != null ? `${sayi(g.verim_t_ha, 2)} t/ha` : "—"],
              ["Fiyat esnekliği", `${sayi(g.esneklik, 2)} (üretim %1 artınca fiyat %${sayi(Math.abs(g.esneklik), 2)} düşer)`],
              ["Yöntem", g.yontem],
              ["Geriye dönük hata", g.geriye_donuk_hata ?? "—"],
            ]}
          />
        </Panel>
        <Panel baslik="Bölgelere göre üretim payı">
          <YatayCubuklar satirlar={g.bolgeler.slice(0, 10).map((b) => ({ ad: b.bolge, deger: b.uretim_payi }))} bicim={(x) => yuzde(x, 1)} />
        </Panel>
      </div>
      <Panel baslik="Bölge ayrıntısı (TR-Düzey 2)">
        <div className="tablo-sar">
          <table className="tablo">
            <thead>
              <tr>
                <th>Bölge</th>
                <th className="sag">Üretim payı</th>
                <th className="sag">Verim (kg/da)</th>
                <th className="sag">Ülkeye göre verim</th>
                <th className="sag">Kurak yıl kaybı</th>
              </tr>
            </thead>
            <tbody>
              {g.bolgeler.map((b) => (
                <tr key={b.bolge_kodu}>
                  <td data-etiket="Bölge">
                    <span className="sessiz">{b.bolge_kodu}</span> {b.bolge}
                  </td>
                  <td data-etiket="Pay" className="sag">{yuzde(b.uretim_payi, 1)}</td>
                  <td data-etiket="Verim" className="sag">{sayi(b.verim_kg_da)}</td>
                  <td data-etiket="Ülkeye göre" className="sag">{b.goreli_verim != null ? `${sayi(b.goreli_verim, 2)}×` : "—"}</td>
                  <td data-etiket="Kurak yıl kaybı" className="sag">{b.kurak_yil_kaybi != null ? yuzde(b.kurak_yil_kaybi, 1) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

/** İl bazında arz tahmini: çiftçi niyetlerinden il ekim alanı ve beklenen üretim. */
export function ArzTahmini({ y, urun, il }: { y: Yetki; urun: string; il: string }) {
  const v = useVeri(() => api.arzTahmini(y, urun, il || undefined), [y.anahtar, y.belirtec, urun, il]);
  if (v.hata) return <HataKutusu hata={v.hata} yenile={v.yenile} />;
  if (!v.veri) return <Yukleniyor />;
  const s = v.veri.ogeler;
  return (
    <Panel
      baslik="İl bazında arz tahmini"
      aciklama="Çiftçi niyetlerinden: ildeki tahmini ekim alanı ve beklenen üretim. Az sayıda çiftçinin bildirdiği hücreler gizlenir."
    >
      {s.length === 0 ? (
        <p className="sessiz">Bu ürün için henüz yeterli niyet yok.</p>
      ) : (
        <div className="tablo-sar">
          <table className="tablo">
            <thead>
              <tr>
                <th>İl</th>
                <th>Sezon</th>
                <th>Durum</th>
                <th className="sag">Geçen yıla göre</th>
                <th className="sag">Tahmini alan (da)</th>
                <th className="sag">Beklenen üretim (t)</th>
                <th className="sag">İl katılımı</th>
                <th>Güven</th>
              </tr>
            </thead>
            <tbody>
              {s.map((a) => (
                <tr key={`${a.il}-${a.sezon}`}>
                  <td data-etiket="İl">{a.il}</td>
                  <td data-etiket="Sezon">{a.sezon}</td>
                  <td data-etiket="Durum">
                    <Rozet sinif={durumE(a.durum).sinif}>{durumE(a.durum).ad}</Rozet>
                  </td>
                  <td data-etiket="Geçen yıla göre" className="sag">{a.oran != null ? isaretliYuzde(a.oran - 1) : "—"}</td>
                  <td data-etiket="Tahmini alan" className="sag">{sayi(a.tahmini_dekar)}</td>
                  <td data-etiket="Beklenen üretim" className="sag">
                    {a.beklenen_uretim_ton ? `${sayi(a.beklenen_uretim_ton.orta)} (${sayi(a.beklenen_uretim_ton.alt)}–${sayi(a.beklenen_uretim_ton.ust)})` : "—"}
                  </td>
                  <td data-etiket="İl katılımı" className="sag">{yuzde(a.il_katilimi)}</td>
                  <td data-etiket="Güven">{guvenE(a.guven)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

/** İl için fiyat görünümü (niyetlere göre) ve ekim takvimi. */
export function FiyatVeTakvim({ y, urun, il }: { y: Yetki; urun: string; il: string }) {
  const f = useVeri(() => api.fiyatGorunumu(y, il, urun), [y.anahtar, y.belirtec, urun, il]);
  const t = useVeri(() => api.ticariEkimTakvimi(y, il, urun), [y.anahtar, y.belirtec, urun, il]);
  const uyg = useVeri(() => api.uygunluk(il, "dengeli"), [il]);
  const tarla = uyg.veri?.ogeler.find((o) => o.urun === urun);
  return (
    <div className="iki-sutun">
      <Panel baslik={`Fiyat görünümü · ${il}`} aciklama="Üretici (tarla) fiyatı KODROTA ulusal fiyat modelinden; hal fiyatı İzmir Hali toptan fiyatından. İkisi farklı fiyatlardır.">
        <HataKutusu hata={f.hata} />
        {f.veri ? (
          <>
            <AnahtarDeger
              satirlar={[
                [
                  "Üretici (tarla) fiyatı",
                  tarla?.fiyat_tl_kg
                    ? `${sayi(tarla.fiyat_tl_kg.orta, 2)} TL/kg (${sayi(tarla.fiyat_tl_kg.alt, 1)}–${sayi(tarla.fiyat_tl_kg.ust, 1)})`
                    : "—",
                ],
                ["Ülke üretimi (niyetlere göre)", tarla ? isaretliYuzde(tarla.ulusal_uretim_degisimi, 2) : "—"],
                [
                  "Hal (toptan) fiyatı",
                  f.veri.fiyat_tl_kg
                    ? `${sayi(f.veri.fiyat_tl_kg.orta, 2)} TL/kg (${sayi(f.veri.fiyat_tl_kg.alt, 1)}–${sayi(f.veri.fiyat_tl_kg.ust, 1)})`
                    : "hal serisi yok",
                ],
                ["İlde ekim yönelimi", durumE(f.veri.gosterge.durum).ad],
                ["Sezon", String(f.veri.sezon)],
              ]}
            />
            <p className="yardim">{f.veri.aciklama}</p>
            <p className="kaynak">{f.veri.yontem}</p>
          </>
        ) : (
          !f.hata && <Yukleniyor />
        )}
      </Panel>
      <Panel baslik={`Ekim takvimi · ${il}`} aciklama="Niyet alanının ekim aylarına dağılımı.">
        <HataKutusu hata={t.hata} />
        {t.veri &&
          (Object.keys(t.veri.aylara_gore_pay).length === 0 ? (
            <p className="sessiz">Ay bazında gösterilecek kadar bildirim yok.</p>
          ) : (
            <YatayCubuklar
              satirlar={[
                ...Object.entries(t.veri.aylara_gore_pay).map(([ay, p]) => ({ ad: ayAdi(ay), deger: p })),
                ...(t.veri.diger_pay > 0 ? [{ ad: "Belirtilmemiş", deger: t.veri.diger_pay }] : []),
              ]}
              bicim={(x) => yuzde(x)}
            />
          ))}
      </Panel>
    </div>
  );
}

/** Gerçekleşen verim: çiftçilerin girdiği hasatlardan (onay verenler) il ortalaması. */
export function GerceklesenVerim({ y, urun }: { y: Yetki; urun: string }) {
  const v = useVeri(() => api.gerceklesenVerim(y, urun), [y.anahtar, y.belirtec, urun]);
  if (v.hata) return <HataKutusu hata={v.hata} yenile={v.yenile} />;
  if (!v.veri) return <Yukleniyor />;
  return (
    <Panel baslik="Gerçekleşen verim" aciklama="Hasat bilgisini paylaşmayı onaylayan çiftçilerin ortalaması; az çiftçili hücreler gizlenir.">
      {v.veri.ogeler.length === 0 ? (
        <p className="sessiz">Bu ürün için henüz yeterli hasat kaydı yok.</p>
      ) : (
        <table className="tablo sade">
          <thead>
            <tr>
              <th>İl</th>
              <th>Sezon</th>
              <th className="sag">Çiftçi</th>
              <th className="sag">Ortalama verim (kg/da)</th>
              <th className="sag">Ortalama satış fiyatı (TL/kg)</th>
            </tr>
          </thead>
          <tbody>
            {v.veri.ogeler.map((s) => (
              <tr key={`${s.il}-${s.sezon}`}>
                <td>{s.il}</td>
                <td>{s.sezon}</td>
                <td className="sag">{sayi(s.ciftci_sayisi)}</td>
                <td className="sag">{sayi(s.ortalama_verim_kg_da)}</td>
                <td className="sag">{sayi(s.ortalama_satis_fiyati_tl_kg, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

/** API kullanımı (yalnız kurumsal müşteri). */
export function ApiKullanimi({ anahtar }: { anahtar: string }) {
  const [sayac, setSayac] = useState(0);
  const v = useVeri(() => api.kullanim(anahtar), [anahtar, sayac]);
  if (v.hata) return <HataKutusu hata={v.hata} />;
  if (!v.veri) return <Yukleniyor />;
  const k = v.veri;
  return (
    <>
      <div className="istatistikler">
        <IstatistikKarti vurgulu baslik="Bugün" alt={`günlük sınır ${sayi(k.gunluk_limit)}`} deger={sayi(k.bugun)} simge={Simge.grafik} />
        <IstatistikKarti baslik="Son 30 gün" deger={sayi(k.son_30_gun)} simge={Simge.cubuk} />
        <IstatistikKarti baslik="Plan" deger={k.plan} simge={Simge.belge} />
        <IstatistikKarti baslik="Kalan (bugün)" deger={sayi(Math.max(0, k.gunluk_limit - k.bugun))} simge={Simge.gunes} />
      </div>
      <Panel baslik={`${k.musteri}: uç noktalara göre kullanım (son 30 gün)`} sag={<button className="dugme kucuk ikincil" onClick={() => setSayac(sayac + 1)}>Yenile</button>}>
        <YatayCubuklar satirlar={Object.entries(k.uc_noktalara_gore).map(([ad, deger]) => ({ ad, deger: Number(deger) }))} bicim={(x) => sayi(x)} />
        <p className="kaynak">Bu sayfanın her açılışı da bir çağrı sayılır. {tarih(new Date().toISOString())} itibarıyla.</p>
      </Panel>
    </>
  );
}

/** Ticari verilerin hepsi tek sayfada, seçicilerle (komisyon ve kurumsal için ortak). */
export function TicariSayfa({ y, bolum, varsayilanIl }: { y: Yetki; bolum: "ulusal" | "arz" | "fiyat" | "verim"; varsayilanIl: string }) {
  const [urun, setUrun] = useState(() => sessionStorage.getItem("ue_ticari_urun") ?? "patates");
  const [il, setIl] = useState(varsayilanIl);
  const urunSec = (u: string) => (sessionStorage.setItem("ue_ticari_urun", u), setUrun(u));
  return (
    <>
      <div className="filtre-seridi">
        <UrunSecici urun={urun} setUrun={urunSec} />
        {bolum === "arz" && <IlSecici il={il} setIl={setIl} bos="Tüm iller" />}
        {bolum === "fiyat" && <IlSecici il={il || "Burdur"} setIl={setIl} />}
      </div>
      {bolum === "ulusal" && <UlusalUretim y={y} urun={urun} />}
      {bolum === "arz" && <ArzTahmini y={y} urun={urun} il={il} />}
      {bolum === "fiyat" && <FiyatVeTakvim y={y} urun={urun} il={il || "Burdur"} />}
      {bolum === "verim" && <GerceklesenVerim y={y} urun={urun} />}
    </>
  );
}
