# Aeroport layout faylları (OpenStreetMap)

Oyun (`ucus/index.html`) bu faylları avtomatik oxuyur:

- `UBBB.json`: Bakı, Heydər Əliyev
- `UBBG.json`: Gəncə

Fayllar `ucus/tools/build_layouts.py` ilə OpenStreetMap məlumatından (Overture Maps vasitəsilə,
`ucus/tools/fetch_overture.py`) yaradılır. Fayl yoxdursa, aeroportda yalnız zolaq olur, gate seçimi olmur.

Format (koordinatlar WGS84 lat/lon, heading həqiqi şimaldan dərəcə ilə):

- `runways[]`: `id`, `width_m`, `ends` { ucun adı: {`lat`, `lon`} }
- `default_departure`: gate-dən başlayanda qalxış zolağının ucu
- `stands[]`:
  - `id`, `name`, `type` (`contact` / `remote`)
  - `icao_code`: C, E və ya F
  - `aircraft`: bu stand-a sığan təyyarələr
  - `position` {`lat`, `lon`}: burun dayanma nöqtəsi
  - `nose_heading`: burnun istiqaməti
  - `pushback_m`: pushback məsafəsi
  - `taxi_out` { zolaq ucu: [[lat, lon], ...] }: taksi marşrutu

Stand-lar həndəsi hesablanır, real gate nömrələri deyil. Təyyarənin footprint-i (qanad açıqlığı ×
uzunluq + təhlükəsizlik məsafəsi) apron poliqonuna sığmalı, binalara və taksi yollarına toxunmamalıdır.

Məlumat: © OpenStreetMap contributors (ODbL).
