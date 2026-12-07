# Alive

Masaüstünde yaşayan canlılar. İlk canlı Tarçın, turuncu tekir bir kedi. Bütün pencerelerin üstünde dolaşır, görev çubuğunu zemin olarak kullanır. Ekran kenarlarına tırmanır, tavanda asılı ilerler ve pencerelerin üstüne zıplar.

## Kurulum

Gerekenler: 64 bit Windows 10/11, git ve Microsoft Edge WebView2 Runtime (Windows 11'de kurulu gelir). Program Windows ile gelen C# derleyicisiyle derlenir. İlk derlemede ayar penceresi için WebView2 kitaplığı NuGet'ten indirilir, bu yüzden internet gerekir.

```powershell
git clone https://github.com/mew1010/Alive
```

```powershell
powershell -ExecutionPolicy Bypass -File Alive\host\build.ps1
```

```powershell
Alive\host\bin\Alive.exe
```

Ayarlar ve günlük `%LOCALAPPDATA%\Alive` içindedir. Kapatmak için tepsi menüsünü kullanın ya da şunu çalıştırın:

```powershell
Alive\host\bin\Alive.exe --exit
```

## Kullanım

- **Tıklama:** Tarçın mırlar, başının üstünde bir kalp çıkar.
- **Basılı tutup sürükleme:** Tarçın ensesinden kaldırılır. Ayakları ve kuyruğu sarkar, fareyi oynattıkça sallanır. Bırakınca fırlatıldığı hızla düşer ve ayaklarının üstüne iner.
- **Tepsideki kedi simgesine tıklama** ayar penceresini açar:
  - Maskot ve çizim tarzı: piksel (varsayılan) ya da yüksek çözünürlük. Önizlemede seçili canlı dolaşır.
  - Tüy rengi: turuncu tekir, gri tekir, siyah ya da krem.
  - Boy: küçük, orta ya da büyük.
  - Hareketlilik: sakin, normal ya da yaramaz.
  - Davranışlar: kenarlara ve tavana tırmanma, pencerelerin üstüne çıkma. İkisi de kapatılabilir.
  - Dil, Windows ile başlatma, güncelleme.
- **Sağ tıklama** (Tarçın'a ya da tepsideki simgeye) kısa menüyü açar: ayarlar, çağır, uyut, gizle, Windows ile başlat, güncelle, çıkış.
- Program zaten açıkken `Alive.exe` yeniden çalıştırılırsa ayar penceresi açılır.
- **Pencereler:** Tarçın pencerelerin görünen üst kenarlarına zıplar. Pencere taşınınca onunla birlikte gider, kapanınca ya da küçülünce düşer. Kenara gelince bazen aşağı bakar.
- **Fare:** İmleç Tarçın'ın yakınında durursa dönüp ona bakar. İmleç onun hizasında hızla geçerse kovalar; yaramaz modda daha sık, sakin modda nadiren. Uyurken imlece aldırmaz.
- Kendiliğinden uyuyacağı zaman çoğunlukla ekranın köşesine gidip orada kıvrılır.
- Tam ekran bir uygulama açıkken, oturum kilitliyken ve ekran kapalıyken Tarçın görünmez. Gece ve siz uzun süre boşta kalınca daha çok uyur.

## Güncelleme

Tepsi menüsünden **Güncellemeleri denetle** seçilir. GitHub'daki sürüm numarası denetlenir, yeni sürüm varsa program güncellenip yeniden açılır. Program saatte bir kendisi de denetler ve yeni sürüm varsa bildirir.

Klasör `git clone` ile alınmış olmalıdır, ZIP olarak indirilen kopya güncellenmez. Sonuç `%LOCALAPPDATA%\Alive\update.log` dosyasına yazılır.

## Geliştirme

- **Çizimler** `studio/cat.js` içinde kodla çizilir. Tarayıcıda `studio/index.html` dosyasını açınca bütün animasyonlar iki tarzda oynar.
- **Sprite sayfaları** şu komutla yeniden üretilir:

  ```powershell
  node studio/export.mjs
  ```

  Komut Playwright ister. `pets/cat/hd.png`, `pets/cat/pixel.png` ve `pets/cat/pet.json` dosyalarını yazar.
- **Ayar sayfası** `ui/settings.html` dosyasıdır. Tarayıcıda sahte veriyle açmak için depo kökünde şunu çalıştırıp `http://localhost:8080/ui/settings.html` adresini açın:

  ```powershell
  npx http-server .
  ```
- **Davranış testleri** Mono ile çalışır:

  ```bash
  mcs -r:System.Drawing.dll host/Brain.cs host/Desktop.cs host/Native.cs tests/BrainTest.cs -out:brain-test.exe && mono brain-test.exe
  ```

## Bilinen sınırlar

- Yalnız ana ekranda çalışır.
- Pencerelerin yalnız üst kenarı zemin sayılır; yan kenarlarına tırmanmaz.
