# Livery bake (Caspian Air)
Hər təyyarə üçün UV-ləri yenidən açır və boyanı 3-D səth mövqeyinə görə metrlə çəkir. Həndəsə dəyişmir (`verify.py` yoxlayır).

    mkdir -p WORK/orig && for f in A225 A320fg A350 A380 A3ST B737 B744 B787; do git show 2e39c18^:flight-simulator/assets/aircraft/$f.glb > WORK/orig/$f.glb; done
    cp -r flight-simulator/tools/livery WORK/liv && cd WORK && python3 liv/bake.py A320 B737 ... && python3 liv/verify.py

`bake.py`/`verify.py` içindəki repo yolunu (`REPO`) öz yolunuzla əvəz edin. Tələb: numpy, Pillow.
