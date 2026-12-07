# Alive

Masaüstünde yaşayan canlılar. İlk canlı Tarçın, turuncu tekir bir kedi. Bütün pencerelerin üstünde dolaşır, görev çubuğunu zemin olarak kullanır.

## Kurulum

Gerekenler: 64 bit Windows 10/11 ve git. Ek indirme gerekmez, program Windows ile gelen C# derleyicisiyle derlenir.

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
- **Sağ tıklama** (Tarçın'a ya da tepsideki kedi simgesine) menüyü açar:
  - Çağır, uyut ya da uyandır, gizle.
  - Çizim: yüksek çözünürlük ya da piksel.
  - Boy: küçük, orta ya da büyük.
  - Hareketlilik: sakin, normal ya da yaramaz.
  - Dil, Windows ile başlatma, güncelleme.
- **Tepsi simgesine sol tıklama** Tarçın'ı imlecin üstünden ekrana düşürür.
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
- **Davranış testleri** Mono ile çalışır:

  ```bash
  mcs host/Brain.cs tests/BrainTest.cs -out:brain-test.exe && mono brain-test.exe
  ```

## Bilinen sınırlar

- Yalnız ana ekranda çalışır.
- Kenarlara tırmanma ve pencerelerin üstüne çıkma sonraki sürümlerde gelecek.
