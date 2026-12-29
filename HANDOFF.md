# HANDOFF (2026-12-30)

## Yapılanlar
- Sıralama ve birleştirme mantığı (`merge.js`) ve 10 birim testi.
- Sürükle-bırak arayüzü, önizleme, ters sıra, yer değiştirme, sondaki boş sayfayı çıkarma.
- Kullanım kılavuzu (`guide.html`), uygulamanın üst kısmından açılır.
- Chrome'da `file://` üzerinden gerçek taramalarla (10 + 10 sayfa) denendi. Sayfa görüntüleri kaynakla birebir aynı.

## Kalanlar / bilinen sınırlar
- Firefox ve Edge'de denenmedi.
- Çok büyük dosyalar (yüzlerce MB) denenmedi; işlem tarayıcı belleğinde yapılır.
- Çıktı tarayıcının indirme klasörüne gider, kaynak klasöre otomatik kaydedilmez.
