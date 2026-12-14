# Aeroport layout faylları (OpenStreetMap)

Oyun (`ucus/index.html`) bu faylları avtomatik oxuyur:

- `Baki_Heydar_Aliyev_layout.json` (UBBB)
- `Gence_layout.json` (UBBG)

Fayl yoxdursa, həmin aeroportda yalnız zolaqlar qurulur (OurAirports koordinatları) və gate seçimi olmur.

Format: metrlə, x = şərq, y = şimal, (0,0) = əsas zolağın ortası, heading = həqiqi dərəcə.

- `origin_latlon`: [lat, lon] — (0,0) nöqtəsinin coğrafi koordinatı
- `runways[]`: `centerline` [[x,y],[x,y]], `width_m`, `ends[]` { `ref`, `threshold` [x,y], `takeoff_heading` }
- `taxiways[]`: `points` [[x,y],...] (en susmaya görə 23 m)
- `aprons[]`, `terminals[]`, `buildings[]`: `polygon` [[x,y],...] (`height_m` istəyə bağlı)
- `stands[]`: `name`, `position` [x,y], `nose_heading` (istəyə bağlı)

Məlumat: © OpenStreetMap contributors (ODbL).
