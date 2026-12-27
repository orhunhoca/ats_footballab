# Hukuki Metinler — İnceleme Notları

Sayfalar: `/sozlesmeler` (liste + iletişim), `/kvkk`, `/acik-riza`, `/cerez-politikasi`, `/on-bilgilendirme`, `/mesafeli-satis-sozlesmesi`, `/iptal-iade` (cayma formuyla).
Metin kaynağı: `src/lib/legal.ts` ve `src/lib/legalContracts.ts`. Şirket bilgileri **Ayarlar → Şirket ve Banka** bölümünden otomatik gelir
(`get_public_company_info()` — vergi bilgisi yalnız admin "göster" kutusunu işaretlerse verilir).

**Bu metinler bir şablondur, hukuki danışmanlık değildir.** Yayından önce bir avukat/KVKK danışmanı incelemeli;
sonra admin **Ayarlar → Şirket ve Banka → "Metinleri avukatım inceledi"** kutusunu işaretler ("taslak" uyarısı kalkar).

## Avukata sorulacak noktalar
1. **VERBİS yükümlülüğü**: çalışan sayısı / yıllık mali bilanço eşiklerine göre kayıt zorunlu mu? Zorunluysa sicil no Ayarlar'a girilir.
2. **Yurt dışına aktarım (KVKK m.9, 2024 değişikliği sonrası)**: Supabase (AB/Frankfurt), Vercel, Meta/WhatsApp ve (kullanılırsa) Anthropic.
   Düzenli aktarımda açık rızaya dayanılamadığı için bu madde açık rıza formundan çıkarıldı (Aralık 2026). Standart sözleşme imzalanıp imzadan sonra 5 iş günü içinde Kurum'a bildirilmesi gerekebilir; **bu iş yapılmadı**.
3. **Sağlık verisi** (özel nitelikli): sağlık raporu bilgisinin açık rıza ile işlenmesi, ek güvenlik tedbirleri.
4. **Çocuk fotoğraf/video**: okul içi paylaşım ile sosyal medya/tanıtım için ayrı rıza (metinde ayrı maddeler).
5. **Ticari elektronik ileti** (6563 sayılı Kanun): kampanya/duyuru mesajları için onay ve İYS kaydı gerekir; hizmet bilgilendirmeleri (yoklama, ödeme, rapor) ayrı tutuldu.
6. **Saklama süreleri**: metinde genel ifade var; kategori bazlı saklama-imha politikası gerekirse hazırlanmalı.
7. **Yapay zekâ analizi**: yalnızca kimliksiz ölçüm özeti gönderilir (ad/telefon yok); metinde belirtildi.
8. **Aydınlatma ≠ onay** (Kurul ilke kararı 18.02.2026, 2026/347): aydınlatma metni "onaylatılmaz", yalnız okunduğu teyit edilir; açık rıza ayrı ve isteğe bağlıdır. Formlar buna göre düzeltildi.

## Sözleşme ve iade metinleri: avukata sorulacaklar
Resmî yönetmelik metinleri bu ortamdan açılamadı (ağ izni yok); kurallar arama sonuçlarındaki mevzuat özetlerinden doğrulandı. Avukat madde metinleriyle karşılaştırmalı.
1. **Cayma (14 gün)**: Veli lehine yazıldı; antrenman başladıysa yalnız katılınan antrenman bedeli kesilir. Mevzuat, onayla ifasına başlanan hizmette caymayı sınırlıyor; daha dar kural istenirse metin değişir.
2. **Kayıttan ayrılma**: Abonelik kuralları esas alındı (1 yıl ve üzeri her zaman; daha kısa sürede geçerli sebep; 7 günde fesih, 15 günde iade). Kaydın abonelik sayılıp sayılmadığı ve indirimin geri istenip istenemeyeceği teyit edilmeli.
3. **İade hesabı**: gün esaslı, kesintisiz. Kayıt dondurma ve telafi kuralları okul politikası olarak önerildi; sahibin onayı gerekir.
4. **"Kayıt ücreti iade edilmez"** türü maddeler, spor okullarında yaygın olsa da tüketici hukuku açısından riskli olduğu için konmadı.
5. **Online ödeme**: WhatsApp ödeme mesajında üç metnin bağlantısı var, ancak ödeme öncesi "okudum, onaylıyorum" ekranı YOK. iyzico açılmadan önce eklenmeli (yönetmelik ön bilgilendirme teyidi ister).
6. **ETBİS** kaydı ve iyzico'nun web sitesi koşulları sorulmalı.

## Çerez politikası — doğruluk notu
Uygulama şu an **çerez kullanmaz**; oturum bilgisi (Supabase) ve şube tercihi tarayıcı yerel depolamasında tutulur, analitik/reklam yoktur.
Bu yüzden onay penceresi gösterilmiyor. İleride analitik (Google Analytics vb.) eklenirse politika güncellenmeli ve onay penceresi eklenmelidir.

## Veli kayıt formu
Kâğıt kayıt sürecinde `/acik-riza` sayfası yazdırılıp veliye imzalatılabilir. Veli erişim sayfası açıldığında onaylar sistemde tarih damgasıyla tutulacak (bkz. yol haritası).
