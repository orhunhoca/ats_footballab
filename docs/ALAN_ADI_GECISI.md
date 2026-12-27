# Uygulamayı kendi web adresinize taşıma

Uygulama bugün `https://alltimesports.vercel.app` adresinde çalışıyor. Bu rehberle aynı uygulama kendi adresinizde (ör. `https://panel.okuladi.com`) açılır.

- Veriler, hesaplar ve şifreler **değişmez**; yalnızca adres değişir.
- Eski adres çalışmaya devam eder ve kendiliğinden yeni adrese yönlendirir.
- Uygulama yine Vercel'de barınır; aylık ek ücret yoktur. Yalnızca alan adının yıllık ücreti vardır.
- Herkes yeni adreste bir kez yeniden giriş yapar.

## Hangi adres?

Okulun tanıtım sitesi `www.okuladi.com` ise panel için **alt alan adı** kullanın: `panel.okuladi.com`. Tanıtım siteniz olduğu gibi kalır.

## Adımlar (sırayla)

Sıra önemlidir: 3. adım, adres açılmadan yapılırsa eski adres henüz çalışmayan yeni adrese yönlenir.

### 1. Adresi Vercel'e ekleyin
1. https://vercel.com → **alltimesports** projesi → **Settings** → **Domains**.
2. **Add Domain** → `panel.okuladi.com` yazın → **Production** ortamına bağlayın.
3. Vercel bir DNS kaydı gösterir (tür: `CNAME`, ad: `panel`, değer: Vercel'in verdiği adres). Bu ekranı açık bırakın.

### 2. DNS kaydını girin
1. Alan adını aldığınız firmanın paneline girin → alan adınız → **DNS Yönetimi**.
2. **Yeni kayıt** → Vercel'in gösterdiği tür, ad ve değeri aynen girin → kaydedin.
3. Vercel ekranında **Valid Configuration** yazana kadar bekleyin (genellikle dakikalar, en fazla 1–2 gün).
4. Tarayıcıda `https://panel.okuladi.com` adresini açın; giriş ekranı gelmeli.

### 3. Uygulamaya yeni adresi bildirin
1. Vercel → **alltimesports** → **Settings** → **Environment Variables**.
2. Ad: `NEXT_PUBLIC_SITE_URL` — Değer: `https://panel.okuladi.com` (sonunda `/` **olmadan**) — yalnızca **Production** işaretli → **Save**.
3. **Deployments** → en üstteki production dağıtımı → **⋯** → **Redeploy**.

Bundan sonra eski adres yeni adrese yönlenir; veli davet bağlantıları, geçici şifre metni ve paylaşım önizlemesi yeni adresi kullanır.

### 4. Supabase'e yeni adresi bildirin
1. https://supabase.com/dashboard → proje → **Authentication** → **URL Configuration**.
2. **Site URL**: `https://panel.okuladi.com`
3. **Redirect URLs** → **Add URL**: `https://panel.okuladi.com/**`. Eski adresi listeden silmeyin.
4. **Edge Functions** → **Secrets** → Ad: `SITE_URL`, Değer: `https://panel.okuladi.com` → **Save**. (Online ödemeden sonra müşterinin döneceği adres.)

### 5. Kontrol listesi
- [ ] Yeni adreste giriş yapılabiliyor.
- [ ] `https://alltimesports.vercel.app` yeni adrese geçiyor.
- [ ] Öğrenciler → ⋯ → **Veli Davet Kodu** bağlantısı yeni adresle başlıyor.
- [ ] iyzico açıksa küçük bir test ödemesi sonrası yeni adrese dönülüyor.

## Tanıtım sitenize giriş düğmesi

Sitenize bir düğme ya da menü öğesi ekleyip `https://panel.okuladi.com` adresine bağlayın (ör. "Personel Girişi"). Paneli sitenin içine çerçeve (iframe) olarak **gömmeyin**: telefonlarda oturum açık kalmaz ve kamera ölçümü çalışmayabilir.

## Değiştirmeniz gerekmeyenler

iyzico ve WhatsApp'a verilen geri dönüş adresleri `supabase.co` ile başlar; alan adı değişince aynı kalır.

## Geri dönmek isterseniz

`NEXT_PUBLIC_SITE_URL` değişkenini silip yeniden dağıtın ve 4. adımdaki `SITE_URL` ile Site URL'yi eski adrese çevirin. Yönlendirme geçici türdedir, tarayıcılar kalıcı olarak hatırlamaz.
