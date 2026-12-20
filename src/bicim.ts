// Türkçe biçimlendirme ve sabit değerlerin ekrandaki karşılıkları. API sayıları noktalı, sabitleri ASCII gönderir.

const sayiB = (basamak: number) =>
  new Intl.NumberFormat("tr-TR", { maximumFractionDigits: basamak, minimumFractionDigits: 0 });

export const sayi = (n: number | null | undefined, basamak = 0) => (n == null ? "—" : sayiB(basamak).format(n));
export const tl = (n: number | null | undefined, basamak = 0) => (n == null ? "—" : `${sayi(n, basamak)} TL`);
export const yuzde = (oran: number | null | undefined, basamak = 0) =>
  oran == null ? "—" : `%${sayi(oran * 100, basamak)}`;
/** +%12 / −%5 biçiminde işaretli yüzde */
export const isaretliYuzde = (oran: number | null | undefined, basamak = 0) => {
  if (oran == null) return "—";
  const d = oran * 100;
  const s = sayi(Math.abs(d), basamak);
  if (s === "0") return "%0";
  return `${d > 0 ? "+" : "−"}%${s}`;
};
export const tarih = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) : "—";

export const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export const ayAdi = (ay: number | string) => AYLAR.at(Number(ay) - 1) ?? String(ay);

type Etiket = { ad: string; sinif: string };
const bilinmeyen = (d: string): Etiket => ({ ad: d, sinif: "notr" });

export const DURUM: Record<string, Etiket> = {
  az: { ad: "Az ekiliyor", sinif: "iyi" },
  dengede: { ad: "Dengede", sinif: "notr" },
  kalabalik: { ad: "Kalabalık", sinif: "kotu" },
  veri_yok: { ad: "Henüz veri yok", sinif: "sessiz" },
};
export const durumE = (d: string | null | undefined) => (d ? DURUM[d] ?? bilinmeyen(d) : DURUM.veri_yok);

export const GUVEN: Record<string, string> = { dusuk: "düşük", orta: "orta", yuksek: "yüksek" };
export const guvenE = (g: string) => GUVEN[g] ?? g;

export const ONERI: Record<string, Etiket> = {
  tesvik: { ad: "Teşvik et", sinif: "iyi" },
  notr: { ad: "Nötr", sinif: "notr" },
  caydir: { ad: "Caydır", sinif: "kotu" },
};
export const oneriE = (o: string) => ONERI[o] ?? bilinmeyen(o);

export const DUYURU_TUR: Record<string, Etiket> = {
  bilgi: { ad: "Bilgi", sinif: "notr" },
  uyari: { ad: "Uyarı", sinif: "kotu" },
  tesvik: { ad: "Teşvik", sinif: "iyi" },
};
export const duyuruE = (t: string) => DUYURU_TUR[t] ?? bilinmeyen(t);

export const PROFILLER = [
  { kod: "dengeli", ad: "Dengeli", aciklama: "Toprak-iklim uyumu, kazanç ve su birlikte" },
  { kod: "ekonomi", ad: "En çok kazanç", aciklama: "Toprak-iklim uyumu ve kazanç; su ikinci planda" },
  { kod: "su", ad: "Su tasarrufu", aciklama: "Az su isteyen ürünler öne çıkar (kurak bölgeler için)" },
] as const;

/** KODROTA modelinin kapsadığı ürünler (ticari üretim görünümü için) */
export const KODROTA_URUNLERI: { kod: string; ad: string }[] = [
  { kod: "bugday", ad: "Buğday" },
  { kod: "arpa", ad: "Arpa" },
  { kod: "misir", ad: "Dane mısır" },
  { kod: "nohut", ad: "Nohut" },
  { kod: "aycicegi", ad: "Ayçiçeği" },
  { kod: "patates", ad: "Patates" },
  { kod: "sogan", ad: "Kuru soğan" },
  { kod: "seker_pancari", ad: "Şeker pancarı" },
  { kod: "domates", ad: "Domates" },
  { kod: "karpuz", ad: "Karpuz" },
  { kod: "kavun", ad: "Kavun" },
  { kod: "biber", ad: "Biber" },
  { kod: "hiyar", ad: "Hıyar" },
];

export const ILLER = [
  "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Aksaray", "Amasya", "Ankara", "Antalya", "Ardahan", "Artvin",
  "Aydın", "Balıkesir", "Bartın", "Batman", "Bayburt", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa",
  "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan", "Erzurum",
  "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Iğdır", "Isparta", "İstanbul", "İzmir",
  "Kahramanmaraş", "Karabük", "Karaman", "Kars", "Kastamonu", "Kayseri", "Kilis", "Kırıkkale", "Kırklareli",
  "Kırşehir", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir",
  "Niğde", "Ordu", "Osmaniye", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Şanlıurfa", "Şırnak",
  "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak",
];

/** Katsayıya göre renk sınıfı */
export const katsayiSinifi = (k: number | null | undefined) =>
  k == null ? "sessiz" : k >= 60 ? "iyi" : k >= 35 ? "orta" : "kotu";
