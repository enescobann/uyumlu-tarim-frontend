import { api } from "./api";
import { useRota, useVeri } from "./ortak";
import Ciftci from "./sayfalar/Ciftci";
import UrunSayfasi from "./sayfalar/Urun";
import Niyet from "./sayfalar/Niyet";
import Komite from "./sayfalar/Komite";
import Ticari from "./sayfalar/Ticari";
import Nasil from "./sayfalar/Nasil";

const MENU = [
  { yol: "", ad: "Ne eksem?" },
  { yol: "niyet", ad: "Niyet bildir" },
  { yol: "komite", ad: "İl komitesi" },
  { yol: "ticari", ad: "Kurumsal" },
  { yol: "nasil", ad: "Nasıl çalışır" },
];

export default function Uygulama() {
  const rota = useRota();
  const saglik = useVeri(() => api.saglik(), []);
  const bas = rota.yol[0] ?? "";

  let sayfa;
  switch (bas) {
    case "urun":
      sayfa = <UrunSayfasi kod={rota.yol[1] ?? ""} sorgu={rota.sorgu} />;
      break;
    case "niyet":
      sayfa = <Niyet sorgu={rota.sorgu} />;
      break;
    case "komite":
      sayfa = <Komite />;
      break;
    case "ticari":
      sayfa = <Ticari />;
      break;
    case "nasil":
      sayfa = <Nasil />;
      break;
    default:
      sayfa = <Ciftci sorgu={rota.sorgu} />;
  }

  const aktif = bas === "urun" ? "" : bas;
  return (
    <>
      <header className="ust-bant">
        <div className="ic">
          <a href="#/" className="marka">
            <span className="logo" aria-hidden>
              <svg viewBox="0 0 32 32" width="28" height="28">
                <circle cx="16" cy="16" r="15" fill="currentColor" />
                <path d="M16 25V12M16 17c-4 0-6-3-6-6 4 0 6 3 6 6zm0-2c0-4 3-6 6-6 0 4-3 6-6 6z" stroke="white" strokeWidth="2" fill="none" />
              </svg>
            </span>
            Uyumlu Ekim
          </a>
          <nav className="menu" aria-label="Ana menü">
            {MENU.map((m) => (
              <a key={m.yol} href={`#/${m.yol}`} className={aktif === m.yol ? "aktif" : ""}>
                {m.ad}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main className="ic">{sayfa}</main>
      <footer className="alt-bant ic">
        <span>
          {saglik.veri ? (
            <>
              Sunucu çalışıyor · sezon {saglik.veri.sezon} · fiyat modeli <code>{saglik.veri.fiyat_modeli}</code>
            </>
          ) : saglik.hata ? (
            <span className="kotu-yazi">Sunucuya ulaşılamıyor: backend'i başlatın (README).</span>
          ) : (
            "Sunucu denetleniyor…"
          )}
        </span>
        <span>KODROTA · SKH 2 Sıfır Açlık · veriler: TÜİK, TMO, Open-Meteo, İzmir hal</span>
      </footer>
    </>
  );
}
