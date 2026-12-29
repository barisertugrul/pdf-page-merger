# PDF Sayfa Birleştirici

**Türkçe** | [English](#english)

Tek ve çift sayfaları ayrı ayrı taranmış bir belgeyi doğru sırayla tek PDF'te birleştirir.

## Kullanım

1. `index.html` dosyasını çift tıklayarak tarayıcıda aç.
2. Tek ve çift sayfa PDF'lerini kendi yuvalarına sürükle veya yuvaya tıklayıp seç.
3. Önizlemeden sırayı kontrol et, **Birleştir ve indir** düğmesine bas.

Kurulum ve internet gerekmez. Dosyalar bilgisayardan çıkmaz.

Ayrıntılı anlatım: `guide.html` (uygulamanın üst kısmından da açılır).

![Ekran görüntüsü](docs/screenshot.png)

- **Ters sırada tarandı:** Deste çevrilip arka yüzler sondan başa tarandıysa işaretle.
- **Sondaki boş sayfayı çıkar:** Son sayfa gerçekten boşsa çıkarır.
- **Yer değiştir:** Dosyalar yanlış yuvalara konduysa düzeltir.

Taramalar yeniden sıkıştırılmaz. Yer imleri ve form alanları gibi belge düzeyindeki bilgiler aktarılmaz.

## Bilinen sınırlar

- Chrome ve Edge'de denendi. Firefox'ta ve gerçek telefonda henüz denenmedi.
- İşlem tarayıcı belleğinde yapılır, yüzlerce MB'lık dosyalar denenmedi.
- Sonuç tarayıcının indirme klasörüne kaydedilir, kaynak dosyaların yanına değil.

## Test

```
node --test tests/*.test.js
```

## Paketleme

```
npm run build
```

Node.js 22.2 veya üstü gerekir, ek paket kurulmaz. Sürüm numarası `package.json` dosyasından okunur. `dist/` altında şunlar oluşur:

- `pdf-birlestirici/`: siteye yüklenecek klasör. Kullanıcı ZIP'i `download/` altında hazırdır.
- `pdf-birlestirici-site-<sürüm>.zip`: aynı klasörün cPanel gibi panellerden tek seferde yüklenecek hali.
- `pdf-sayfa-birlestirici-<sürüm>.zip`: kullanıcıların indireceği çevrimdışı sürüm.

### WordPress sitesine yükleme

1. cPanel Dosya Yöneticisi'nde WordPress'in kurulu olduğu klasörü aç (genellikle `public_html`, içinde `wp-content` görünür).
2. `pdf-birlestirici-site-<sürüm>.zip` dosyasını yükle ve orada ayıkla. FTP ile `pdf-birlestirici/` klasörünü yüklemek de aynı sonucu verir.
3. `https://siten.com/pdf-birlestirici/` adresini aç, sonra WordPress menüsüne **Özel bağlantı** olarak ekle.

WordPress'te kısa adı `pdf-birlestirici` olan bir sayfa oluşturma, adresi bu klasörle çakışır.
Yeni sürümde `package.json` içindeki sürümü artır, yeniden paketle ve sunucudaki klasörü yenisiyle değiştir.

### Sürüme özel içerik

Kaynak HTML dosyaları ZIP sürümünün kendisidir. `<!--site-only … site-only-->` içindekiler yalnızca site sürümünde görünür, `<!--zip-only-->` ile `<!--/zip-only-->` arasındakiler site sürümünden çıkarılır.

## Kütüphaneler

`vendor/` altında yerel kopya: pdf-lib 1.17.1 (MIT), pdf.js 3.11.174 (Apache 2.0).
pdf.js 4 ve sonrası yalnızca ES modülü olarak geldiği için `file://` üzerinden çalışmaz. Bu yüzden 3.x kullanılıyor.
Bu sürümdeki CVE-2024-4367 açığına karşı `isEvalSupported: false` ayarı kapatılmamalı.

## Lisans

MIT, bkz. `LICENSE.txt`. Uygulama serbestçe kullanılabilir, değiştirilebilir ve paylaşılabilir. `vendor/` altındaki kütüphaneler kendi lisanslarıyla dağıtılır.

---

<a id="english"></a>

# PDF Page Merger (English)

Merges a document whose odd and even pages were scanned into two separate PDFs, putting all pages back in the right order. The interface and the user guide are in Turkish.

## Features

- Runs in the browser. No installation, server or internet connection needed.
- Private: files are processed on your computer and never uploaded.
- Drag and drop or pick the files; the interface shows the next step.
- Thumbnail preview of the new page order before you download.
- Handles stacks scanned in reverse and can drop a blank last page.
- Warns when page counts do not match.
- Scans are copied without recompression. Document-level data such as bookmarks and form fields is not carried over.

## Usage

1. Download or clone this repository and open `index.html` in your browser.
2. Drop the PDF with pages 1, 3, 5… on **Tek sayfalar** (odd pages) and the one with pages 2, 4, 6… on **Çift sayfalar** (even pages).
3. If one file was scanned back to front, tick **Ters sırada tarandı** (scanned in reverse) under it.
4. Check the preview and click **Birleştir ve indir** (merge and download).

## Known limitations

- Tested in Chrome and Edge. Not yet tested in Firefox or on a real phone.
- Merging happens in browser memory; files of several hundred MB are untested.
- The result goes to the browser's download folder, not next to the source files.

## Development

Requires Node.js 22.2 or later. There are no packages to install.

```
npm test
npm run build
```

`npm run build` creates these in `dist/`, using the version in `package.json`:

- `pdf-birlestirici/`: the folder to upload to a website, with the offline ZIP included.
- `pdf-birlestirici-site-<version>.zip`: the same folder, for hosting panels such as cPanel.
- `pdf-sayfa-birlestirici-<version>.zip`: the offline edition for users.

The app is a set of static files, so it can sit in a folder next to WordPress or on any web host.

The bundled pdf.js stays on 3.x because later versions ship only as ES modules, which browsers do not load from `file://`. Keep `isEvalSupported: false`: it protects this version against CVE-2024-4367.

## License

[MIT](LICENSE.txt). The bundled libraries keep their own licenses: pdf-lib (MIT) and pdf.js (Apache 2.0).
