# Alive geliştirme notları

- Proje sahibiyle Türkçe konuşulur.
- Derleme: `powershell -ExecutionPolicy Bypass -File host\build.ps1`; çıktı `host/bin/Alive.exe`. Kod C# 5'tir (.NET Framework csc): `$"..."`, `?.`, `=>` üyeler, `out var` kullanılmaz. Linux'ta denetim: `mcs -langversion:5`.
- `host/Brain.cs` Windows'a bağlı olmamalı; davranış değişikliği `tests/BrainTest.cs` ile denenir.
- Çizimler `studio/cat.js`'te kodla üretilir; değişince `node studio/export.mjs` çalıştırılır ve `pets/cat/*` birlikte gönderilir. Her canlı iki tarzda (yüksek çözünürlük, piksel) aynı animasyon listesiyle gelir.
- Yayımlarken `tools/version.json` numarası artırılır ve `whatsnew.json`'a o sürümün maddeleri (tr + en) eklenir; güncellemeden sonraki ilk açılışta bildirim olarak gösterilir.
- `i18n/tr.json` ile `i18n/en.json` aynı anahtarları taşır.
- Canlı her zaman üstte çalışır: kullanıcının işini engellememeli, tam ekranda gizlenmeli, hedef 30 fps ve düşük işlemci.
- `host/bin/`, kişisel veri, parola ve yerel yollar depoya girmez.
