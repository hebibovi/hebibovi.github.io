# Aeroport layout faylları (OpenStreetMap)

Oyun (`ucus/index.html`) bu faylları avtomatik oxuyur:

- `UBBB.json`: Bakı, Heydər Əliyev
- `UBBG.json`: Gəncə
- `UBBN.json`: Naxçıvan
- `UBBL.json`: Lənkəran (ən çox E kodu, 1 stand)
- `UBBQ.json`: Qəbələ
- `UBBY.json`: Zaqatala (yalnız C kodu: A320/737 ölçülü)
- `LTFM.json`: İstanbul · `LTCG.json`: Trabzon · `UGTB.json`: Tbilisi · `UUEE.json`: Moskva Şeremetyevo
- `LYTV.json`: Tivat · `LKPR.json`: Praqa · `LIRF.json`: Roma Fiumiçino

Beynəlxalq aeroportların xəritə çərçivələri (koordinat mərkəzi, düzləşdirmə) `tools/regions.py` və `index.html` → `REGIONS`-dadır; ikisi eyni olmalıdır.
Şəhər: `CITIES=IST python3 tools/build_city.py SRC assets/city`, su: `WREG=IST python3 tools/build_water.py SRC assets/world`.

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
- `aprons[]`: apron poliqonları, [[lat, lon], ...]
- `taxiways[]`: {`ref`, `w` (en, m), `pts` [[lat, lon], ...]}
- `buildings[]`: {`name`, `kind` (`terminal` / `hangar` / `building`), `h` (hündürlük, m), `poly` [[lat, lon], ...]}
- `extra_runways[]`: əsas zolaqdan başqa zolaqlar (`runways` ilə eyni format), yalnız 3D görünüş üçün

Oyun bunlardan 3D aeroport qurur: beton apron, asfalt taksi yolları (sarı orta xətt), terminal və
hangarlar, contact stand-larda jet bridge-lər.

Stand-lar həndəsi hesablanır, real gate nömrələri deyil. Təyyarənin footprint-i (qanad açıqlığı ×
uzunluq + təhlükəsizlik məsafəsi) apron poliqonuna sığmalı, binalara və taksi yollarına toxunmamalıdır.

Məlumat: © OpenStreetMap contributors (ODbL).

Əlavə: `UBBG.json`-dakı `S9` (Cargo stand 9, F kodu) əl ilə əlavə olunub: apronun cənub-şərq ucunda
An-225 footprint-i (88.4 × 84 m + 7.5 m) eyni qaydalarla yoxlanıb; taksi marşrutu S8-in marşrutuna qoşulur.
`build_layouts.py` yenidən işə salınsa, bu stand-ı yenidən əlavə etmək lazımdır. Bunun üçün yalnız lazım olan
aeroportu qurmaq olar: `ONLY=UBBN python3 tools/build_layouts.py`.

Taksi yolu zolağın ucuna çatmayan aeroportlarda (Naxçıvan, Zaqatala) təyyarə zolağa ortadan çıxır və
uca qədər zolaq üzərində geri taksi edir (backtrack), real həyatdakı kimi.
