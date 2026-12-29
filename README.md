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

## Kütüphaneler

`vendor/` altında yerel kopya: pdf-lib 1.17.1 (MIT), pdf.js 3.11.174 (Apache 2.0).
pdf.js 4 ve sonrası yalnızca ES modülü olarak geldiği için `file://` üzerinden çalışmaz. Bu yüzden 3.x kullanılıyor.
Bu sürümdeki CVE-2024-4367 açığına karşı `isEvalSupported: false` ayarı kapatılmamalı.
