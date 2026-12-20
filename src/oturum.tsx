// Oturum: hesap türü (rol) ve kimlik. Sekme kapanınca silinir (sessionStorage); URL'ye ya da günlüğe yazılmaz.
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

export type Rol = "uretici" | "komisyon" | "kurumsal";

export interface Oturum {
  rol: Rol;
  belirtec?: string; // üretici ve komisyon
  anahtar?: string; // kurumsal API anahtarı
  il?: string; // komisyonun ili
  kurum?: string;
  yeniKayit?: boolean;
}

const ANAHTAR = "ue_oturum";

function oku(): Oturum | null {
  try {
    const v = sessionStorage.getItem(ANAHTAR);
    return v ? (JSON.parse(v) as Oturum) : null;
  } catch {
    return null;
  }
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
    sessionStorage.setItem(ANAHTAR, JSON.stringify(o));
    setOturum(o);
    window.location.hash = "#/";
  }, []);
  const kapat = useCallback(() => {
    sessionStorage.removeItem(ANAHTAR);
    setOturum(null);
    window.location.hash = "#/";
  }, []);
  const guncelle = useCallback((p: Partial<Oturum>) => {
    setOturum((o) => {
      if (!o) return o;
      const y = { ...o, ...p };
      sessionStorage.setItem(ANAHTAR, JSON.stringify(y));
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
