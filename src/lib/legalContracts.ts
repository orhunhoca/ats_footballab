import type { PublicCompanyInfo } from "@/services/companyService";
import { controllerBlock, LEGAL_LAST_UPDATED, ph, type LegalDoc, type LegalSection } from "@/lib/legal";

/**
 * Hizmet satışına ilişkin metinler: Ön Bilgilendirme Formu, Mesafeli Hizmet Sözleşmesi,
 * Ödeme / İptal / İade Koşulları (cayma formuyla). Şirket bilgileri Ayarlar → Şirket ve Banka'dan gelir.
 * Dayanak: 6502 s. Kanun m.48 ve m.52, Mesafeli Sözleşmeler Yönetmeliği, Abonelik Sözleşmeleri Yönetmeliği.
 * Üç metindeki süre ve iade kuralları AYNI olmalıdır; bu yüzden ortak metinler aşağıda bir kez yazılır.
 * Parasal hakem heyeti sınırı her yıl değiştiği için rakam yazılmaz.
 */

/** Sayfaların listesi: /sozlesmeler sayfası, alt bilgi ve ayarlar aynı listeyi kullanır */
export const LEGAL_PAGES = [
  { href: "/kvkk", title: "KVKK Aydınlatma Metni", description: "Hangi kişisel verileri neden işlediğimiz, kimlerle paylaştığımız ve haklarınız." },
  { href: "/acik-riza", title: "Açık Rıza Metni", description: "Sağlık bilgisi, fotoğraf/video ve kampanya mesajları için isteğe bağlı tercihler." },
  { href: "/cerez-politikasi", title: "Çerez Politikası", description: "Tarayıcınızda hangi bilgilerin, neden saklandığı." },
  { href: "/on-bilgilendirme", title: "Ön Bilgilendirme Formu", description: "Uzaktan kayıt ve ödemeden önce okumanız gereken özet bilgiler." },
  { href: "/mesafeli-satis-sozlesmesi", title: "Mesafeli Satış Sözleşmesi", description: "Uzaktan yapılan kayıt ve ödemelerde veli ile okul arasındaki sözleşme." },
  { href: "/iptal-iade", title: "Ödeme, İptal ve İade Koşulları", description: "Ödeme yöntemleri, cayma hakkı, kayıttan ayrılma ve para iadesi." },
] as const;

const BLANK = "______________________________";

const sellerBlock = (c: PublicCompanyInfo): string[] => {
  const rows = controllerBlock(c).filter((r) => !r.startsWith("VERBİS"));
  if (c.tax_office?.trim() || c.tax_number?.trim()) {
    rows.splice(1, 0, `Vergi Dairesi / No: ${[c.tax_office?.trim(), c.tax_number?.trim()].filter(Boolean).join(" / ")}`);
  }
  return rows;
};

const contactOf = (c: PublicCompanyInfo) => ph(c.email, "E-posta");

const SERVICE_ITEMS = [
  "Hizmet: Öğrencinin yaşına ve seviyesine uygun grupta, kayıtta belirlenen şube, gün ve saatlerde futbol eğitimi ve antrenmanı.",
  "Süre: Seçilen kayıt planının süresi (ör. 1, 3, 6 veya 12 ay). Süre, kayıtta yazılan başlangıç tarihinde başlar ve bitiş tarihinde kendiliğinden sona erer; onayınız olmadan uzatılmaz.",
  "Kıyafet: Forma, eşofman gibi ürünler ayrıca satın alınırsa bedeli ayrı gösterilir ve öğrenciye okulda elden teslim edilir.",
];

const PRICE_TEXT =
  "Kayıt planının ve varsa kıyafetin tüm vergiler dâhil toplam bedeli, taksit sayısı ve vade tarihleri; kayıt formunda ve online ödemede ödeme bağlantısında ödeme yapılmadan önce gösterilir. Bu tutarlar dışında ek ücret istenmez. Kayıt süresi içinde bedel artırılmaz.";

const PAYMENT_METHODS = [
  "Nakit: Okulda, yetkili yöneticiye.",
  "Banka/kredi kartı: Okulda ya da Okul'un gönderdiği online ödeme bağlantısıyla.",
  "Havale/EFT: Yalnızca Okul'un bildirdiği hesaba; açıklamaya öğrencinin adı soyadı yazılır.",
];

const WITHDRAWAL_SERVICE = [
  "Kaydı uzaktan (internet, telefon, mesaj veya online ödeme bağlantısıyla) yaptıysanız, sözleşmenin kurulduğu günden itibaren 14 gün içinde hiçbir gerekçe göstermeden ve cezai şart ödemeden cayabilirsiniz.",
  "Bu süre içinde öğrenci hiçbir antrenmana katılmadıysa ödediğiniz tutarın tamamı iade edilir. İsteğinizle antrenmanlara başlandıysa yalnızca katıldığı antrenmanlara düşen bedel kesilir, kalanı iade edilir.",
];

const WITHDRAWAL_GOODS = [
  "Uzaktan satın aldığınız kıyafetler için cayma süresi, ürünün size teslim edildiği günden itibaren 14 gündür. Ürünü kullanılmamış hâlde okula elden geri verebilirsiniz; bunun için ücret alınmaz.",
  "İsim veya numara basılması gibi isteğinize özel hazırlanan ürünlerde cayma hakkı yoktur. Ürün ayıplıysa (kusurlu, eksik ya da yanlışsa) bu sınırlama uygulanmaz; yasal haklarınız saklıdır.",
];

const TERMINATION = [
  "Kayıt süresi 1 yıl veya daha uzunsa: Dilediğiniz zaman, gerekçe göstermeden ve cezai şart ödemeden kaydı sona erdirebilirsiniz.",
  "Kayıt süresi 1 yıldan kısaysa: Okul'un hizmet koşullarını (gün, saat, şube, bedel gibi) değiştirmesi ya da öğrencinin hizmetten yararlanmasını engelleyen geçerli bir sebep (sağlık durumu, sakatlık, taşınma gibi) bulunması hâlinde kaydı sona erdirebilirsiniz. Sebebi gösteren belge istenebilir.",
  "Talebiniz Okul'a ulaştığı tarihten itibaren en geç 7 gün içinde yerine getirilir.",
];

const REFUND_CALC =
  "İade tutarı = ödenen toplam bedel − hizmetten yararlanılan güne düşen bedel. Yararlanılan güne düşen bedel, plan bedelinin plandaki gün sayısına bölünüp geçen gün sayısıyla çarpılmasıyla bulunur. Ayrıca kesinti veya cezai şart uygulanmaz. Yararlanılan döneme ait ödenmemiş borç varsa bu tutardan düşülür; henüz yararlanılmamış döneme ait taksitler istenmez.";

const REFUND_TIMES = [
  "Cayma hakkında: Cayma bildiriminiz Okul'a ulaştığı tarihten itibaren en geç 14 gün içinde.",
  "Kayıttan ayrılmada (fesih): Feshin geçerli olduğu tarihten itibaren en geç 15 gün içinde.",
  "İade, ödemeyi yaptığınız yöntemle yapılır. Kartla ödemede iade karta gönderilir; tutarın ekstrenize yansıma süresi bankanıza göre değişebilir. Nakit ve havale ödemelerinde bildirdiğiniz, ödemeyi yapan kişiye ait IBAN'a gönderilir.",
];

const missedSessions = [
  "Okul'dan kaynaklanan nedenlerle ya da hava ve saha koşulları yüzünden yapılamayan antrenmanlar için telafi antrenmanı düzenlenir. Telafi yapılamazsa o antrenmanlara düşen bedel iade edilir veya isterseniz kayıt süresine eklenir.",
  "Öğrencinin kendi isteğiyle katılmadığı antrenmanlar için telafi veya iade yapılmaz.",
  "Sakatlık veya hastalıkta, raporla belgelenen süre için iade yerine kaydın dondurulmasını da isteyebilirsiniz; bu durumda bitiş tarihi rapor süresi kadar uzatılır.",
];

const DISPUTE =
  "Şikâyet ve itirazlarınızı önce Okul'a iletebilirsiniz. Uyuşmazlık hâlinde, Ticaret Bakanlığı'nın her yıl ilan ettiği parasal sınırlar içinde yerleşim yerinizdeki veya hizmeti satın aldığınız yerdeki Tüketici Hakem Heyeti'ne; bu sınırı aşan uyuşmazlıklarda, dava açmadan önce arabulucuya başvurmak şartıyla Tüketici Mahkemesi'ne başvurabilirsiniz.";

const howToApply = (c: PublicCompanyInfo) =>
  `Bildiriminizi ${contactOf(c)} adresine e-posta göndererek, okulun telefonuna yazılı mesaj atarak ya da okula yazılı dilekçe vererek yapabilirsiniz. Öğrencinin adını ve talebinizi yazmanız yeterlidir. Başvurunuzun alındığı size bildirilir.`;

const extraTerms = (c: PublicCompanyInfo, n: number): LegalSection[] =>
  c.refund_extra_terms?.trim()
    ? [{
        title: `${n}. Okula Özel Koşullar`,
        blocks: [
          ...c.refund_extra_terms.trim().split(/\n+/).map((x) => x.trim()).filter(Boolean),
          "Bu bölümdeki koşullar, tüketicinin kanundan doğan haklarını sınırlandırmaz.",
        ],
      }]
    : [];

/** Ön Bilgilendirme Formu: uzaktan satışta sözleşmeden ÖNCE veliye verilir */
export function buildPreInfoDoc(c: PublicCompanyInfo): LegalDoc {
  return {
    title: "Ön Bilgilendirme Formu",
    intro:
      "Bu form, kaydı veya ödemeyi internet, telefon ya da ödeme bağlantısıyla uzaktan yapan velilerimizi, sözleşme kurulmadan önce bilgilendirmek için 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca hazırlanmıştır.",
    sections: [
      { title: "1. Satıcı / Sağlayıcı Bilgileri", blocks: [sellerBlock(c)] },
      { title: "2. Hizmetin ve Ürünün Temel Nitelikleri", blocks: [SERVICE_ITEMS] },
      { title: "3. Toplam Bedel", blocks: [PRICE_TEXT] },
      { title: "4. Ödeme ve İfa", blocks: [PAYMENT_METHODS, "Antrenmanlar kayıtta yazan başlangıç tarihinde başlar. Kıyafetler, başka bir tarih kararlaştırılmadıkça en geç 30 gün içinde teslim edilir."] },
      { title: "5. Cayma Hakkı", blocks: [[...WITHDRAWAL_SERVICE, ...WITHDRAWAL_GOODS], howToApply(c), "Ödeme, İptal ve İade Koşulları sayfasındaki cayma formunu da kullanabilirsiniz; bu form zorunlu değildir."] },
      { title: "6. Kayıttan Ayrılma (Fesih)", blocks: [TERMINATION, REFUND_CALC] },
      { title: "7. İade Süreleri", blocks: [REFUND_TIMES] },
      { title: "8. Şikâyet ve Uyuşmazlık", blocks: [DISPUTE] },
      { title: "9. Bilgilendirme Teyidi", blocks: ["Ödemeyi tamamlamadan önce bu formu okuduğunuzu ve bilgilendirildiğinizi teyit etmeniz istenir. Ödemeyle birlikte ödeme yükümlülüğü altına girersiniz.", [`Velinin adı soyadı: ${BLANK}`, "Tarih: ____ / ____ / ________", `İmza (kâğıt üzerinde veriliyorsa): ${BLANK}`]] },
    ],
  };
}

/** Mesafeli Satış (Hizmet) Sözleşmesi */
export function buildDistanceContractDoc(c: PublicCompanyInfo): LegalDoc {
  return {
    title: "Mesafeli Satış Sözleşmesi",
    intro:
      "Bu sözleşme, futbol okulu kaydının ve varsa kıyafet satışının uzaktan yapıldığı durumlarda uygulanır. Kaydı okulda yüz yüze yapan veliler için de kayıt sözleşmesi olarak yazdırılıp imzalanabilir; bu durumda 5. maddedeki cayma hakkı uygulanmaz, diğer maddeler geçerlidir.",
    sections: [
      {
        title: "1. Taraflar",
        blocks: [
          "SATICI / SAĞLAYICI (\"Okul\"):",
          sellerBlock(c),
          "ALICI / TÜKETİCİ (\"Veli\"): Öğrenci adına kaydı yapan velisi veya vasisi.",
          [`Adı soyadı: ${BLANK}`, `Adresi: ${BLANK}`, `Telefonu / e-postası: ${BLANK}`],
          "Uzaktan kayıtta bu bilgiler, Veli'nin kayıt sırasında verdiği bilgilerdir.",
        ],
      },
      {
        title: "2. Konu ve Hizmet Bilgileri",
        blocks: [
          "Sözleşmenin konusu, aşağıdaki öğrenciye verilecek futbol eğitimi ile varsa satılan kıyafetlere ilişkin tarafların hak ve yükümlülükleridir.",
          SERVICE_ITEMS,
          [`Öğrencinin adı soyadı: ${BLANK}`, `Şube / grup / gün ve saat: ${BLANK}`, `Kayıt planı, başlangıç ve bitiş tarihi: ${BLANK}`, `Toplam bedel (vergiler dâhil): ${BLANK}`, `Taksitler ve vadeleri: ${BLANK}`],
          "Uzaktan kayıtta bu bilgiler kayıt onayında ve ödeme bağlantısında yazılı olanlardır.",
        ],
      },
      { title: "3. Bedel ve Ödeme", blocks: [PRICE_TEXT, PAYMENT_METHODS, "Taksitler vadesinde ödenir. Gecikme hâlinde Okul önce Veli'yi bilgilendirir ve ödeme için uygun bir süre verir; kanuni faiz dışında ek bedel istenmez."] },
      {
        title: "4. Hizmetin Yürütülmesi",
        blocks: [[
          "Okul; antrenmanları yetkin antrenörlerle, yaşa uygun ve güvenli koşullarda yürütür, öğrencinin güvenliği için gerekli özeni gösterir.",
          "Veli; öğrencinin spor yapmasına engel bir sağlık durumu olup olmadığını doğru bildirir, istenen sağlık raporunu teslim eder ve değişiklikleri gecikmeden haber verir.",
          "Grup, gün, saat, saha veya şube değişikliği gerekirse Veli'ye önceden bildirilir. Değişiklik uygun değilse Veli kaydı cezasız sona erdirebilir.",
          "Yaralanma hâlinde ilk yardım yapılır, gerekirse sağlık kuruluşuna başvurulur ve Veli'ye hemen haber verilir.",
          ...missedSessions,
        ]],
      },
      { title: "5. Cayma Hakkı", blocks: [[...WITHDRAWAL_SERVICE, ...WITHDRAWAL_GOODS], howToApply(c)] },
      { title: "6. Kayıttan Ayrılma (Fesih)", blocks: [TERMINATION] },
      { title: "7. İade", blocks: [REFUND_CALC, REFUND_TIMES] },
      { title: "8. Mücbir Sebep", blocks: ["Doğal afet, salgın, resmî makam kararı gibi tarafların elinde olmayan nedenlerle hizmet verilemezse, verilemeyen dönemin bedeli Veli'nin seçimine göre iade edilir veya kayıt süresine eklenir."] },
      { title: "9. Kişisel Veriler", blocks: ["Kişisel verilerin işlenmesine ilişkin bilgi, bu sözleşmeden ayrı olan KVKK Aydınlatma Metni'nde yer alır. Fotoğraf ve video paylaşımı gibi açık rızaya bağlı konular bu sözleşmenin şartı değildir; ayrıca ve isteğe bağlı olarak sorulur."] },
      { title: "10. Şikâyet ve Uyuşmazlıkların Çözümü", blocks: [DISPUTE] },
      { title: "11. Yürürlük", blocks: ["Uzaktan kayıtta Veli, Ön Bilgilendirme Formu'nu ve bu sözleşmeyi okuyup onayladığında sözleşme kurulur; sözleşmenin bir örneği e-posta veya mesajla Veli'ye gönderilir ve Okul tarafından en az 3 yıl saklanır.", [`Okul adına (ad soyad, imza): ${BLANK}`, `Veli (ad soyad, imza): ${BLANK}`, "Tarih: ____ / ____ / ________"]] },
      ...extraTerms(c, 12),
    ],
  };
}

/** Ödeme, İptal ve İade Koşulları + cayma formu */
export function buildRefundDoc(c: PublicCompanyInfo): LegalDoc {
  const name = ph(c.legal_name, "Şirket ticari unvanı");
  const extra = extraTerms(c, 9);
  return {
    title: "Ödeme, İptal ve İade Koşulları",
    intro: `Bu sayfa, ${name} ("Okul") tarafından verilen futbol okulu hizmetinde ödeme, kayıt iptali ve para iadesinin nasıl yapıldığını açıklar.`,
    sections: [
      { title: "1. Ödeme Yöntemleri", blocks: [PAYMENT_METHODS, "Online ödemede kart bilgileriniz ödeme kuruluşunun (iyzico) güvenli sayfasında girilir. Okul kart numaranızı görmez ve saklamaz."] },
      { title: "2. Bedel ve Taksitler", blocks: [PRICE_TEXT] },
      { title: "3. 14 Günlük Cayma Hakkı (Uzaktan Yapılan Kayıtlar)", blocks: [WITHDRAWAL_SERVICE] },
      { title: "4. Kayıttan Ayrılma", blocks: [TERMINATION] },
      { title: "5. Kıyafet İadesi", blocks: [WITHDRAWAL_GOODS] },
      { title: "6. Yapılamayan Antrenmanlar, Devamsızlık ve Kayıt Dondurma", blocks: [missedSessions] },
      { title: "7. İade Tutarı ve Süreleri", blocks: [REFUND_CALC, "Örnek: 6 aylık (180 gün) plan için 18.000 TL ödeyen ve 60. günde ayrılan velide yararlanılan bedel 18.000 ÷ 180 × 60 = 6.000 TL, iade 12.000 TL'dir.", REFUND_TIMES] },
      { title: "8. Nasıl Başvurulur?", blocks: [howToApply(c), `Telefon: ${ph(c.phone, "Telefon")}`, `Adres: ${ph(c.address, "Şirket adresi")}`, DISPUTE, `Son güncelleme: ${LEGAL_LAST_UPDATED}.`] },
      ...extra,
      {
        title: "Örnek Cayma Formu",
        blocks: [
          "(Bu form yalnızca uzaktan yapılan kayıt veya satın almadan caymak istediğinizde doldurulup gönderilir.)",
          `Kime: ${name}, ${ph(c.address, "Şirket adresi")}, ${contactOf(c)}`,
          "Aşağıdaki hizmete / ürüne ilişkin sözleşmeden cayma hakkımı kullandığımı bildiririm.",
          [
            `Hizmet veya ürün: ${BLANK}`,
            `Sözleşme tarihi / ürünün teslim tarihi: ${BLANK}`,
            `Ödenen bedel: ${BLANK}`,
            `Öğrencinin adı soyadı: ${BLANK}`,
            `Velinin adı soyadı: ${BLANK}`,
            `Velinin adresi: ${BLANK}`,
            `İade için IBAN (nakit/havale ödemelerinde): ${BLANK}`,
            "Tarih: ____ / ____ / ________",
            `İmza (kâğıt üzerinde gönderiliyorsa): ${BLANK}`,
          ],
        ],
      },
    ],
  };
}
