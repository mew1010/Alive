# Alive geliştirme notları

- Proje sahibiyle Türkçe konuşulur.
- Ponytail kuralları geçerli (`.claude/settings.json` eklentiyi kurar): en küçük eksiksiz değişiklik, istenmeyen seçenek ve soyutlama yok.
- Derleme: `powershell -ExecutionPolicy Bypass -File host\build.ps1`; çıktı `host/bin/Alive.exe`. Kod C# 5'tir (.NET Framework csc): `$"..."`, `?.`, `=>` üyeler, `out var` kullanılmaz. Linux'ta denetim: `mcs -langversion:5`.
- `host/Brain.cs` Windows'a bağlı olmamalı; davranış değişikliği `tests/BrainTest.cs` ile denenir.
- Ayar sayfası `ui/settings.html`; ana programla JSON iletileri sayfanın başındaki yorumda listelidir, ikisi birlikte güncellenir.
- Çizimler `studio/cat.js`'te kodla üretilir; değişince `node studio/export.mjs` çalıştırılır ve `pets/cat/*` birlikte gönderilir. Çizimler piksel sanatıdır (128 px hücre); her cins yetişkin ve yavru, üç kiloda (zayıf, normal, tombul) sayfasıyla, aynı animasyon listesiyle gelir.
- Sesler `studio/sounds.py` ile sentezlenir; değişince `python3 studio/sounds.py` çalıştırılır ve `sounds/*` birlikte gönderilir.
- Yayımlarken `tools/version.json` numarası artırılır ve `whatsnew.json`'a o sürümün maddeleri (tr + en) eklenir; güncellemeden sonraki ilk açılışta bildirim olarak gösterilir.
- `i18n/tr.json` ile `i18n/en.json` aynı anahtarları taşır (`host`: tepsi ve bildirimler, `ui`: ayar sayfası).
- Canlı her zaman üstte çalışır: kullanıcının işini engellememeli, tam ekranda gizlenmeli, hedef 30 fps ve düşük işlemci.
- `host/bin/`, `host/lib/`, kişisel veri, parola ve yerel yollar depoya girmez.
