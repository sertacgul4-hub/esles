<p align="center"><img src="app-icon.png" width="128" alt="Eşleş"></p>

<h1 align="center">Eşleş</h1>

<p align="center"><b>Başvurmadan önce nerede durduğunu bil.</b></p>

<p align="center"><a href="https://sertacgul4-hub.github.io/esles/">Türkçe rehber</a> · <a href="https://sertacgul4-hub.github.io/esles/en/">English guide</a> · <a href="https://github.com/sertacgul4-hub/esles/releases/latest">Son sürüm</a> · <a href="SECURITY.md">Güvenlik</a> · <a href="README.md">README (English)</a></p>

İş ilanını CV'nle karşılaştıran masaüstü uygulaması: uyum puanı, güçlü yönler, açıklar, CV maddeleri ve başvuru notu. Ücretsiz, açık kaynak ve yerel: metnin bir işlem başlatana kadar bilgisayarından çıkmaz, sonra yalnızca seçtiğin yapay zekâ sağlayıcısına gider.

## Eşleş iş başında

<p align="center"><img src="docs/media/demo.gif" width="860" alt="Eşleş demo"></p>

<table>
<tr><td align="center"><img src="docs/media/home.png" width="420" alt="Ana ekran"><br><sub>Ana ekran</sub></td><td align="center"><img src="docs/media/result.png" width="420" alt="Eşleştirme sonucu"><br><sub>Eşleştirme sonucu</sub></td></tr>
<tr><td align="center"><img src="docs/media/settings.png" width="420" alt="Yapay zekâ ayarları"><br><sub>Yapay zekâ ayarları</sub></td><td align="center"><img src="docs/media/dark.png" width="420" alt="Koyu görünüm"><br><sub>Koyu görünüm</sub></td></tr>
</table>

<sub>Ekranlardaki veriler örnektir.</sub>

## Neler yapar
- İlanı ve CV'ni yapıştır ya da PDF, Word veya metin dosyası olarak sürükle.
- 0–100 arası uyum puanı ve net bir değerlendirme.
- İlandaki beklentiyi CV'ndeki kanıtla eşleştiren güçlü yönler.
- Açıklar ve her biri için dürüst bir öneri.
- CV'ye doğrudan yapıştırılabilecek maddeler, eksik anahtar kelimeler ve başlık önerisi.
- İlanın dilinde, 400 karakterin altında başvuru notu.

## İndir ve kullan
- **macOS (Apple Silicon, macOS 11+):** [Son sürüm](https://github.com/sertacgul4-hub/esles/releases/latest) sayfasından `Esles_<sürüm>_aarch64.dmg`. Aç ve Eşleş'i Uygulamalar klasörüne sürükle.
- **Windows (x64):** Aynı sayfadan `Esles_<sürüm>_x64-setup.exe`. Yalnızca senin kullanıcın için kurulur, yönetici izni gerekmez.
- **İlk açılış:** **Ayarlar**'dan bir API anahtarı ekle. **Gemini** anahtarı [aistudio.google.com/apikey](https://aistudio.google.com/apikey) adresinden ücretsiz alınır ve ücretsiz kotası vardır; **Claude** anahtarı [console.anthropic.com](https://console.anthropic.com/settings/keys) adresinden alınır, kullandıkça ücretlendirilir. **Bağlantıyı dene** anahtarın çalışıp çalışmadığını hemen gösterir.
- **Henüz imzasız:** İlk sürümlerde Apple notarization ve Windows Authenticode imzası yok, bu yüzden sistem bir kez uyarır. macOS'ta uygulamayı açmayı dene, sonra Sistem Ayarları → Gizlilik ve Güvenlik altında **Yine de Aç**'ı seç (ya da `xattr -cr "/Applications/Esles.app"`). Windows'ta SmartScreen'de **Ek bilgi → Yine de çalıştır**.
- **Özetler:** Her sürümde `SHA256SUMS.txt` bulunur. İndirdiğin dosyayı `shasum -a 256 <dosya>` (macOS) ya da `Get-FileHash <dosya>` (Windows) ile karşılaştır.

## Kısayollar
| Kısayol | İşlev |
|---|---|
| ⌘/Ctrl + Enter | İlanı ve CV'yi eşleştir |
| ⌘/Ctrl + , | Yapay zekâ ayarlarını aç |
| Esc | Süren isteği durdur |
| Drop a file on a text box | PDF, Word ya da metin dosyasını içine oku |

## Derleme
Gerekenler: Node 22, Rust (stable) ve sistemine göre [Tauri ön koşulları](https://v2.tauri.app/start/prerequisites/).

```sh
npm ci
npm run dev     # canlı yenilemeyle çalıştır
npm run build   # bu makine için kurulum dosyası
```

Uygulama `src/` içinde düz HTML, CSS ve JavaScript'tir (çatı yok, derleme adımı yok); `src-tauri/` içindeki küçük bir [Tauri 2](https://tauri.app) kabuğunda çalışır. Ortak kod `src/shared/` içindedir.

**Sürüm yayınlama:** `src-tauri/tauri.conf.json` ve `package.json` içindeki `version`'ı artırıp `main`'e gönder. GitHub Actions macOS ve Windows'u derler, `v<sürüm>` etiketini ve sürümü oluşturur, `SHA256SUMS.txt`'yi ekler. **Actions → Release → Run workflow** ile elle de başlatabilirsin.

## Gizlilik ve güncellemeler
- Analitik, hesap ya da bize ait bir sunucu yok.
- API anahtarın, ayarların ve metinlerin yalnızca bilgisayarındaki uygulama deposunda saklanır.
- Metin yalnızca işlem düğmesine bastığında ve yalnızca seçtiğin sağlayıcıya (Google ya da Anthropic) HTTPS ile gider. O istek için sağlayıcının kendi veri politikası geçerlidir.
- Uygulama kendini güncellemez. Yeni sürümler [Releases](https://github.com/sertacgul4-hub/esles/releases) ve [indirme sayfası](https://sertacgul4-hub.github.io/esles/)'nda yayınlanır.

## Kardeş uygulama
[Kısalt](https://github.com/sertacgul4-hub/kisalt) metni karakter sınırına sığdırır.

## Lisans ve teşekkürler
Eşleş'in kaynak kodu [MIT Lisansı](LICENSE) ile yayınlanır.
- Masaüstü kabuğu: [Tauri](https://tauri.app) (MIT / Apache-2.0).
- PDF okuma: [pdf.js](https://github.com/mozilla/pdf.js) (Apache-2.0).
- Word okuma: [mammoth.js](https://github.com/mwilliamson/mammoth.js) (BSD-2-Clause).
