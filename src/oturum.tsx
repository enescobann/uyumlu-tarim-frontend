// Oturum: hesap türü (rol) ve kimlik. Varsayılan: sekme kapanınca silinir (sessionStorage). Çiftçi "bu cihazda açık
// kalsın" derse localStorage'da tutulur (sunucudaki oturum 30 gün geçerli). URL'ye ya da günlüğe yazılmaz.
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

export type Rol = "uretici" | "komisyon" | "kurumsal";

export interface Oturum {
  rol: Rol;
  belirtec?: string; // üretici ve komisyon
  anahtar?: string; // kurumsal API anahtarı
  il?: string; // komisyonun ili
  kurum?: string;
  yeniKayit?: boolean;
  kalici?: boolean; // bu cihazda açık kalsın
  karsilama?: string; // girişten sonra bir kez gösterilen hesap özeti
}

const ANAHTAR = "ue_oturum";

function oku(): Oturum | null {
  try {
    const v = sessionStorage.getItem(ANAHTAR) ?? localStorage.getItem(ANAHTAR);
    return v ? (JSON.parse(v) as Oturum) : null;
  } catch {
    return null;
  }
}

function yaz(o: Oturum) {
  const metin = JSON.stringify({ ...o, karsilama: undefined });
  sessionStorage.setItem(ANAHTAR, metin);
  if (o.kalici) localStorage.setItem(ANAHTAR, metin);
  else localStorage.removeItem(ANAHTAR);
}

interface Baglam {
  oturum: Oturum | null;
  ac: (o: Oturum) => void;
  kapat: () => void;
  guncelle: (p: Partial<Oturum>) => void;
}
const OturumBaglami = createContext<Baglam>({ oturum: null, ac: () => {}, kapat: () => {}, guncelle: () => {} });

export function OturumSaglayici({ children }: { children: ReactNode }) {
  const [oturum, setOturum] = useState<Oturum | null>(oku);
  const ac = useCallback((o: Oturum) => {
    yaz(o);
    setOturum(o);
    window.location.hash = "#/";
  }, []);
  const kapat = useCallback(() => {
    sessionStorage.removeItem(ANAHTAR);
    localStorage.removeItem(ANAHTAR);
    setOturum(null);
    window.location.hash = "#/";
  }, []);
  const guncelle = useCallback((p: Partial<Oturum>) => {
    setOturum((o) => {
      if (!o) return o;
      const y = { ...o, ...p };
      yaz(y);
      return y;
    });
  }, []);
  return <OturumBaglami.Provider value={{ oturum, ac, kapat, guncelle }}>{children}</OturumBaglami.Provider>;
}

export const useOturum = () => useContext(OturumBaglami);

/** Giriş yapılmış oturumu döndürür (yalnız oturum açıkken çizilen sayfalarda). */
export function useAcikOturum(): Oturum & { kapat: () => void; guncelle: (p: Partial<Oturum>) => void } {
  const { oturum, kapat, guncelle } = useOturum();
  if (!oturum) throw new Error("Oturum yok");
  return { ...oturum, kapat, guncelle };
}
