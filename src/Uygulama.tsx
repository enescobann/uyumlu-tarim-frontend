// Uygulama kabuğu: hesap türüne göre panel. Her rol yalnızca kendi sekmelerini görür.
import { useEffect, useState, type ReactNode } from "react";
import { api, saglikBilgisi, type Profil_ } from "./api";
import { sayi } from "./bicim";
import { SicaklikGrafik, YagisGrafik } from "./grafikler";
import { OturumSaglayici, useOturum, type Oturum, type Rol } from "./oturum";
import { HataKutusu, Panel, Yukleniyor, useRota, useVeri } from "./ortak";
import Giris from "./sayfalar/Giris";
import { KomisyonGenel } from "./sayfalar/Komite";
import { ApiRehberi } from "./sayfalar/ApiRehberi";
import Nasil from "./sayfalar/Nasil";
import { TestKipiSayfa } from "./sayfalar/TestKipi";
import { ApiKullanimi, IlSecici, TicariSayfa } from "./sayfalar/TicariVeriler";
import { Bilgilerim, EkimTalebi, UretimGecmisi, UreticiAnaSayfa, UreticiSaglayici, useUretici } from "./sayfalar/Uretici";
import UygunlukTablosu, { ProfilSecici, useUygunluk } from "./UygunlukTablosu";

interface Sekme {
  yol: string;
  ad: string;
  kisa?: string; // mobil alt çubuk
  test?: boolean; // yalnız test kipi açıkken (demo sunucusu)
}

const SEKMELER: Record<Rol, Sekme[]> = {
  uretici: [
    { yol: "", ad: "Ana Sayfa" },
    { yol: "ekim-talebi", ad: "Ekim Talebi" },
    { yol: "gecmis", ad: "Üretim Geçmişim", kisa: "Geçmişim" },
    { yol: "bilgilerim", ad: "Bilgilerim" },
    { yol: "nasil", ad: "Nasıl Çalışır?", kisa: "Yardım" },
  ],
  komisyon: [
    { yol: "", ad: "Genel Bakış", kisa: "Genel" },
    { yol: "analiz", ad: "Ürün Analizi", kisa: "Analiz" },
    { yol: "ulusal", ad: "Ulusal Üretim", kisa: "Ulusal" },
    { yol: "arz", ad: "İl Bazında Arz", kisa: "Arz" },
    { yol: "fiyat", ad: "Fiyat ve Takvim", kisa: "Fiyat" },
    { yol: "verim", ad: "Gerçekleşen Verim", kisa: "Verim" },
    { yol: "test", ad: "Test Kipi", kisa: "Test", test: true },
    { yol: "nasil", ad: "Yöntem", kisa: "Yöntem" },
  ],
  kurumsal: [
    { yol: "", ad: "Ulusal Üretim", kisa: "Ulusal" },
    { yol: "arz", ad: "İl Bazında Arz", kisa: "Arz" },
    { yol: "fiyat", ad: "Fiyat ve Takvim", kisa: "Fiyat" },
    { yol: "verim", ad: "Gerçekleşen Verim", kisa: "Verim" },
    { yol: "analiz", ad: "İl Ürün Analizi", kisa: "Analiz" },
    { yol: "kullanim", ad: "API Kullanımı", kisa: "Kullanım" },
    { yol: "rehber", ad: "API Rehberi", kisa: "Rehber" },
    { yol: "test", ad: "Test Kipi", kisa: "Test", test: true },
    { yol: "nasil", ad: "Yöntem", kisa: "Yöntem" },
  ],
};

const BASLIK: Record<Rol, string> = {
  uretici: "Üretici Ekim Planlama Paneli",
  komisyon: "İl Komisyonu İzleme Paneli",
  kurumsal: "Kurumsal Üretim ve Arz Paneli",
};

export default function Uygulama() {
  return (
    <OturumSaglayici>
      <Kabuk />
    </OturumSaglayici>
  );
}

function Kabuk() {
  const { oturum } = useOturum();
  const rota = useRota();
  const saglik = useVeri(() => saglikBilgisi(), []);
  const bas = rota.yol[0] ?? "";
  const testKipi = !!saglik.veri?.test_kipi;
  const sekmeler = oturum ? SEKMELER[oturum.rol].filter((s) => !s.test || testKipi) : [];
  const gecerli = sekmeler.some((s) => s.yol === bas);
  const saglikBekleniyor = !saglik.veri && !saglik.hata;
  useEffect(() => {
    // Rolün görmediği bir sekmeye bağlantıyla gelinirse ana sayfaya dön (test sekmesi için sunucu cevabı beklenir)
    if (oturum && !gecerli && !saglikBekleniyor) window.location.hash = "#/";
  }, [oturum, gecerli, saglikBekleniyor]);

  const icerik = (
    <>
      <div className="koyu-serit">
        <div className="ic">
          <span>Bölgesel Tarımsal İstatistikler ve Ekim Planlama Portalı</span>
          <span className="serit-sag">
            {saglik.veri ? `${saglik.veri.sezon} sezonu` : saglik.hata ? "sunucuya ulaşılamıyor" : ""}
          </span>
        </div>
      </div>
      <header className="ust-baslik">
        <div className="ic">
          <div>
            <div className="ust-etiket">SKA 2 · Açlığa Son · Uyumlu Ekim</div>
            <h1>{oturum ? BASLIK[oturum.rol] : "Ulusal Bölgesel Ekim ve Verim İzleme Paneli"}</h1>
          </div>
          {oturum && <BilgiKutusu oturum={oturum} />}
        </div>
      </header>
      {oturum && (
        <nav className="sekmeler" aria-label="Sekmeler">
          <div className="ic">
            {sekmeler.map((s) => (
              <a key={s.yol} href={`#/${s.yol}`} className={bas === s.yol ? "aktif" : ""} aria-current={bas === s.yol ? "page" : undefined}>
                {s.ad}
              </a>
            ))}
          </div>
        </nav>
      )}
      <main className="ic icerik">
        {!oturum ? <Giris /> : gecerli ? <Sayfa key={bas} oturum={oturum} bas={bas} alt={rota.yol[1]} /> : <Yukleniyor />}
      </main>
      {oturum && (
        <nav className="alt-cubuk" aria-label="Sekmeler (mobil)">
          {sekmeler.map((s) => (
            <a key={s.yol} href={`#/${s.yol}`} className={bas === s.yol ? "aktif" : ""}>
              {s.kisa ?? s.ad}
            </a>
          ))}
        </nav>
      )}
      <footer className="alt-bant">
        <div className="ic">
          <span>KODROTA · Uyumlu Ekim · Veriler: TÜİK, TMO, Open-Meteo, İzmir hal, maliyet çalışmaları</span>
          <span>{saglik.veri ? `fiyat modeli ${saglik.veri.fiyat_modeli}` : ""}</span>
        </div>
      </footer>
    </>
  );
  return oturum?.rol === "uretici" ? <UreticiSaglayici>{icerik}</UreticiSaglayici> : icerik;
}

function BilgiKutusu({ oturum }: { oturum: Oturum }) {
  const { kapat } = useOturum();
  const cikis = () => {
    if (oturum.belirtec) (oturum.rol === "uretici" ? api.ciftciCikis : api.komiteCikis)(oturum.belirtec).catch(() => undefined);
    kapat();
  };
  return (
    <div className="bilgi-kutu">
      {oturum.rol === "uretici" ? (
        <UreticiOzet />
      ) : oturum.rol === "komisyon" ? (
        <>
          <span>
            Kurum: <strong>{oturum.kurum}</strong>
          </span>
          <span>
            Aktif İl: <strong>{oturum.il}</strong>
          </span>
        </>
      ) : (
        <span>
          Müşteri: <strong>{oturum.kurum}</strong>
        </span>
      )}
      <button className="cikis" onClick={cikis}>
        Çıkış
      </button>
    </div>
  );
}

function UreticiOzet() {
  const u = useUretici();
  return (
    <>
      <span>
        Aktif İl: <strong>{u.profil.veri?.il ?? "—"}</strong>
      </span>
      <span>
        Kayıtlı Alan: <strong>{sayi(u.arazi)} Dönüm</strong>
      </span>
    </>
  );
}

function Sayfa({ oturum, bas, alt }: { oturum: Oturum; bas: string; alt?: string }): ReactNode {
  if (bas === "nasil") return <Nasil />;
  if (oturum.rol === "uretici") {
    if (bas === "ekim-talebi") return <EkimTalebi gonder={alt === "gonder"} />;
    if (bas === "gecmis") return <UretimGecmisi />;
    if (bas === "bilgilerim") return <Bilgilerim />;
    return <UreticiAnaSayfa />;
  }
  if (oturum.rol === "komisyon") {
    const y = { belirtec: oturum.belirtec };
    const il = oturum.il ?? "Burdur";
    if (bas === "analiz") return <IlAnalizi varsayilanIl={il} />;
    if (bas === "ulusal") return <TicariSayfa y={y} bolum="ulusal" varsayilanIl={il} />;
    if (bas === "arz") return <TicariSayfa y={y} bolum="arz" varsayilanIl="" />;
    if (bas === "fiyat") return <TicariSayfa y={y} bolum="fiyat" varsayilanIl={il} />;
    if (bas === "verim") return <TicariSayfa y={y} bolum="verim" varsayilanIl={il} />;
    if (bas === "test") return <TestKipiSayfa varsayilanIl={il} />;
    return <KomisyonGenelSayfa oturum={oturum} />;
  }
  const y = { anahtar: oturum.anahtar };
  if (bas === "arz") return <TicariSayfa y={y} bolum="arz" varsayilanIl="" />;
  if (bas === "fiyat") return <TicariSayfa y={y} bolum="fiyat" varsayilanIl="Burdur" />;
  if (bas === "verim") return <TicariSayfa y={y} bolum="verim" varsayilanIl="" />;
  if (bas === "analiz") return <IlAnalizi varsayilanIl="Burdur" />;
  if (bas === "kullanim") return <ApiKullanimi anahtar={oturum.anahtar ?? ""} />;
  if (bas === "rehber") return <ApiRehberi anahtar={oturum.anahtar ?? ""} />;
  if (bas === "test") return <TestKipiSayfa varsayilanIl="Burdur" />;
  return <TicariSayfa y={y} bolum="ulusal" varsayilanIl="" />;
}

function KomisyonGenelSayfa({ oturum }: { oturum: Oturum }) {
  const { kapat } = useOturum();
  return (
    <>
      <div className="bilgi-kutusu">
        Komisyon, üreticilerin bildirdiği verileri <strong>toplam olarak</strong> görür (en az 3 üretici). Kişisel bilgiler (ad, telefon,
        adres) kişisel verilerin korunması gereği gösterilmez. Kurumsal müşterilerin gördüğü tüm veriler “Ulusal Üretim”, “İl Bazında
        Arz”, “Fiyat ve Takvim” ve “Gerçekleşen Verim” sekmelerindedir.
      </div>
      <KomisyonGenel belirtec={oturum.belirtec ?? ""} oturumBitti={kapat} />
    </>
  );
}

/** Komisyon ve kurumsal: üreticinin gördüğü uygunluk tablosu, doygunluk eğrileri ve bölge iklimi (il seçilebilir). */
function IlAnalizi({ varsayilanIl }: { varsayilanIl: string }) {
  const [il, setIl] = useState(varsayilanIl);
  const [profil, setProfil] = useState<Profil_>("dengeli");
  const uyg = useUygunluk(il, profil);
  const bolge = useVeri(() => api.bolge(il), [il]);
  const ik = bolge.veri?.iklim;
  return (
    <>
      <div className="filtre-seridi">
        <IlSecici il={il} setIl={setIl} />
      </div>
      <Panel baslik={`${il}: ürünlerin güncel uygunluk katsayıları`} sag={<ProfilSecici profil={profil} setProfil={setProfil} />}
        aciklama="Üreticilerin Ekim Talebi ekranında gördüğü tablonun aynısı. Satıra tıklayınca doygunluk eğrisi, maliyet, gelir ve uyarılar açılır.">
        <HataKutusu hata={uyg.hata} yenile={uyg.yenile} />
        {uyg.veri ? <UygunlukTablosu il={il} profil={profil} ogeler={uyg.veri.ogeler} /> : <Yukleniyor />}
      </Panel>
      {ik && (
        <div className="iki-sutun">
          <Panel baslik={`Aylık yağış · ${bolge.veri?.bolge}`}>
            <YagisGrafik b={ik} />
          </Panel>
          <Panel baslik="Aylık ortalama sıcaklık" aciklama={`Gri: 1991–2020 · Kırmızı: ${ik.son_tam_yil}`}>
            <SicaklikGrafik b={ik} />
          </Panel>
        </div>
      )}
    </>
  );
}
