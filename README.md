# Local Hard Refresh

Klasik HTML, CSS, JavaScript ve PHP projelerinde dosyayı kaydettikten sonra tarayıcıyı elle yenilemek istemediğim için hazırladığım küçük bir Chrome uzantısı.

Uzantı, açık sayfanın HTML belgesini ve aynı siteden yüklenen CSS/JavaScript dosyalarını tarayıcı üzerinden takip eder. Bir değişiklik algıladığında ilgili localhost sekmelerini önbelleği kullanmadan yeniler.

## Kurulum

1. Bu depoyu bilgisayarınıza indirin veya klonlayın.
2. Chrome'da `chrome://extensions` adresini açın.
3. Sağ üst köşedeki **Geliştirici modu** seçeneğini etkinleştirin.
4. **Paketlenmemiş öğe yükle** düğmesine basın.
5. Depodaki `extension` klasörünü seçin.

Uzantıyı daha sonra kolayca açabilmek için Chrome araç çubuğuna sabitleyebilirsiniz.

## Kullanım

Projenizi Apache, PHP'nin geliştirme sunucusu veya benzer bir yerel sunucu üzerinden açın:

```text
http://localhost/projex/
```

Ardından:

1. Chrome araç çubuğundaki **Local Hard Refresh** simgesine tıklayın.
2. Açılan panelde **Başlat** düğmesine basın.
3. Chrome site erişimi isterse izin verin.
4. Paneli kapatıp çalışmaya devam edin.

HTML, CSS veya JavaScript kaynağı değiştiğinde sayfa genellikle bir saniye içinde yenilenir. İzlemeyi kapatmak istediğinizde paneli yeniden açıp **Durdur** düğmesine basabilirsiniz.

> Doğrudan `file:///` adresiyle açılan dosyalar izlenmez. Sayfanın `http://` veya `https://` üzerinden sunulması gerekir.

## Neler takip edilir?

- Açık sayfanın ana HTML/PHP çıktısı
- Aynı origin üzerinden yüklenen CSS dosyaları
- Aynı origin üzerinden yüklenen harici JavaScript dosyaları

CDN gibi başka domainlerden gelen dosyalar takip edilmez. Sayfa her istekte rastgele veya zamana bağlı farklı içerik üretiyorsa sürekli değişmiş görünebilir.

## Proje yapısı

```text
extension/
├── manifest.json       Chrome uzantısı ayarları
├── background.js       İzinler ve sekme yenileme işlemleri
├── content-panel.js    Sayfa üzerinde açılan kontrol paneli
└── page-monitor.js     Kaynak değişikliklerini takip eden kod
```

Uzantının çalışması için gereken her şey `extension` klasöründedir.

## Sorun yaşarsanız

- Uzantı kodunu güncellediyseniz `chrome://extensions` sayfasından uzantıyı yeniden yükleyin.
- Sayfanın `localhost` üzerinden açıldığından emin olun.
- Panelde durumun **Otomatik yenileme açık** olarak göründüğünü kontrol edin.
- Site erişim iznini reddettiyseniz uzantıyı yeniden başlatıp tekrar izin verin.
