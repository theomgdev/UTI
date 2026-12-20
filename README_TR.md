# UTI: Korelasyon Arayan Ağlar, Sınavda

**[Web sitesi](https://theomgdev.github.io/UTI/tr/)** · [English](README.md) · [Makale (İngilizce)](PAPER.md) · [2025 orijinal whitepaper](archive/UTI-2025-whitepaper.md) · [Tartışmalar](https://github.com/theomgdev/UTI/discussions)

Her nöron tek bir soru sorsa, *"bir an önce benimle kim ateşlendi?"*, ve bağlantılarını buna göre kursa ne olur? Öğretmen yok, geri yayılım yok, eğitimle kullanım arasında çizgi yok. **Birleşik Zekâ Teorisi (UTI)** buydu: beyni bir karınca yuvası gibi gören, Ağustos 2025'te tek bir deney bile içermeyen iddialı bir whitepaper olarak yayınladığım fikir.

Bu repo ikinci baskı. Orijinaldeki her iddia bir soruya çevrildi, CPU'da test edildi, kırk yıllık teoriyle karşılaştırıldı ve sonra ya korundu, ya düzeltildi, ya da atıldı. Çöken iddiaların bazıları, iddiaların kendisinden daha ilginç çıktı.

## Ne tuttu, ne çöktü

| 2025 iddiası | Sonuç | Tek satırda |
|---|---|---|
| Ters fark öğrenme kuralı | **Bozuk, düzeltildi** | Aslında Hebb artı gizli bir sabit kayma; kapasite *N* yerine √*N* gibi büyüyor |
| Döngüler kısa süreli bellek | **Tuttu** | Döngüler bilinen teorik sınır olan 0.27 yüküne kadar kendini tekrar ediyor |
| "Sonuca varana kadar düşünür" | **Tuttu** | Belirsiz ipuçlarında oturma süresi 1 adımdan 20+ adıma çıkıyor |
| İkili birimler öğrenmeyi kararlı tutar | **Yarı doğru** | İkili + ağırlık bütçesi: %97 hatırlama. Sürekli birim: %29. Bütçesiz: herkes çöküyor |
| 7-70 kuralı | **Yasa değil, ayar düğmesi** | Erken payı %0 ile %100 arasında; 1/*t* öğrenmede tam olarak *H*(0.07*T*)/*H*(*T*) |
| Rüya-durumu eğitimi | **Algoritmanın yarısı** | Tek başına rüya ortalamayı öğreniyor; rüya eksi uyanıklık tek tek örnekleri (%85 → %100) |
| Kayıpsız büyüme | **Bozuk, düzeltildi** | Saf büyümede eski anıların %41'i kalıyor; tekrar (rehearsal) ile %91 |
| Kullanım sırasında öğrenme güvenlik riski | **Doğrulandı, formülüyle** | Tek bir kullanıcı ağı ≈ 2.9 (*S*/η)√(*K*/*N*) tekrarda ele geçiriyor |
| Dondurulmuş güvenlik çekirdeği | **Sadece zaman kazandırıyor** | 1.000 tekrarda sağlam, 3.000'de bozuk. Sınırlı plastisite (η/γ ≲ 4) dayanıyor |

Türetmeler, şekiller ve tek tek doğrulanmış 50 kaynakla tam hikâye **[PAPER.md](PAPER.md)** dosyasında (İngilizce).

## Altı satırda yeni teori

1. **Merkezlenmiş korelasyon.** Bir adım önce hemfikir olduğun nöronlarla bağı güçlendir, karşı çıkanlarla zayıflat, eşit miktarda.
2. **Bütçeli plastisite.** Her nöronun toplam gelen bağ gücü belli aralıkta kalır.
3. **Rüya ve uyanıklık.** Dünyanın gösterdiği ile ağın kendi başına yapacağı arasındaki farktan öğren.
4. **Karakter bir takvimdir.** Erken deneyimin ne kadar sayılacağını öğrenme hızı takvimi ve kendini pekiştirme belirler.
5. **Sessizce büyü, sonra tekrar et.** Yeni gelenler sessiz başlar; yeni şeyler öğrenmeden önce eski anılar tekrar oynatılır.
6. **Dünyanın yazabileceğini sınırla.** Kullanım sırasındaki plastisite temele demirli kalır.

## Kendin çalıştır

Her şey NumPy ile CPU'da, yaklaşık üç dakikada çalışır.

```bash
git clone https://github.com/theomgdev/UTI.git
cd UTI
pip install -r requirements.txt
./run_all.sh            # results/ ve figures/ klasörlerini yeniden üretir
python -m pytest -q     # cebiri ve temel davranışı kontrol eder
```

Python yok mu elinin altında? Her deney tarayıcıda da çalışıyor, satır satır JavaScript'e taşındı ve makalenin sayıları seninkilerin yanına çiziliyor: **[theomgdev.github.io/UTI/experiments](https://theomgdev.github.io/UTI/experiments/)**.

## Sorular, fikirler, tekrar üretimler

Soru sormak, fikir paylaşmak ya da kendi sonuçlarını göstermek için [Tartışmalar](https://github.com/theomgdev/UTI/discussions) sayfası açık; Türkçe yazabilirsin. Hata bildirimleri ve makaledeki düzeltmeler [issues](https://github.com/theomgdev/UTI/issues) kısmına. En çok neyin işe yaradığı [CONTRIBUTING.md](CONTRIBUTING.md) dosyasında.

## Lisans

MIT, bkz. [LICENSE](LICENSE).
