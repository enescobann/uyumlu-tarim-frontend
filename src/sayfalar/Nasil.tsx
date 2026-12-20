// Sistemin nasıl çalıştığı ve geriye dönük testlerle ölçülen doğruluk (KODROTA pilot sonuçları, results/*.md).

const ADIMLAR = [
  { ad: "Niyet bildirimi", metin: "Çiftçi ne ekeceğini uygulamadan ya da SMS ile bildirir (ör. PATATES 20). Bağlayıcı değildir." },
  { ad: "Ulusal üretim", metin: "Her ilin ekim alanı değişimi, ilin o üründeki ulusal üretim payıyla tartılıp ülke geneline çevrilir." },
  { ad: "Fiyat beklentisi", metin: "Üretim artınca fiyat düşer. Domateste %1 fazla üretim fiyatı ~%3,5 düşürür (TÜİK 2008–2025)." },
  { ad: "Uygunluk katsayısı", metin: "Toprak-iklim verimi (%45), ülkenin ihtiyacı (%30), ildeki ekim dengesi (%15) ve su tasarrufu (%10) 0–100 arası tek sayıda birleşir. Kazanç puana girmez; zarar riski uyarı olarak gösterilir." },
  { ad: "Karar desteği", metin: "Çiftçi listeyi görür; il komitesi teşvik/caydır önerisi alır; kurumlar ulusal üretim görünümünü satın alır." },
];

const SONUCLAR = [
  { ne: "\"Bu ürün en iyi nerede olur?\" sıralaması (26 bölge, 13 ürün)", sonuc: "Spearman +0,82", kiyas: "—" },
  { ne: "Kuraklık kaybı uyarısı (43 olay)", sonuc: "AUC 0,80", kiyas: "rastgele 0,50" },
  { ne: "Bölge verim tahmini", sonuc: "hata %12,9", kiyas: "ülke ortalaması %18,2" },
  { ne: "Domates hal fiyatı (2011–2025)", sonuc: "hata %16", kiyas: "fiyat değişmez varsayımı %27" },
  { ne: "Patates + soğan fiyatı, ekim alanı biliniyorsa", sonuc: "hata %28", kiyas: "bilinmiyorsa %41" },
  { ne: "Bölgede en kârlı ürünü doğru bilme", sonuc: "%72 (niyetlerle)", kiyas: "%60 (niyetsiz)" },
  { ne: "Ulusal üretim, ekim anında (2019–2025)", sonuc: "hata %10,2", kiyas: "TÜİK Mayıs tahmini %7,1" },
];

export default function Nasil() {
  return (
    <>
      <section className="kahraman">
        <h1>Nasıl çalışır?</h1>
        <p>
          Çiftçiler geçen yılın fiyatına bakıp aynı anda aynı ürüne yöneliyor; fiyat çöküyor, ertesi yıl tersine
          dönüyor. 34 ürünün 23'ünde geçen yılın yüksek fiyatı bu yılın üretimini artırıyor. Uyumlu Ekim, eksik olan
          bilgiyi (kimin ne ekeceğini) ekimden önce toplar ve herkese geri verir.
        </p>
      </section>

      <ol className="adimlar">
        {ADIMLAR.map((a, i) => (
          <li key={a.ad}>
            <span className="adim-no">{i + 1}</span>
            <div>
              <strong>{a.ad}</strong>
              <p>{a.metin}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="kart">
        <h2>Geriye dönük testler</h2>
        <p className="sessiz">
          Her sonuç, test yılı dışarıda bırakılarak yalnızca o yıldan önceki bilgiyle ölçüldü.
        </p>
        <div className="tablo-sar">
          <table className="tablo">
            <thead>
              <tr>
                <th>Ne ölçüldü</th>
                <th>Sonuç</th>
                <th>Kıyas</th>
              </tr>
            </thead>
            <tbody>
              {SONUCLAR.map((s) => (
                <tr key={s.ne}>
                  <td>{s.ne}</td>
                  <td>
                    <strong>{s.sonuc}</strong>
                  </td>
                  <td className="sessiz">{s.kiyas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="kart">
        <h2>Sınırlar</h2>
        <ul>
          <li>Bölge verisi 2020–2025 (TÜİK MEDAS, 26 bölge); il ayrıntısı bölge değerinden türetilir.</li>
          <li>Maliyetler il tarım müdürlüğü çizelgelerinden; sebzelerde güven düşüktür.</li>
          <li>Pilot ildeki ekim alanı ve çiftçi sayıları demo için sentetiktir.</li>
          <li>Katsayı ağırlıkları normatiftir (veriden uydurulmadı); öneriler bağlayıcı değildir.</li>
        </ul>
        <p className="sessiz">
          Veriler: TÜİK (bitkisel üretim, denge tabloları, üretici fiyatları), TÜİK MEDAS, TMO, Open-Meteo, İzmir
          Büyükşehir Belediyesi hal fiyatları.
        </p>
      </section>
    </>
  );
}
