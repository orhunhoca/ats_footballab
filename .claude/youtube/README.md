# YouTube becerileri

`.claude/skills/yt-*` klasörlerindeki 11 beceri
[jakeschincariol/youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill)
(MIT, `LICENSE`) paketinden, `a2feb21` sürümünden kopyalandı. Tek değişiklik: ses profili
`~/.claude/youtube/voice.md` yerine bu klasördeki `voice.md` dosyasından okunur. Böylece
bulut oturumları arasında kaybolmaz.

## Kullanım
Claude'a örneğin `/yt-script`, `/yt-package`, `/yt-shorts` veya `/yt-plan` deyin.
Hiçbir beceri kendi başına yayın yapmaz; her çıktıyı onayınıza sunar.

## Ses profili (`voice.md`)
`voice.template.md` boş şablondur. Doldurulmuş profil `voice.md` adıyla bu klasöre kaydedilir.
En kolay yol: Claude'a kendi videolarınızdan üçünün bağlantısını veya metnini verip
"voice.md dosyamı bunlardan yaz" demek.

## Bilinen sınırlar
- `hookscore.py` ve `title.py` İngilizce için kalibre edilmiştir. Uzunluk, rakam ve büyük harf
  kontrolleri Türkçede de doğru çalışır; hitap ve merak puanları Türkçe metinde düşük çıkar.
- Araçlar internete bağlanmaz, yalnızca verilen dosyaları (altyazı, CSV, JSON) okur.
