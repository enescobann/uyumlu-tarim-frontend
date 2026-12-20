// Backend istemcisi. Tipler sema/openapi-v1.json'dan üretilir (npm run tipler); alan adlarını elle yazmayın.
import type { components } from "./api-sema";

type S = components["schemas"];
export type Aralik = S["Aralik"];
export type UygunlukOgesi = S["UygunlukOgesi"];
export type Gosterge = S["Gosterge"];
export type Tahmin = S["Tahmin"];
export type Oneri = S["Oneri"];
export type UrunCikti = S["UrunCikti"];
export type Duyuru = S["Duyuru"];
export type DuyuruGirdisi = S["DuyuruGirdisi"];
export type FiyatNoktasi = S["FiyatNoktasi"];
export type EkimTakvimi = S["EkimTakvimi"];
export type Profil = S["Profil"];
export type NiyetGirdisi = S["NiyetGirdisi"];
export type NiyetCikti = S["NiyetCikti"];
export type NiyetSonucu = S["NiyetSonucu"];
export type OturumCevabi = S["OturumCevabi"];
export type KomiteOturumCevabi = S["KomiteOturumCevabi"];
export type IlOzeti = S["IlOzeti"];
export type UrunDetayi = S["UrunDetayi"];
export type TesvikOnerisi = S["TesvikOnerisi"];
export type UretimGorunumu = S["UretimGorunumu"];
export type Saglik = S["Saglik"];
export type BolgeBilgisi = S["BolgeBilgisi"];
export type UygunlukEgrisi = S["UygunlukEgrisi"];
export type ParselCikti = S["ParselCikti"];
export type ParselGirdisi = S["ParselGirdisi"];
export type HasatCikti = S["HasatCikti"];
export type HasatGirdisi = S["HasatGirdisi"];
export type ArzSatiri = S["ArzSatiri"];
export type VerimOzeti = S["VerimOzeti"];
export type KullanimOzeti = S["KullanimOzeti"];
export type TopluNiyetGirdisi = S["TopluNiyetGirdisi"];
export type TopluNiyetCevabi = S["TopluNiyetCevabi"];
export type Anlik = S["Anlik"];
export type TestDurumu = S["TestDurumu"];
export type Profil_ = "dengeli" | "ekonomi" | "su";
export type AraziTuru = "sulu" | "kuru";
export type Uyari = S["Uyari"];
export type UygunlukGecmisi = S["UygunlukGecmisi"];

export interface Sayfa<T> {
  ogeler: T[];
  sonraki: string | null;
}

const TABAN = ((import.meta.env.VITE_API_ADRESI as string | undefined) ?? "").replace(/\/$/, "");

export class ApiHatasi extends Error {
  constructor(
    public durum: number,
    public kod: string,
    mesaj: string,
    public alanlar?: { alan: string; mesaj: string }[],
  ) {
    super(mesaj);
  }
  /** Sunucunun Türkçe iletisi (ekranda gösterilir) */
  get mesaj(): string {
    return this.message;
  }
}

/** Ticari uç noktalar için kimlik: API anahtarı ya da komisyon belirteci */
export type Yetki = { anahtar?: string; belirtec?: string };

interface Secenek {
  yontem?: string;
  govde?: unknown;
  belirtec?: string | null;
  anahtar?: string;
}

async function istek<T>(yol: string, sec: Secenek = {}): Promise<T> {
  const basliklar: Record<string, string> = { Accept: "application/json" };
  if (sec.govde !== undefined) basliklar["Content-Type"] = "application/json";
  if (sec.belirtec) basliklar["Authorization"] = `Bearer ${sec.belirtec}`;
  if (sec.anahtar) basliklar["X-Api-Anahtari"] = sec.anahtar;
  let cevap: Response;
  try {
    cevap = await fetch(TABAN + yol, {
      method: sec.yontem ?? "GET",
      headers: basliklar,
      // Sunucu herkese açık cevaplara 60 sn önbellek izni verir (CDN için). Uygulama ise talep gönderdikten hemen sonra
      // güncel katsayıyı görmeli: tarayıcı her seferinde sunucuya sorar, eski cevabı göstermez.
      cache: "no-cache",
      body: sec.govde !== undefined ? JSON.stringify(sec.govde) : undefined,
    });
  } catch {
    throw new ApiHatasi(0, "baglanti_yok", "Sunucuya ulaşılamadı. Backend çalışıyor mu?");
  }
  if (cevap.status === 204) return undefined as T;
  const veri = await cevap.json().catch(() => null);
  if (!cevap.ok) {
    const h = veri?.hata;
    throw new ApiHatasi(cevap.status, h?.kod ?? "bilinmeyen", h?.mesaj ?? `Beklenmeyen hata (${cevap.status})`, h?.alanlar);
  }
  return veri as T;
}

function q(p: Record<string, string | number | undefined | null>): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== null && v !== "") u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : "";
}

export const api = {
  saglik: () => istek<Saglik>("/saglik"),
  urunler: () => istek<Sayfa<UrunCikti>>("/v1/urunler"),
  iller: () => istek<Sayfa<string>>("/v1/iller"),
  uygunlukGecmisi: (il: string, urun: string, profil: Profil_) =>
    istek<UygunlukGecmisi>(`/v1/uygunluk/gecmis${q({ il, urun, profil })}`),
  uygunluk: (il: string, profil: Profil_, dekar?: number, arazi?: AraziTuru) =>
    istek<Sayfa<UygunlukOgesi>>(`/v1/uygunluk${q({ il, profil, dekar, arazi })}`),
  uygunlukEgrisi: (il: string, urun: string, profil: Profil_) =>
    istek<UygunlukEgrisi>(`/v1/uygunluk/egri${q({ il, urun, profil })}`),
  bolge: (il: string) => istek<BolgeBilgisi>(`/v1/bolge${q({ il })}`),
  gosterge: (il: string, urun: string) => istek<Gosterge>(`/v1/gosterge${q({ il, urun })}`),
  tahmin: (il: string, urun: string, dekar?: number) => istek<Tahmin>(`/v1/tahmin${q({ il, urun, dekar })}`),
  fiyatlar: (urun: string) => istek<Sayfa<FiyatNoktasi>>(`/v1/fiyatlar/${encodeURIComponent(urun)}`),
  oneriler: (il: string, urun: string) => istek<Sayfa<Oneri>>(`/v1/oneriler${q({ il, urun })}`),
  ekimTakvimi: (il: string, urun: string) => istek<EkimTakvimi>(`/v1/ekim-takvimi${q({ il, urun })}`),
  duyurular: (il: string) => istek<Sayfa<Duyuru>>(`/v1/duyurular${q({ il, limit: 20 })}`),

  ciftciGiris: (telefon: string) =>
    istek<{ mesaj: string; gelistirme_kodu?: string | null }>("/v1/ciftci/giris", { yontem: "POST", govde: { telefon } }),
  ciftciDogrula: (telefon: string, kod: string) =>
    istek<OturumCevabi>("/v1/ciftci/dogrula", { yontem: "POST", govde: { telefon, kod } }),
  ciftciGirisEposta: (eposta: string) =>
    istek<{ mesaj: string; gelistirme_kodu?: string | null }>("/v1/ciftci/giris-eposta", { yontem: "POST", govde: { eposta } }),
  ciftciDogrulaEposta: (eposta: string, kod: string) =>
    istek<OturumCevabi>("/v1/ciftci/dogrula-eposta", { yontem: "POST", govde: { eposta, kod } }),
  epostaEkle: (b: string, eposta: string) =>
    istek<{ mesaj: string; gelistirme_kodu?: string | null }>("/v1/ciftci/eposta", { yontem: "POST", govde: { eposta }, belirtec: b }),
  epostaDogrula: (b: string, kod: string) => istek<Profil>("/v1/ciftci/eposta/dogrula", { yontem: "POST", govde: { kod }, belirtec: b }),
  ciftciCikis: (b: string) => istek<unknown>("/v1/ciftci/cikis", { yontem: "POST", belirtec: b }),
  profil: (b: string) => istek<Profil>("/v1/ciftci/profil", { belirtec: b }),
  profilGuncelle: (b: string, govde: Partial<Profil>) => istek<Profil>("/v1/ciftci/profil", { yontem: "PUT", govde, belirtec: b }),
  niyetler: (b: string) => istek<Sayfa<NiyetCikti>>("/v1/ciftci/niyetler", { belirtec: b }),
  niyetEkle: (b: string, govde: NiyetGirdisi) =>
    istek<NiyetSonucu>("/v1/ciftci/niyetler", { yontem: "POST", govde, belirtec: b }),
  parseller: (b: string) => istek<Sayfa<ParselCikti>>("/v1/ciftci/parseller?limit=100", { belirtec: b }),
  parselEkle: (b: string, govde: ParselGirdisi) =>
    istek<ParselCikti>("/v1/ciftci/parseller", { yontem: "POST", govde, belirtec: b }),
  parselSil: (b: string, id: number) => istek<unknown>(`/v1/ciftci/parseller/${id}`, { yontem: "DELETE", belirtec: b }),
  hasatlar: (b: string) => istek<Sayfa<HasatCikti>>("/v1/ciftci/hasatlar?limit=100", { belirtec: b }),
  hasatEkle: (b: string, govde: HasatGirdisi) =>
    istek<HasatCikti>("/v1/ciftci/hasatlar", { yontem: "POST", govde, belirtec: b }),
  hasatSil: (b: string, id: number) => istek<unknown>(`/v1/ciftci/hasatlar/${id}`, { yontem: "DELETE", belirtec: b }),
  hesapSil: (b: string) => istek<unknown>("/v1/ciftci/hesap", { yontem: "DELETE", belirtec: b }),
  niyetVazgec: (b: string, id: number) =>
    istek<unknown>(`/v1/ciftci/niyetler/${id}`, { yontem: "DELETE", belirtec: b }),

  komiteGiris: (kullanici_adi: string, sifre: string) =>
    istek<KomiteOturumCevabi>("/v1/komite/giris", { yontem: "POST", govde: { kullanici_adi, sifre } }),
  komiteCikis: (b: string) => istek<unknown>("/v1/komite/cikis", { yontem: "POST", belirtec: b }),
  komiteOzet: (b: string) => istek<IlOzeti>("/v1/komite/ozet", { belirtec: b }),
  komiteTesvik: (b: string) => istek<Sayfa<TesvikOnerisi>>("/v1/komite/tesvik-onerileri", { belirtec: b }),
  komiteUrun: (b: string, urun: string) =>
    istek<UrunDetayi>(`/v1/komite/urunler/${encodeURIComponent(urun)}`, { belirtec: b }),
  komiteDuyurular: (b: string) => istek<Sayfa<Duyuru>>("/v1/komite/duyurular?limit=50", { belirtec: b }),
  komiteDuyuruYayimla: (b: string, govde: DuyuruGirdisi) =>
    istek<Duyuru>("/v1/komite/duyurular", { yontem: "POST", govde, belirtec: b }),
  komiteDuyuruKaldir: (b: string, id: number) =>
    istek<unknown>(`/v1/komite/duyurular/${id}`, { yontem: "DELETE", belirtec: b }),

  // Ticari veriler: müşteri API anahtarıyla, il komisyonu kendi oturumuyla erişir.
  uretimGorunumu: (y: Yetki, urun: string) =>
    istek<UretimGorunumu>(`/v1/ticari/uretim-gorunumu${q({ urun })}`, y),
  arzTahmini: (y: Yetki, urun: string, il?: string) =>
    istek<Sayfa<ArzSatiri>>(`/v1/ticari/arz-tahmini${q({ urun, il })}`, y),
  gerceklesenVerim: (y: Yetki, urun: string, il?: string) =>
    istek<Sayfa<VerimOzeti>>(`/v1/ticari/gerceklesen-verim${q({ urun, il })}`, y),
  fiyatGorunumu: (y: Yetki, il: string, urun: string) => istek<Tahmin>(`/v1/ticari/fiyat-gorunumu${q({ il, urun })}`, y),
  ticariEkimTakvimi: (y: Yetki, il: string, urun: string) =>
    istek<EkimTakvimi>(`/v1/ticari/ekim-takvimi${q({ il, urun })}`, y),
  kullanim: (anahtar: string) => istek<KullanimOzeti>("/v1/ticari/kullanim", { anahtar }),

  // Test kipi: yalnız demo sunucusunda açık (/saglik → test_kipi). Sentetik niyetler ekler ve siler.
  testTopluNiyet: (govde: TopluNiyetGirdisi) =>
    istek<TopluNiyetCevabi>("/v1/test/toplu-niyet", { yontem: "POST", govde }),
  testDurum: () => istek<TestDurumu>("/v1/test/durum"),
  testSifirla: (il?: string, urun?: string) =>
    istek<{ silinen: number }>(`/v1/test/niyetler${q({ il, urun })}`, { yontem: "DELETE" }),
};

let saglikSozu: Promise<Saglik> | null = null;
/** /saglik cevabı bir kez alınır ve paylaşılır (test kipi açık mı, sezon, model). */
export function saglikBilgisi(): Promise<Saglik> {
  saglikSozu ??= api.saglik().catch((e) => {
    saglikSozu = null;
    throw e;
  });
  return saglikSozu;
}
