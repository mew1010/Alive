> # ⚠️ ALIVE ARTIK FLOWERS'IN İÇİNDE — FLOWERS'I GÜNCELLEYİN VEYA KURUN!
> **Bu depo artık geliştirilmiyor.** Alive'ın tüm özellikleri [Flowers](https://github.com/mew1010/Flowers) içine taşındı; ayar penceresinin üstündeki anahtarla Flowers ve Alive arasında geçilir. **0.23.0 son sürümdür:** açıldığında bu bilgisayardan kendini siler (adınız, cinsiniz ve hatırlatıcılarınız Flowers'a aktarılır). **FLOWERS'I GÜNCELLEMEZSENİZ KEDİNİZ BİR DAHA AÇILMAZ.**
>
> # ⚠️ ALIVE IS NOW INSIDE FLOWERS — UPDATE OR INSTALL FLOWERS!
> **This repository is no longer developed.** Everything in Alive moved into [Flowers](https://github.com/mew1010/Flowers); a switch at the top of its settings window flips between Flowers and Alive. **0.23.0 is the final release:** on launch it removes itself from this computer (your pet's name, breed and reminders are moved to Flowers). **IF YOU DO NOT UPDATE FLOWERS, YOUR PET WILL NEVER START AGAIN.**

# Alive

Masaüstünde yaşayan canlılar. İlk canlı, on dört cinsten birini seçip ad verebileceğiniz bir kedi. Bütün pencerelerin üstünde dolaşır, görev çubuğunu zemin olarak kullanır ve çoğunlukla sağda, tepsi simgelerinin yanında takılır. Pencerelerin üstüne zıplar, kenarlarından aşağı bakar; mırlar, ara sıra ekrana çizik atar, cama vurur ya da camı buğular.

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

- **Tıklama:** Kedi mırlar, başının üstünde bir kalp çıkar.
- **Basılı tutup sürükleme:** Kedi ensesinden kaldırılır. Ayakları ve kuyruğu sarkar, fareyi oynattıkça sarkaç gibi sallanır. Bırakınca fırlatıldığı hızla düşer ve ayaklarının üstüne iner.
- **Tepsideki kedi simgesine tıklama** ayar penceresini açar:
  - Maskot kartı: ad ve yaş aynı satırda. Önizlemede seçili canlı dolaşır; ad kutusuna yazılan ad tepsi simgesinin ipucunda ve hoş geldin penceresinde görünür. Yaş yetişkin ya da 1-2 aylık yavru; yavru küçük ve tombuldur, başı iri, kuyruğu kısa, gözleri bebek mavisi.
  - Cins (altta, iki satırlı, yana kayan şerit; Türkiye'deki yaygınlığa göre sıralı): tekir, British Shorthair, Scottish Fold, İran kedisi, Maine Coon (varsayılan), Ragdoll, Van kedisi, Ankara kedisi, Siyam, smokin (tuxedo), Bengal, Sfenks, Rus mavisi ya da Habeş kedisi. Her cinsin kendi yapısı, tüy uzunluğu, deseni ve göz rengi var: Scottish Fold'un katlı kulakları, İran kedisinin basık yüzü, Bengal'in rozetleri, Ragdoll'un beyaz eldivenleri gibi. Tekir kartına basınca bir baloncukta tekirin 14 kürk rengi küçük resimlerle açılır (sarman, gri, krem, kömür, kara, beyazlı tekir/sarman/gri, alaca siyah-beyaz ve sarı-beyaz, calico, karey, van desenli); aynı gövde, yalnız kürk değişir. Diğer cinslerin kartlarında da aynı baloncuk var (British, Scottish Fold, İran, Maine Coon, Ragdoll, Siyam, Ankara, Van, Bengal, Habeş, Sfenks, smokin): mavi, siyah, krem, leylak, gümüş tekir, uçlu renkler (blue, chocolate, lilac, flame), calico, snow ve silver Bengal, sorrel Habeş gibi toplam 54 ek kürk; Rus mavisinde yalnız mavi kabul edildiği için yok.
  - Boy: küçük, orta ya da büyük (varsayılan büyük).
  - Hareketlilik: sakin, normal ya da yaramaz (varsayılan yaramaz).
  - Davranış: pencerelerin üstüne çıkma ve ekranla oynama (ikisi de açık gelir).
  - Hatırlatmalar sekmesi: su iç (varsayılan saatte bir) ve ayağa kalk (varsayılan yarım saatte bir), ikisi de açık gelir. Kendi hatırlatmalarınız da eklenebilir: yazdığınız metin belli bir saatte (bir kez, her gün ya da hafta içi) ya da belli aralıkla (20 dakika ile 4 saat arası) söylenir.
  - Dil, Windows ile başlatma, güncelleme.
  - Üst köşede kedinin o an kullandığı işlemci, bellek ve ekran kartı (Flowers'taki gibi; ayar penceresi sayılmaz). Değer yükselince turuncu, sonra kırmızı olur.
- **Sağ tıklama** (kediye ya da tepsideki simgeye) kısa menüyü açar: ayarlar, çağır, uyut, gizle, Windows ile başlat, güncelle, çıkış.
- Program zaten açıkken `Alive.exe` yeniden çalıştırılırsa ayar penceresi açılır.
- **Pencereler:** Kedi pencerelerin görünen üst kenarlarına zıplar. Pencere taşınınca onunla birlikte gider, kapanınca ya da küçülünce düşer. Kenara gelince bazen aşağı bakar.
- **Fare:** İmleç kedinin yakınında durursa dönüp ona bakar. İmleç onun hizasında hızla geçerse kovalar; yakında yavaş dolaşırsa çömelip kalçasını sallar ve üstüne atılır. İmleç biraz yukarıdaysa pusu kurup sıçrar, patisiyle yakalamaya çalışır. Yaramaz modda daha sık, sakin modda nadiren. Uyurken imlece aldırmaz.
- **Sarsma:** Kedi tutulup hızla sallanırsa yere inince tüylerini kabartır, sırtını kamburlaştırıp tıslar, sonra kaçar.
- **Saat:** Görev çubuğu alttaysa kedi ara sıra saatin üstüne gider, aşağı saate bakar ve bir süre orada oturur.
- **Ekranla oynama:** Kedi ara sıra oturup patisini kaldırır ve cama çizik atar: ekranda birkaç saniye üç pençe izi kalır. Bazen cama üç kez vurur ve buğulu pati izleri bırakır, bazen de burnunu cama dayayıp soluk verir, camda buğu kalır.
- **Hatırlatma:** Vakti gelince kedi olduğu yerde oturur, başının üstünde bir balon çıkar: "Su içme vakti!" gibi kısa bir yazı, **Tamam** ve **10 dk sonra** düğmeleri. Aralıklı hatırlatmalar yalnız bilgisayar başındayken sayar; 10 dakika boşta kalınca baştan sayar. Tam ekran uygulama açıkken bekler, kapanınca söyler. Bilgisayar kapalıyken kaçırılan saatli hatırlatma, bilgisayar bir saat içinde açılırsa söylenir.
- İlk kurulumda Windows ile başlatma açılır. Güncellemeden sonraki ilk açılışta yenilikler ayar penceresinde, ekranın ortasında gösterilir.
- Kendiliğinden uyuyacağı zaman çoğunlukla ekranın köşesine gidip orada kıvrılır. Uyanınca esner ya da gerinir; otururken yoğurur, bazen hayali bir ava pusu kurar, yaramazken kuyruğunu kovalar.
- Tam ekran bir uygulama açıkken, oturum kilitliyken ve ekran kapalıyken kedi görünmez. Gece ve siz uzun süre boşta kalınca daha çok uyur.

## Güncelleme

Tepsi menüsünden **Güncellemeleri denetle** seçilir. GitHub'daki sürüm numarası denetlenir, yeni sürüm varsa program güncellenip yeniden açılır. İndirme sürerken ayar penceresinde ilerleme çubuğu ve yüzde görünür. Program saatte bir kendisi de denetler ve yeni sürüm varsa bildirir.

Klasör `git clone` ile alınmış olmalıdır, ZIP olarak indirilen kopya güncellenmez. Sonuç `%LOCALAPPDATA%\Alive\update.log` dosyasına yazılır.

## Geliştirme

- **Çizimler** `studio/cat.js` içinde kodla çizilir. Tarayıcıda `studio/index.html` dosyasını açınca bütün animasyonlar yetişkin ve yavru hâliyle oynar.
- **Sprite sayfaları** şu komutla yeniden üretilir:

  ```powershell
  node studio/export.mjs
  ```

  Komut Playwright ister. Her cins için yetişkin ve yavru sprite sayfalarını (`pets/cat/<cins>[-kitten].png`) ve `pets/cat/pet.json` dosyasını yazar.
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
- Pencerelerin yalnız üst kenarı zemin sayılır.
