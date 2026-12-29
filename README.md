# PDF Sayfa Birleştirici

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
