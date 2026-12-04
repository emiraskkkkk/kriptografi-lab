# Şifre Atölyesi

Sezar, Affine ve Vigenere şifreleri için tarayıcıda çalışan bir Türkçe kriptografi uygulaması. Her yöntemin şifreleme, de-şifreleme ve şifre kırma ekranı vardır.

## Çalıştırma

Ana klasördeki `index.html` dosyasını bir tarayıcıda açın. Bu dosya, uygulamanın kodunu, stillerini ve yazı tipini içerir. Şifreleme ve analiz işlemleri çevrimdışı da çalışır.

## Yöntemler

Alfabedeki 29 harf A = 0 ile Z = 28 arasında numaralanır. I/ı ile İ/i ayrı harflerdir. Uygulama metindeki boşlukları çıkarır.

| Yöntem | Şifreleme anahtarı | Anahtar bilinmediğinde |
| --- | --- | --- |
| Sezar | 0–28 arasında bir kaydırma | 29 olasılığı dener ve sonuçları Türkçede sık geçen kelimelere ve harf dizilerine göre sıralar. |
| Affine | 1–28 arasında bir çarpan ve 0–28 arasında bir öteleme | 812 geçerli çifti dener ve olası düz metinleri Sezar ile aynı ölçütlerle sıralar. |
| Vigenere | Türkçe harflerden oluşan boşluksuz bir kelime | Önce 2–8 konumluk kaydırmalardaki eşleşmelerden, tekrarlanan harf dizilerinden ve sütunlardaki harf dağılımlarından bir anahtar uzunluğu seçer. Ardından yalnızca bu uzunluk için, her sütundaki harf sıklıklarını Türkçeyle karşılaştırarak anahtar adaylarını üretir. Adayları kelimelere, ikili ve üçlü harf dizilerine ve ünlü-ünsüz örüntülerine göre sıralar. |

Örneğin Sezar ekranında `IİZ` metnini 1 anahtarıyla şifrelerseniz sonuç `İJA` olur. Aynı anahtarla de-şifreleme işlemi başlangıçtaki metni verir.

Vigenere şifre kırma ekranında **Kaydırma ve frekans analizi** bölümünü açarak yedi kaydırmanın eşleşme sayılarını, hangi uzunluğun seçildiğini ve her sütun için önerilen anahtar harfini görebilirsiniz. Kısa veya sürekli aynı diziyi tekrarlayan metinlerde farklı anahtarlar benzer sonuç verebilir.

## Kaynak kod

- [src/ciphers.js](src/ciphers.js) alfabeyi, anahtar kontrollerini, üç şifreleme yöntemini ve anahtar arama algoritmalarını içerir.
- [src/app.js](src/app.js) kullanıcı girişlerini, sayfa geçişlerini ve sonuçların gösterimini yönetir.
- [src/dial.js](src/dial.js) seçilen anahtara göre harfleri eşleyen şifre diskini çizer.
- [src/index.html](src/index.html) arayüz şablonu, [src/styles.css](src/styles.css) görünüm dosyasıdır.
- [build.cjs](build.cjs) bu kaynaklardan ana klasördeki `index.html` dosyasını üretir. Yazı tipinin lisansı [src/FONT-LICENSE.txt](src/FONT-LICENSE.txt) dosyasındadır.

Kaynakları düzenledikten sonra Node.js yüklü bir bilgisayarda proje klasöründen şu komutu çalıştırın ve güncellenen `index.html` dosyasını da değişikliklerle birlikte kaydedin.

```sh
node build.cjs
```

## GitHub Pages

Depo ayarlarında **Settings → Pages → Deploy from a branch** seçeneğini açın. Dal olarak **main**, klasör olarak **/ (root)** seçip **Save** düğmesine basın. Yayın tamamlandığında aynı sayfadaki **Visit site** bağlantısı uygulamayı açar. [GitHub Pages yayın ayarları](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
