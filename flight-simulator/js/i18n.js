// FlightSim: dil (EN / TR / RU) və qrafika keyfiyyəti ayarları.
// Tərcümə DOM səviyyəsində işləyir: ekrandakı hər mətn düyünü lüğətdən keçirilir (dinamik göstərişlər də).
// Açarlarda: rəqəmlər avtomatik "#" olur, "*" isə ad (şəhər, stand) yeridir → hədəfdə {1},{2}.
const LANGS={en:'English',tr:'Türkçe',ru:'Русский'};
// orijinal | en | tr | ru
const I18N_SRC=`
Fly|Fly|Uç|Летайте
Azerbaijan|Azerbaijan|Azerbaycan|над Азербайджаном
Quick start|Quick start|Hızlı başla|Быстрый старт
Airports|Airports|Havalimanları|Аэропорты
Camera|Camera|Kamera|Камера
Graphics quality|Graphics quality|Grafik kalitesi|Качество графики
Volume|Volume|Ses seviyesi|Громкость
Master volume|Master volume|Ana ses seviyesi|Общая громкость
Stick sensitivity|Stick sensitivity|Kumanda hassasiyeti|Чувствительность джойстика
Joystick and arrow keys|Joystick and arrow keys|Joystick ve ok tuşları|Джойстик и клавиши-стрелки
Invert pitch|Invert pitch|Yunuslamayı ters çevir|Инверсия тангажа
Swap up and down|Swap up and down|Yukarı ve aşağıyı değiştir|Поменять вверх и вниз
Normal|Normal|Normal|Обычная
Distance|Distance|Mesafe|Расстояние
✓ Selected · Owned|✓ Selected · Owned|✓ Seçildi · Sahip|✓ Выбран · Ваш
✓ Selected · Free Flight|✓ Selected · Free Flight|✓ Seçildi · Serbest Uçuş|✓ Выбран · Свободный полёт
# stands|# stands|# park yeri|# стоянок
Elev # m|Elev # m|Rakım # m|Высота # м
# km · ~# min|# km · ~# min|# km · ~# dk|# км · ~# мин
START|START|BAŞLA|СТАРТ
FLIGHT SIMULATOR|FLIGHT SIMULATOR|UÇUŞ SİMÜLATÖRÜ|АВИАСИМУЛЯТОР
Settings|Settings|Ayarlar|Настройки
Graphics|Graphics|Grafik|Графика
Language|Language|Dil|Язык
Quality and draw distance|Quality and draw distance|Kalite ve görüş mesafesi|Качество и дальность прорисовки
Interface language|Interface language|Arayüz dili|Язык интерфейса
Low|Low|Düşük|Низкое
Medium|Medium|Orta|Среднее
High|High|Yüksek|Высокое
Applies to the next flight|Applies to the next flight|Bir sonraki uçuşta uygulanır|Применится к следующему полёту
Done|Done|Tamam|Готово
Close|Close|Kapat|Закрыть
Create your pilot account|Create your pilot account|Pilot hesabını oluştur|Создайте аккаунт пилота
Sign in to save your money, aircraft and flight progress.|Sign in to save your money, aircraft and flight progress.|Paranı, uçaklarını ve ilerlemeni kaydetmek için giriş yap.|Войдите, чтобы сохранить деньги, самолёты и прогресс.
Continue with Google|Continue with Google|Google ile devam et|Продолжить с Google
Sign in with Google|Sign in with Google|Google ile giriş yap|Войти через Google
or|or|veya|или
Play as guest|Play as guest|Misafir olarak oyna|Играть как гость
You start with|You start with|Başlangıç paran|Вы начинаете с
and a free Airbus A320.|and a free Airbus A320.|ve ücretsiz bir Airbus A320.|и бесплатным Airbus A320.
Guest pilot|Guest pilot|Misafir pilot|Гость-пилот
Pilot|Pilot|Pilot|Пилот
Sign out|Sign out|Çıkış yap|Выйти
Balance|Balance|Bakiye|Баланс
Balans|Balance|Bakiye|Баланс
Earned|Earned|Kazanılan|Заработано
Flights|Flights|Uçuşlar|Полёты
Next aircraft|Next aircraft|Sonraki uçak|Следующий самолёт
# / # aircraft|# / # aircraft|# / # uçak|# / # самолётов
Start a new flight|Start a new flight|Yeni uçuş başlat|Начать новый полёт
FLY NOW|FLY NOW|ŞİMDİ UÇ|ЛЕТЕТЬ
Hangar|Hangar|Hangar|Ангар
Aircraft|Aircraft|Uçak|Самолёт
Sound · camera|Sound · camera|Ses · kamera|Звук · камера
📷 Arxadan|📷 Chase|📷 Arkadan|📷 Сзади
📷 Kokpit|📷 Cockpit|📷 Kokpit|📷 Кабина
📷 Pilot|📷 Pilot|📷 Pilot|📷 Пилот
📷 Kənardan|📷 Outside|📷 Dışarıdan|📷 Снаружи
📷 Qanad|📷 Wing|📷 Kanat|📷 Крыло
📷 Kino|📷 Cinematic|📷 Sinematik|📷 Кино
📷 Yaxınlaşma|📷 Approach|📷 Yaklaşma|📷 Заход
📷 Eniş|📷 Landing|📷 İniş|📷 Посадка
Arxadan|Chase|Arkadan|Сзади
Kokpit|Cockpit|Kokpit|Кабина
# flights · saved on this device|# flights · saved on this device|# uçuş · bu cihazda kayıtlı|Полётов: # · сохранено на этом устройстве
# flights · Google account|# flights · Google account|# uçuş · Google hesabı|Полётов: # · аккаунт Google
A320-200, A350-900, Boeing 737-800 və 787-9 by|A320-200, A350-900, Boeing 737-800 and 787-9 by|A320-200, A350-900, Boeing 737-800 ve 787-9:|A320-200, A350-900, Boeing 737-800 и 787-9:
Modellər oyun üçün miqyaslanıb, istiqamətləndirilib və teksturaları sıxılıb.|Models were scaled, oriented and texture-compressed for the game.|Modeller oyun için ölçeklendi, yönlendirildi ve dokuları sıkıştırıldı.|Модели масштабированы, ориентированы и сжаты для игры.
Aeroport həndəsəsi Overture Maps vasitəsilə (ODbL). Peyk şəkilləri: Esri, Maxar, Earthstar Geographics. Relyef: AWS Terrain Tiles. 3D mühərrik: three.js (MIT).|Airport geometry via Overture Maps (ODbL). Imagery: Esri, Maxar, Earthstar Geographics. Terrain: AWS Terrain Tiles. 3D engine: three.js (MIT).|Havalimanı geometrisi: Overture Maps (ODbL). Uydu: Esri, Maxar, Earthstar Geographics. Arazi: AWS Terrain Tiles. 3D motor: three.js (MIT).|Геометрия аэропорта: Overture Maps (ODbL). Снимки: Esri, Maxar, Earthstar Geographics. Рельеф: AWS Terrain Tiles. 3D-движок: three.js (MIT).
Buy|Buy|Satın al|Купить
Buy the * for *?|Buy the {1} for {2}?|{1} uçağını {2} karşılığında satın al?|Купить {1} за {2}?
Narrow-body|Narrow-body|Dar gövde|Узкофюзеляжный
Cargo|Cargo|Kargo|Грузовой
Wide-body|Wide-body|Geniş gövde|Широкофюзеляжный
Need $# more|Need $# more|$# daha gerekli|Нужно ещё $#
Need $#,# more|Need $#,# more|$#,# daha gerekli|Нужно ещё $#,#
Buy for $#,#|Buy for $#,#|$#,# karşılığında satın al|Купить за $#,#
Peyk şəkilləri: Esri, Maxar, Earthstar Geographics · Relyef: AWS Terrain Tiles · Aeroport, şəhər: © OpenStreetMap contributors, Overture Maps|Imagery: Esri, Maxar, Earthstar Geographics · Terrain: AWS Terrain Tiles · Airport, city: © OpenStreetMap contributors, Overture Maps|Uydu görüntüleri: Esri, Maxar, Earthstar Geographics · Arazi: AWS Terrain Tiles · Havalimanı, şehir: © OpenStreetMap contributors, Overture Maps|Снимки: Esri, Maxar, Earthstar Geographics · Рельеф: AWS Terrain Tiles · Аэропорт, город: © OpenStreetMap contributors, Overture Maps
Graphics · language · sound|Graphics · language · sound|Grafik · dil · ses|Графика · язык · звук
Terminal stand #|Terminal stand #|Terminal park yeri #|Стоянка терминала #
Remote stand #|Remote stand #|Uzak park yeri #|Удалённая стоянка #
Game, controls and graphics|Game, controls and graphics|Oyun, kontroller ve grafik|Игра, управление и графика
Credits|Credits|Emeği geçenler|Авторы
CREDITS|CREDITS|EMEĞİ GEÇENLER|АВТОРЫ
About|About|Hakkında|О игре
Exit|Exit|Çıkış|Выход
Leave the game|Leave the game|Oyundan çık|Выйти из игры
See All|See All|Tümü|Все
Choose your flight type|Choose your flight type|Uçuş türünü seç|Выберите тип полёта
Free Flight|Free Flight|Serbest Uçuş|Свободный полёт
Drag to rotate · pinch or scroll to zoom|Drag to rotate · pinch or scroll to zoom|Döndürmek için sürükle · yakınlaştırmak için iki parmak|Вращайте, проводя пальцем · масштаб — двумя пальцами
Log in to fly every aircraft in Free Flight|Log in to fly every aircraft in Free Flight|Serbest Uçuşta tüm uçakları uçurmak için giriş yap|Войдите, чтобы летать на всех самолётах в свободном полёте
Model yüklənmədi|Model failed to load|Model yüklenemedi|Модель не загрузилась
Fly anywhere with custom settings.|Fly anywhere with custom settings.|İstediğin ayarlarla her yere uç.|Летайте куда угодно со своими настройками.
Scheduled Flight|Scheduled Flight|Tarifeli Uçuş|Рейсовый полёт
Choose a route and flight plan.|Choose a route and flight plan.|Rota ve uçuş planı seç.|Выберите маршрут и план полёта.
Training|Training|Eğitim|Обучение
Learn and practice essential flight skills.|Learn and practice essential flight skills.|Temel uçuş becerilerini öğren ve çalış.|Изучайте и отрабатывайте основные навыки.
Challenges|Challenges|Görevler|Испытания
Complete specific aviation missions.|Complete specific aviation missions.|Özel havacılık görevlerini tamamla.|Выполняйте авиационные задания.
Earn money on every flight and unlock bigger aircraft.|Earn money on every flight and unlock bigger aircraft.|Her uçuşta para kazan, daha büyük uçakların kilidini aç.|Зарабатывайте на каждом полёте и открывайте большие самолёты.
A320 is free. Earn money on flights to unlock the others.|A320 is free. Earn money on flights to unlock the others.|A320 ücretsiz. Diğerlerini açmak için uçuşlardan para kazan.|A320 бесплатный. Зарабатывайте на полётах, чтобы открыть остальные.
Selected|Selected|Seçili|Выбран
Locked|Locked|Kilitli|Закрыт
Owned|Owned|Sahipsin|Куплен
Free · Owned|Free · Owned|Ücretsiz · Sahipsin|Бесплатно · Куплен
Next|Next|İleri|Далее
Configure your flight|Configure your flight|Uçuşunu ayarla|Настройте полёт
Departure Airport|Departure Airport|Kalkış Havalimanı|Аэропорт вылета
Arrival Airport|Arrival Airport|Varış Havalimanı|Аэропорт прибытия
Departure runway|Departure runway|Kalkış pisti|Взлётная полоса
Start position|Start position|Başlangıç konumu|Начальная позиция
Flight plan|Flight plan|Uçuş planı|План полёта
Time of day|Time of day|Günün saati|Время суток
Weather|Weather|Hava durumu|Погода
Traffic|Traffic|Trafik|Трафик
Start Flight|Start Flight|Uçuşu Başlat|Начать полёт
Flight|Flight|Uçuş|Полёт
Clear|Clear|Açık|Ясно
Few clouds|Few clouds|Az bulutlu|Малооблачно
Rain|Rain|Yağmur|Дождь
Storm|Storm|Fırtına|Гроза
Snow|Snow|Kar|Снег
Fog|Fog|Sis|Туман
#:# · Sunrise|#:# · Sunrise|#:# · Gün doğumu|#:# · Рассвет
#:# · Golden hour|#:# · Golden hour|#:# · Altın saat|#:# · Золотой час
#:# · Twilight|#:# · Twilight|#:# · Alacakaranlık|#:# · Сумерки
Sunrise|Sunrise|Gün doğumu|Рассвет
Golden hour|Golden hour|Altın saat|Золотой час
Twilight|Twilight|Alacakaranlık|Сумерки
Cloudy|Cloudy|Bulutlu|Облачно
#:# · Morning|#:# · Morning|#:# · Sabah|#:# · Утро
#:# · Day|#:# · Day|#:# · Gündüz|#:# · День
#:# · Sunset|#:# · Sunset|#:# · Gün batımı|#:# · Закат
#:# · Night|#:# · Night|#:# · Gece|#:# · Ночь
Sound|Sound|Ses|Звук
Engines, cabin announcements, GPWS|Engines, cabin announcements, GPWS|Motorlar, kabin anonsları, GPWS|Двигатели, объявления, GPWS
On|On|Açık|Вкл
Off|Off|Kapalı|Выкл
Start camera|Start camera|Başlangıç kamerası|Стартовая камера
Change in flight with the 📷 button|Change in flight with the 📷 button|Uçuşta 📷 düğmesiyle değiştir|Меняется в полёте кнопкой 📷
Chase|Chase|Takip|Снаружи
Cockpit|Cockpit|Kokpit|Кабина
Controls|Controls|Kontroller|Управление
From a gate press|From a gate press|Kapıdan|У гейта нажмите
; the aircraft taxis to the runway. Press|; the aircraft taxis to the runway. Press|düğmesine bas; uçak piste taksi yapar. Ardından|; самолёт поедет к полосе. Нажмите
: the autopilot (|: the autopilot (|: otopilot (|: автопилот (
) climbs to cruise altitude (# ft or higher over mountains) and follows the route,|) climbs to cruise altitude (# ft or higher over mountains) and follows the route,|) seyir irtifasına (# ft, dağların üzerinde daha yüksek) tırmanır ve rotayı izler,|) наберёт крейсерскую высоту (# футов, над горами выше) и поведёт по маршруту,
speeds up time. On approach fly through the green rings and touch down gently.|speeds up time. On approach fly through the green rings and touch down gently.|zamanı hızlandırır. Yaklaşmada yeşil halkalardan geç ve yumuşak in.|ускоряет время. На заходе пролетайте через зелёные кольца и мягко садитесь.
Keyboard: arrows, W/S throttle, B brake, C camera, A autopilot, T time, Space = PUSHBACK/TAKEOFF.|Keyboard: arrows, W/S throttle, B brake, C camera, A autopilot, T time, Space = PUSHBACK/TAKEOFF.|Klavye: oklar, W/S gaz, B fren, C kamera, A otopilot, T zaman, Space = PUSHBACK/TAKEOFF.|Клавиатура: стрелки, W/S тяга, B тормоз, C камера, A автопилот, T время, Space = PUSHBACK/TAKEOFF.
Loading model…|Loading model…|Model yükleniyor…|Загрузка модели…
Yüklənir|Loading|Yükleniyor|Загрузка
Xəritə yüklənir…|Loading map…|Harita yükleniyor…|Загрузка карты…
Xəritə yüklənir… *|Loading map… {1}|Harita yükleniyor… {1}|Загрузка карты… {1}
* yüklənir…|Loading {1}…|{1} yükleniyor…|Загрузка {1}…
Bakı|Baku|Bakü|Баку
Gəncə|Ganja|Gence|Гянджа
Bakıya|to Baku|Bakü'ye|в Баку
Gəncəyə|to Ganja|Gence'ye|в Гянджу
İstanbul|Istanbul|İstanbul|Стамбул
Trabzon|Trabzon|Trabzon|Трабзон
Tbilisi|Tbilisi|Tiflis|Тбилиси
Moskva|Moscow|Moskova|Москва
Tivat|Tivat|Tivat|Тиват
Praqa|Prague|Prag|Прага
Roma|Rome|Roma|Рим
İstanbula|to Istanbul|İstanbul'a|в Стамбул
Trabzona|to Trabzon|Trabzon'a|в Трабзон
Tbilisiyə|to Tbilisi|Tiflis'e|в Тбилиси
Moskvaya|to Moscow|Moskova'ya|в Москву
Tivata|to Tivat|Tivat'a|в Тиват
Praqaya|to Prague|Prag'a|в Прагу
Romaya|to Rome|Roma'ya|в Рим
Kruiz · # km · * → *|Cruise · # km · {1} → {2}|Seyir · # km · {1} → {2}|Крейсер · # км · {1} → {2}
Bakı · Heydər Əliyev|Baku · Heydar Aliyev|Bakü · Haydar Aliyev|Баку · Гейдар Алиев
Səhər|Morning|Sabah|Утро
Günəş çıxışı|Sunrise|Gün doğumu|Рассвет
Qızıl saat|Golden hour|Altın saat|Золотой час
Alaqaranlıq|Twilight|Alacakaranlık|Сумерки
Gündüz|Day|Gündüz|День
Gün batımı|Sunset|Gün batımı|Закат
Gecə|Night|Gece|Ночь
Yerdə|On ground|Yerde|На земле
Zolaqda|On runway|Pistte|На полосе
Dırmanma|Climb|Tırmanış|Набор высоты
Kruiz|Cruise|Seyir|Крейсер
Enmə|Descent|Alçalma|Снижение
Yaxınlaşma|Approach|Yaklaşma|Заход
Son yaxınlaşma|Final approach|Son yaklaşma|Финальный заход
Toxunuş|Touchdown|Teker koyma|Касание
Taksi (AP)|Taxi (AP)|Taksi (AP)|Руление (АП)
Taksi (əl ilə)|Taxi (manual)|Taksi (manuel)|Руление (вручную)
Stand|Stand|Park yeri|Стоянка
Boarding|Boarding|Biniş|Посадка пассажиров
Deboarding|Deboarding|İniş|Высадка пассажиров
Pushback|Pushback|Pushback|Буксировка
Kənardan|Outside|Dışarıdan|Снаружи
Avto-əyləc|Autobrake|Otomatik fren|Автоторможение
BAĞLA|CLOSE|KAPAT|ЗАКРЫТЬ
DAVAM ET|CONTINUE|DEVAM ET|ПРОДОЛЖИТЬ
Uçuş başlamadı|Flight did not start|Uçuş başlamadı|Полёт не начался
Layout yüklənmədi|Layout failed to load|Yerleşim yüklenemedi|Схема не загрузилась
Səs açılmadı|Sound could not start|Ses açılamadı|Звук не включился
Sürətlənir...|Accelerating...|Hızlanıyor...|Разгон...
Burun qalxır!|Rotate!|Burun kalkıyor!|Подъём носа!
Yerdə şassi yığıla bilməz|Gear can't be retracted on the ground|Yerde iniş takımı toplanamaz|На земле шасси не убрать
Spoylerlər enişdə özü açılır|Spoilers deploy by themselves on landing|Spoyler inişte kendiliğinden açılır|Спойлеры выпускаются сами при посадке
Qrafika avtomatik azaldıldı (*) · Ayarlardan dəyişmək olar|Graphics lowered automatically ({1}) · change it in Settings|Grafik otomatik düşürüldü ({1}) · Ayarlardan değiştirilebilir|Графика снижена автоматически ({1}) · можно изменить в настройках
Şassini yığ: GEAR düyməsi (G)|Retract the gear: GEAR button (G)|İniş takımını topla: GEAR düğmesi (G)|Уберите шасси: кнопка GEAR (G)
⚠ Şassini burax: GEAR düyməsi (G)|⚠ Lower the gear: GEAR button (G)|⚠ İniş takımını indir: GEAR düğmesi (G)|⚠ Выпустите шасси: кнопка GEAR (G)
Şassi buraxılmamışdı! Enişdən əvvəl GEAR düyməsini (G) bas.|The gear was up! Press GEAR (G) before landing.|İniş takımı açık değildi! İnişten önce GEAR (G) düğmesine bas.|Шасси не выпущены! Нажмите GEAR (G) перед посадкой.
Əl ilə idarə · AP düyməsi avtopilotu qaytarır|Manual control · AP button re-engages the autopilot|Manuel kontrol · AP düğmesi otopilotu geri açar|Ручное управление · кнопка AP включает автопилот
Avtopilot # ft-ə qalxır · ⏩ ilə vaxtı sürətləndir|Autopilot climbing to # ft · ⏩ speeds up time|Otopilot # ft'e tırmanıyor · ⏩ ile zamanı hızlandır|Автопилот набирает # футов · ⏩ ускоряет время
Kruiz # ft · * # km · ⏩ sürətləndir|Cruise # ft · {1} # km · ⏩ speed up|Seyir # ft · {1} # km · ⏩ hızlandır|Крейсер # футов · {1} # км · ⏩ ускорить
Enməyə başladıq · * # km|Starting descent · {1} # km|Alçalmaya başladık · {1} # km|Начали снижение · {1} # км
* zolaq #-ə yaxınlaşırıq · şassi buraxılır|Approaching {1} runway # · gear down|{1} pist #'e yaklaşıyoruz · iniş takımı iniyor|Заходим на {1}, полоса # · шасси выпускаются
* zolaq * · TAKEOFF düyməsini bas|{1} runway {2} · press TAKEOFF|{1} pist {2} · TAKEOFF düğmesine bas|{1}, полоса {2} · нажмите TAKEOFF
* hava limanına endin. Uçuş tamamlanmadı.|You landed at {1} airport. Flight not completed.|{1} havalimanına indin. Uçuş tamamlanmadı.|Вы сели в аэропорту {1}. Полёт не завершён.
*-ə taksi · sarı xətti izlə|Taxi to {1} · follow the yellow line|{1}'e taksi · sarı çizgiyi izle|Руление к {1} · следуйте по жёлтой линии
* · dayanır, mühərriklər söndürülür|{1} · stopping, engines shutting down|{1} · duruyor, motorlar kapatılıyor|{1} · остановка, двигатели выключаются
* · hazırdır · PUSHBACK düyməsini bas (Space)|{1} · ready · press PUSHBACK (Space)|{1} · hazır · PUSHBACK düğmesine bas (Space)|{1} · готово · нажмите PUSHBACK (Space)
Avtomatik taksi: * · # kt · AP söndür = əl ilə|Auto taxi: {1} · # kt · AP off = manual|Otomatik taksi: {1} · # kt · AP kapat = manuel|Авторуление: {1} · # уз · AP выкл = вручную
Avtomatik taksi: zolaq * · # kt · AP söndür = əl ilə|Auto taxi: runway {1} · # kt · AP off = manual|Otomatik taksi: pist {1} · # kt · AP kapat = manuel|Авторуление: полоса {1} · # уз · AP выкл = вручную
Sarı xəttə qayıt · # kt|Return to the yellow line · # kt|Sarı çizgiye dön · # kt|Вернитесь на жёлтую линию · # уз
Zolaq * üzərində düzlənir|Lining up on runway {1}|Pist {1} üzerinde hizalanıyor|Выравнивание на полосе {1}
Zolaq görünür: sürətli uçuş söndürüldü|Runway in sight: time acceleration off|Pist göründü: hızlandırma kapatıldı|Полоса в зоне видимости: ускорение выключено
Yaşıl halqalardan keç ✈ · PAPI: # ağ + # qırmızı = düzgün|Fly through the green rings ✈ · PAPI: # white + # red = on slope|Yeşil halkalardan geç ✈ · PAPI: # beyaz + # kırmızı = doğru|Пролетайте через зелёные кольца ✈ · PAPI: # белых + # красных = на глиссаде
Yumşaq toxunuş… joystiki azca yuxarı çək|Gentle touchdown… pull the stick back slightly|Yumuşak teker koyma… kolu hafifçe geri çek|Мягкое касание… слегка потяните ручку
Qaz ver (THR / W), joystik ilə dön, BRAKE ilə dayan · AP = avtomatik taksi|Throttle up (THR / W), steer with the stick, stop with BRAKE · AP = auto taxi|Gaz ver (THR / W), kolla dön, BRAKE ile dur · AP = otomatik taksi|Дайте газ (THR / W), рулите ручкой, тормоз BRAKE · AP = авторуление
Qanad: ekranı sürüşdürərək ətrafa bax|Wing: drag to look around|Kanat: etrafa bakmak için kaydır|Крыло: проведите, чтобы осмотреться
Kino: kadrlar avtomatik dəyişir|Cinematic: shots change automatically|Sinematik: çekimler otomatik değişir|Кино: планы меняются автоматически
Yaxınlaşma: zolağın qabağından izləmə|Approach: tracking from before the runway|Yaklaşma: pist önünden izleme|Заход: съёмка перед полосой
Eniş: zolaq kənarından izləmə|Landing: tracking from beside the runway|İniş: pist kenarından izleme|Посадка: съёмка сбоку от полосы
Kokpit: ekranı sürüşdürərək ətrafa bax · iki dəfə toxun = irəli|Cockpit: drag to look around · double-tap = forward|Kokpit: etrafa bakmak için kaydır · çift dokun = ileri|Кабина: проведите, чтобы осмотреться · двойное касание = вперёд
360°: ekranı barmaqla sürüşdür, iki barmaqla (və ya təkərlə) yaxınlaşdır|360°: drag to orbit, pinch (or scroll) to zoom|360°: döndürmek için kaydır, yakınlaştırmak için iki parmak (veya tekerlek)|360°: проведите для обзора, щипок (или колесо) для зума
Körpü terminaldan təyyarənin qapısına qoşulur|Jet bridge connecting to the aircraft door|Körük uçağın kapısına bağlanıyor|Телетрап подстыковывается к двери
Qapılar bağlanır, körpü çəkilir|Doors closing, jet bridge retracting|Kapılar kapanıyor, körük çekiliyor|Двери закрываются, телетрап отходит
Qapılar bağlanır, pilləkən və avtobus gedir|Doors closing, stairs and bus leaving|Kapılar kapanıyor, merdiven ve otobüs gidiyor|Двери закрываются, трап и автобус уезжают
Yük qapısı bağlanır, yükləyici gedir|Cargo door closing, loader leaving|Kargo kapısı kapanıyor, yükleyici gidiyor|Грузовой люк закрывается, погрузчик уезжает
Pilləkən və avtobus yaxınlaşır|Stairs and bus approaching|Merdiven ve otobüs yaklaşıyor|Подъезжают трап и автобус
Pushback: yedək maşını təyyarəni geri itələyir|Pushback: the tug pushes the aircraft back|Pushback: çekici uçağı geri itiyor|Буксировка: тягач толкает самолёт назад
Yedək maşını təyyarəni taksi yoluna döndərir|The tug turns the aircraft onto the taxiway|Çekici uçağı taksi yoluna çeviriyor|Тягач разворачивает самолёт на рулёжку
Yedək maşını ayrılır və çəkilir|The tug disconnects and drives clear|Çekici ayrılıyor ve uzaklaşıyor|Тягач отцепляется и отъезжает
Sərnişinlər minir: #/# · ⏩ ilə sürətləndir|Boarding: #/# · ⏩ to speed up|Yolcular biniyor: #/# · ⏩ ile hızlandır|Посадка: #/# · ⏩ ускорить
Sərnişinlər düşür: #/# · ⏩ ilə sürətləndir|Deboarding: #/# · ⏩ to speed up|Yolcular iniyor: #/# · ⏩ ile hızlandır|Высадка: #/# · ⏩ ускорить
Bu stand bu təyyarə üçün kiçikdir|This stand is too small for this aircraft|Bu park yeri bu uçak için küçük|Эта стоянка мала для этого самолёта
↩️ Geri qayıtdın|↩️ You went back|↩️ Geri döndün|↩️ Вы вернулись
⏩ ləğv edildi|⏩ cancelled|⏩ iptal edildi|⏩ отменено
💥 Gövdə üstə enmə|💥 Belly landing|💥 Gövde üstü iniş|💥 Посадка на брюхо
💥 Qəza|💥 Crash|💥 Kaza|💥 Авария
💥 Sərt enmə|💥 Hard landing|💥 Sert iniş|💥 Жёсткая посадка
Relyefə çırpıldın.|You hit the terrain.|Araziye çarptın.|Вы врезались в рельеф.
Təyyarə zolaqdan çıxdı.|The aircraft left the runway.|Uçak pistten çıktı.|Самолёт выкатился с полосы.
Zolaqdan kənara endin.|You landed off the runway.|Pistin dışına indin.|Вы сели мимо полосы.
Uçuş zonasından çıxdın|You left the flight area|Uçuş bölgesinden çıktın|Вы покинули зону полётов
Yenidən cəhd et.|Try again.|Tekrar dene.|Попробуйте снова.
Şaquli sürət: # ft/dəq|Vertical speed: # ft/min|Dikey hız: # ft/dk|Вертикальная скорость: # фут/мин
Toxunma: # ft/dəq|Touchdown: # ft/min|Teker koyma: # ft/dk|Касание: # фут/мин
Halqalar: #/# · Uçuş vaxtı: # dəq|Rings: #/# · Flight time: # min|Halkalar: #/# · Uçuş süresi: # dk|Кольца: #/# · Время полёта: # мин
* · # sərnişin düşdü|{1} · # passengers deboarded|{1} · # yolcu indi|{1} · высажено пассажиров: #
* · # t yük boşaldıldı|{1} · # t cargo unloaded|{1} · # t yük boşaltıldı|{1} · выгружено # т груза
Yükləyici maşın yaxınlaşır|Cargo loader approaching|Yükleyici araç yaklaşıyor|Подъезжает погрузчик
Bilet gəliri (# sərnişin)|Ticket revenue (# passengers)|Bilet geliri (# yolcu)|Доход от билетов (# пасс.)
Yük gəliri (# t)|Cargo revenue (# t)|Kargo geliri (# t)|Доход от груза (# т)
Yük yüklənir: #% · ⏩ ilə sürətləndir|Loading cargo: #% · ⏩ to speed up|Kargo yükleniyor: %# · ⏩ ile hızlandır|Погрузка: #% · ⏩ ускорить
Yük boşaldılır: #% · ⏩ ilə sürətləndir|Unloading cargo: #% · ⏩ to speed up|Kargo boşaltılıyor: %# · ⏩ ile hızlandır|Разгрузка: #% · ⏩ ускорить
Yük boşaldıldı: #%|Cargo unloaded: #%|Kargo boşaltıldı: %#|Груз выгружен: #%
Sərnişinlər düşdü: #/#|Passengers deboarded: #/#|Yolcular indi: #/#|Пассажиры вышли: #/#
Bərə uçuşu (zolaqdan)|Ferry flight (from runway)|Feribot uçuşu (pistten)|Перегоночный полёт (с полосы)
Eniş keyfiyyəti *|Landing quality {1}|İniş kalitesi {1}|Качество посадки {1}
Yumşaq eniş bonusu|Soft landing bonus|Yumuşak iniş bonusu|Бонус за мягкую посадку
Halqalar (#)|Rings (#)|Halkalar (#)|Кольца (#)
Qazanc|Earnings|Kazanç|Заработок
Hangarda almağa hazırdır!|Ready to buy in the hangar!|Hangarda almaya hazır!|Можно купить в ангаре!
* qalıb|{1} to go|{1} kaldı|осталось {1}
ETA # dəq|ETA # min|ETA # dk|ETA # мин
# dəq|# min|# dk|# мин
sağa dön →|turn right →|sağa dön →|поверните направо →
← sola dön|← turn left|← sola dön|← поверните налево
 · çox sürətli!| · too fast!| · çok hızlı!| · слишком быстро!
 xoş gəldiniz!| welcome!| hoş geldiniz!| добро пожаловать!
`;
const I18N={ex:new Map(),pat:[]};
const i18nNorm=s=>s.replace(/-?\d+(?:[.,]\d+)?/g,'#');
const NUMRE='(-?\\d+(?:[.,]\\d+)?)';
I18N_SRC.split('\n').forEach(l=>{if(!l.trim())return;const p=l.split('|');if(p.length<4)return;const k=i18nNorm(p[0].trim()),v={en:p[1],tr:p[2],ru:p[3]};
  if(k.includes('*')){const kinds=[];const re=new RegExp('^'+k.replace(/[.?+^$()[\]{}\\|]/g,'\\$&').replace(/[#*]/g,c=>{kinds.push(c);return c==='#'?NUMRE:'(.+?)'})+'$');I18N.pat.push({re,kinds,v})}
  else I18N.ex.set(k,v)});
let LANG=(()=>{try{const l=localStorage.getItem('fsLang');if(LANGS[l])return l}catch(e){}const n=(navigator.language||'en').slice(0,2);return n==='tr'||n==='ru'?n:'en'})();
// Bir sətri tərcümə et (tapılmasa orijinal qalır). '#' = rəqəm (sırayla), {n} = n-ci ad (özü də tərcümə olunur)
function tr(s){if(!s)return s;const m=s.match(/^(\s*)([\s\S]*?)(\s*)$/),core=m[2];if(!core||!/[A-Za-zƏəĞğİıÖöÜüŞşÇç]/.test(core))return s;
  const e=I18N.ex.get(i18nNorm(core));
  if(e){const nums=core.match(/-?\d+(?:[.,]\d+)?/g)||[];let i=0;return m[1]+e[LANG].replace(/#/g,()=>nums[i++]??'#')+m[3]}
  for(const p of I18N.pat){const r=core.match(p.re);if(!r)continue;const nums=[],names=[];p.kinds.forEach((k,i)=>(k==='#'?nums:names).push(r[i+1]));
    let i=0;return m[1]+p.v[LANG].replace(/#/g,()=>nums[i++]??'#').replace(/\{(\d)\}/g,(_,n)=>tr(names[n-1]||''))+m[3]}
  return s}
const I18_NODE=new WeakMap();
function trNode(n){const pe=n.parentElement;if(pe&&pe.closest('[translate=no]'))return;const d=n.data,rec=I18_NODE.get(n);if(rec&&rec.out===d)return;const src=d;const o=tr(src);I18_NODE.set(n,{src,out:o});if(o!==d)n.data=o}
function trWalk(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{const p=n.parentNode;return p&&(p.nodeName==='SCRIPT'||p.nodeName==='STYLE')?2:1}});let n;while(n=w.nextNode())trNode(n)}
function trAll(){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const r=I18_NODE.get(n);if(r&&r.out===n.data)n.data=r.src;I18_NODE.delete(n);trNode(n)}
  document.documentElement.lang=LANG}
const I18_OBS=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')trNode(m.target);else m.addedNodes.forEach(n=>{if(n.nodeType===3)trNode(n);else if(n.nodeType===1&&n.nodeName!=='SCRIPT'&&n.nodeName!=='STYLE')trWalk(n)})}});
function setLang(l){if(!LANGS[l])return;LANG=l;try{localStorage.setItem('fsLang',l)}catch(e){}trAll();setRender()}

// ---- Qrafika keyfiyyəti ----
// Qrafika presetləri. z16: bu hündürlükdən (m, yerdən) aşağıda z16 relyef plitələri (≈0.9 m/piksel peyk şəkli) yüklənir, 0 = yox.
// ss: ekran 1x olsa belə bu qədər supersampling (kənarlar hamar, detallar kəskin); dmin 0 = ekranın öz sıxlığından aşağı düşmür
// det: yaxın relyef detalı; shd: bina kölgəsi məsafəsi (×3.6 km); near/nearN: detallı ağac radiusu (m) və növ üzrə sayı; forest/fr: peyk meşəsi — hissə üzrə ağac sayı və radius; park: parkinqdəki maşın sayı
// cs: buludların yerdəki kölgəsi; cir: lələkli buludlar; lamps: apron projektorlarının real işıq sayı; wet: yaş zolaqda işıq əksləri; part: yağış/qar sıxlığı
// sbox: təyyarə ətrafında kölgə sahəsinin yarım eni (m); aniso: yer teksturlarının anizotrop filtri; ck: kokpit ekran miqyası
const GFX_P={low:{dpr:1.25,dmin:0.9,shadow:1024,tree:1300,treeDens:0.3,tiles:160,z16:0,sbox:80,aniso:4,ck:1,det:0,shd:0,near:0,nearN:0,forest:0,fr:0,park:250,cs:0,cir:0,lamps:0,wet:0,part:.3},
  med:{dpr:1.75,dmin:1,shadow:2048,tree:2300,treeDens:0.5,tiles:280,z16:0,sbox:80,aniso:8,ck:1.5,det:1,shd:.6,near:110,nearN:160,forest:420,fr:1500,park:600,cs:1,cir:1,lamps:1,wet:1,part:.55},
  high:{dpr:2,dmin:1.25,shadow:4096,tree:3600,treeDens:0.75,tiles:520,z16:600,sbox:100,aniso:16,ck:2,det:1,shd:.7,near:200,nearN:420,forest:900,fr:2500,park:1200,cs:1,cir:1,lamps:2,wet:1,part:1},
  ultra:{dpr:2.5,dmin:0,ss:1.5,shadow:4096,tree:5200,treeDens:1,tiles:600,z16:1400,sbox:140,aniso:16,ck:2,det:1,shd:1.1,near:300,nearN:800,forest:1700,fr:3600,park:2000,cs:1,cir:1,lamps:3,wet:1,part:1.5}};
const GFX_ORDER=['low','med','high','ultra'];
let GFXQ=null;
function gfxSet(q,first){if(!GFX_P[q])q='med';try{localStorage.setItem('fsGfx',q)}catch(e){}GFXQ=Object.assign({q},GFX_P[q]);
  if(typeof FAR_TREE!=='undefined')FAR_TREE=GFXQ.tree;
  if(typeof DPR!=='undefined'){const nat=devicePixelRatio||1;DPR.max=Math.min(Math.max(nat,GFXQ.ss||0),GFXQ.dpr);DPR.min=Math.min(DPR.max,GFXQ.dmin||nat);DPR.v=first&&typeof MOBILE!=='undefined'&&MOBILE?Math.min(DPR.max,1.5):DPR.max;if(typeof renderer!=='undefined'){renderer.setPixelRatio(DPR.v)}}
  // ağac sıxlığı dəyişəndə hazır ağac çankları yenidən qurulsun
  if(!first&&typeof CITY!=='undefined'&&CITY.cities)for(const C of CITY.cities)for(const c of C.chunks.values())if(c.mTree){c.mTree.parent&&c.mTree.parent.remove(c.mTree);c.mTree=null}
  setRender()}
(()=>{let q=null;try{q=localStorage.getItem('fsGfx')}catch(e){}const mob=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent),weak=(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);
  gfxSet(q||(mob?(weak?'low':'med'):'high'),true)})();

// ---- Ayarlar paneli (başlanğıc ekranı + menyu) ----
function setRender(){document.querySelectorAll('.setGfx .fc').forEach(c=>{c.classList.toggle('on',c.dataset.v===GFXQ.q);c.onclick=()=>{try{localStorage.setItem('fsGfxU','1')}catch(e){}gfxSet(c.dataset.v)}});
  document.querySelectorAll('.setLang .fc').forEach(c=>{c.classList.toggle('on',c.dataset.v===LANG);c.onclick=()=>setLang(c.dataset.v)})}
function spSettings(on){const el=document.getElementById('spSet');if(el){el.classList.toggle('on',on);setRender()}}
document.addEventListener('DOMContentLoaded',()=>{trAll();I18_OBS.observe(document.body,{subtree:true,childList:true,characterData:true});setRender()});
if(document.readyState!=='loading'){trAll();I18_OBS.observe(document.body,{subtree:true,childList:true,characterData:true});setRender()}
