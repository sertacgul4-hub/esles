# Eşleş

[English](README.en.md) · [İndirme sayfası](https://sertacgul4-hub.github.io/esles/)

İş ilanını CV'nle karşılaştıran masaüstü uygulaması: uyum puanı, güçlü yönler, açıklar, CV maddeleri ve başvuru notu.

## Neler yapar
- İlanı ve CV'ni yapıştır ya da PDF, Word veya metin dosyası olarak sürükle.
- 0–100 arası uyum puanı ve net bir değerlendirme.
- İlandaki beklentiyi CV'ndeki kanıtla eşleştiren güçlü yönler.
- Açıklar ve her biri için dürüst bir öneri.
- CV'ye doğrudan yapıştırılabilecek maddeler, eksik anahtar kelimeler ve başlık önerisi.
- İlanın dilinde, 400 karakterin altında başvuru notu.

## İndir
[Releases](https://github.com/sertacgul4-hub/esles/releases/latest) sayfasından:
- **Mac (Apple Silicon):** `.dmg`
- **Windows:** `-setup.exe`

### İlk açılış uyarısı
İlk sürümler Apple notarization ve Windows imzası olmadan yayınlanıyor, bu yüzden işletim sistemi bir kez uyarır.
- **Mac:** Uygulamayı açmayı dene, uyarıyı kapat, sonra **Sistem Ayarları → Gizlilik ve Güvenlik** altında **Yine de Aç**'a bas. Olmazsa Terminal'de: `xattr -cr "/Applications/Esles.app"`
- **Windows:** SmartScreen penceresinde **Ek bilgi → Yine de çalıştır**.

## Yapay zekâ anahtarı
Uygulama kendi API anahtarınla çalışır. **Ayarlar**'dan birini seç:
- **Gemini:** [aistudio.google.com/apikey](https://aistudio.google.com/apikey) adresinden Google hesabınla ücretsiz alınır; ücretsiz kotası vardır.
- **Claude:** [console.anthropic.com](https://console.anthropic.com/settings/keys) adresinden; kullandıkça ücretlendirilir.

Model adları Ayarlar → Gelişmiş bölümünden değiştirilebilir.

## Gizlilik
- Anahtarın ve metinlerin yalnızca bu bilgisayarda saklanır.
- Metin, yalnızca bir işlem başlattığında ve yalnızca seçtiğin sağlayıcıya (Google ya da Anthropic) gönderilir.
- Analitik, hesap ya da sunucu yok.
- PDF okuma için [pdf.js](https://github.com/mozilla/pdf.js) (Apache-2.0), Word okuma için [mammoth.js](https://github.com/mwilliamson/mammoth.js) (BSD-2) uygulamanın içinde gelir.

## Geliştirme
Gerekenler: Node 22, Rust, [Tauri ön koşulları](https://v2.tauri.app/start/prerequisites/).
```
npm ci
npm run dev     # geliştirme penceresi
npm run build   # kurulum dosyası
```
Yeni sürüm: `src-tauri/tauri.conf.json` ve `package.json` içindeki sürümü artırıp `main`'e gönder. GitHub Actions `v<sürüm>` etiketini ve sürümü oluşturur, Mac ve Windows dosyalarını Releases'e koyar. Actions sekmesinden **Run workflow** ile elle de başlatılabilir.

## Lisans
MIT
