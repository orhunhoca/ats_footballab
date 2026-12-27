# FootbalLab Sanal Ofis: Kurulum (Windows 10)

Gerekenler: ücretli Claude hesabı (Pro, Max, Team vb.), internet, Windows 10 (1809 ya da üstü).

## Kurulum
1. `FootbalLab-Ofis.zip` dosyasını bilgisayara indirin.
2. Dosyaya sağ tıklayın > **Tümünü Ayıkla** > **Ayıkla**.
3. Açılan klasörde **KUR** (KUR.bat) dosyasına çift tıklayın.
   - "Windows bilgisayarınızı korudu" çıkarsa: **Ek bilgi** > **Yine de çalıştır**.
4. "Kurulum bitti" yazısını görünce pencereyi kapatın.

## İlk açılış
1. Masaüstünde **FootbalLab Ofis** simgesine çift tıklayın.
2. Açılan tarayıcıda Claude hesabınızla giriş yapın.
3. "Bu klasöre güveniyor musunuz?" sorusuna **Evet** deyin.
4. Masaüstünde **FootbalLab Ofis Paneli** simgesini de açın.
5. İşlerinizi panelden yazın (aşağıya bakın) ya da ofis penceresine yazın: `/ofis Hafta sonu deneme antrenmanı için Instagram gönderisi hazırla`

## Panelden çalışmak
1. Masaüstünde **FootbalLab Ofis Paneli** simgesine çift tıklayın. Küçültülmüş bir pencere ve tarayıcıda panel açılır.
2. İşi sağdaki kutuya yazıp **Gönder** deyin (`/ofis` yazmanız gerekmez).
3. Küçültülmüş pencereyi kapatmayın; kapatırsanız panel çalışmaz.

Sorun olursa kurulum klasöründeki **KONTROL** dosyasına çift tıklayın; neyin eksik olduğunu yazar.

## Ekip ve örnek komutlar
| Çalışan | Örnek |
|---|---|
| Koordinatör | `/ofis Bu haftanın iş planını çıkar` |
| Teknik Sorumlu | `/ofis 10 yaş için 6 haftalık program hazırla` |
| Antrenör | `/ofis 8 yaş için cumartesi seans planı yaz` |
| Kayıt Elemanı | `/ofis Deneme dersi soran veliye cevap hazırla` |
| Muhasebeci | `/ofis Gecikmiş aidat için nazik bir hatırlatma metni yaz` |
| Malzemeci | `/ofis Cumartesi antrenmanı için malzeme listesi çıkar` |

## İşe başlamadan doldurun
`C:\Users\<adınız>\FootbalLab-Ofis\bilgi` klasöründeki `okul.md` ve `ucretler-ve-saatler.md`
(malzeme stoku için `malzeme.md`) dosyalarını Not Defteri ile açıp `[teyit]` yazan yerleri doldurun. Doldurmazsanız ofis fiyat ve saat uydurmaz, `[teyit]` yazar.

## Bilinmesi gerekenler
- Hazır taslaklar `taslaklar` klasörüne gelir.
- Ofis mesaj göndermez, yayın yapmaz, uygulamaya ve veritabanına bağlanmaz.
- Dosyalara öğrenci ya da veli bilgisi yazmayın.
- Her iş Claude kullanım hakkınızdan düşer.
