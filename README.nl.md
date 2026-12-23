# TuxPhone Installer

[Deutsch](README.md) · [English](README.en.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · Nederlands · [Português](README.pt.md) · [日本語](README.ja.md)

[Tuxphone](https://github.com/LiohMoeller/Tuxphone/blob/main/README.nl.md)

> [!WARNING]
> Alfa voor OnePlus 6 en Pixel 3a (geen 6T of XL). Maak een externe back-up en houd een herstelimage bij de hand. **Alle gegevens op de telefoon worden gewist. Controleer het model en het Fastboot-menu.** Ontgrendelen wist ook alle gegevens. Maak eerst een back-up! Na een fout start je telefoon mogelijk niet meer op. Stop bij twijfel.

## Apparaatmodellen

| Modellen | Android | SoC | Installer |
| --- | --- | --- | --- |
| OnePlus 6 | enchilada | sdm845 | Alpha |
| Google Pixel 3a | sargo | sdm670 | Alpha |
| Fairphone 5 | fp5 | sc7280 | Gepland |
| SHIFTphone 8 | otter | sc7280 | Gepland |

Voor geplande modellen is nog geen installatiepakket goedgekeurd.

## [Download en controlesommen](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest)

[Linux AppImage](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-x86_64.AppImage) · [Debian / Ubuntu DEB](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/tuxphone-installer_amd64.deb) · [Windows EXE](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-Windows-x64.exe) · [macOS Intel ZIP](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-macOS-x64.zip)

Zorg voor minimaal **7 GB vrije ruimte** op je computer. ADB en Fastboot zijn al bij het installatieprogramma inbegrepen. Vergelijk vóór het starten de controlesom van het gedownloade bestand met de hierboven vermelde controlesom.

- **Linux** (64-bits Intel of AMD): maak de AppImage uitvoerbaar en open deze. Op Debian of Ubuntu kun je ook het DEB-pakket installeren; daarvoor zijn mogelijk beheerdersrechten nodig. Start het installatieprogramma daarna als gewone gebruiker, zonder `sudo`.
- **Windows** (64-bits Intel of AMD): open het gedownloade EXE-bestand. Windows SmartScreen kan bij de eerste start een waarschuwing tonen.
- **macOS** (Intel-Mac): pak het ZIP-bestand uit en open de app. macOS kan melden dat de ontwikkelaar niet kan worden geverifieerd.

De versies voor Windows en macOS zijn nog niet digitaal ondertekend. Controleer daarom extra zorgvuldig de controlesom voordat je ze opent.

*De afbeeldingen gebruiken gesimuleerde gegevens voor het toestel, de versie en de voortgang.*

### 1. Sluit je telefoon aan

Sluit één telefoon aan met een USB-datakabel. Als Android draait, schakel USB-foutopsporing in en geef toestemming op de telefoon. Kies **Apparaat zoeken** en daarna **Herstart in Fastboot**. Het installatieprogramma wacht op de herstart en detecteert de telefoon automatisch opnieuw.

Je kunt de telefoon ook uitschakelen en direct in Fastboot starten: OnePlus 6 met Volume omhoog + Aan/uit, Pixel 3a met Volume omlaag + Aan/uit. Sluit de USB-kabel aan zodra het Fastboot-menu zichtbaar is en kies **Apparaat zoeken**. Een ontgrendelde bootloader alleen is niet genoeg. Bij verbindingsproblemen toont het installatieprogramma gerichte aanwijzingen.

![Sluit je telefoon aan](docs/installer/nl/1.png)

### 2. Model kiezen

Fastboot · SDM845 · Controleer het model op de telefoon. Na een fout start je telefoon mogelijk niet meer op. Stop bij twijfel.

![Model kiezen](docs/installer/nl/2.png)

### 3. U-Boot installeren (eerste installatie)

Typ ‘OnePlus 6’. De OnePlus 6T wordt niet ondersteund. Vink alleen uit als dezelfde U-Boot-versie al is geïnstalleerd. De voorbereiding schrijft niets naar de telefoon.

![U-Boot installeren (eerste installatie)](docs/installer/nl/3.png)

### 4. Versie kiezen

**Vernieuwen** · Vernieuwen selecteert de nieuwste geschikte versie. Bekijk de datum en de wijzigingen.

![Versie kiezen](docs/installer/nl/4.png)

### 5. Systeem downloaden

**Volgende** · Het programma downloadt en controleert het image op je computer. Linux gebruikt de gebruikerscache of de tijdelijke map. Laat de USB-kabel aangesloten.

![Systeem downloaden](docs/installer/nl/5.png)

### 6. Bootloader vergrendeld

Ontgrendelen wist ook alle gegevens. Maak eerst een back-up! Schakel OEM-ontgrendeling in de ontwikkelaarsopties van Android in. Typ UNLOCK en bevestig op de telefoon. Volg de instructies op de telefoon, ga terug naar Fastboot en controleer de vergrendeling opnieuw.

### 7. Installatie bevestigen

Alle gegevens op de telefoon worden gewist. Controleer het model en het Fastboot-menu. Controleer de versie en het doelslot. Bevestig de laatste vraag alleen als het volledige Fastboot-menu zichtbaar is. Laat de kabel aangesloten tot de herstart.

**Back-up gemaakt en telefoon gecontroleerd** → **Typ FLASH** → **Installatie controleren**

### USB · ADB · Fastboot

Controleer op Linux de USB-rechten en op Windows het stuurprogramma. Controleer bij onderbrekingen het energiebeheer.

Debian / Ubuntu · `android-sdk-platform-tools-common` · [TLP USB](https://linrunner.de/tlp/settings/usb.html#usb-denylist)

## Hulp en bronnen

[GitHub Issues](https://github.com/LiohMoeller/Tuxphone-Installer/issues) · [VibeOS](tuxphone/CREDITS)

## Node.js 24 · x86-64

```sh
npm ci
npm test
npm start
```

AppImage · DEB · NSIS · macOS Intel → `npm run dist`

[CI](.github/workflows/ci.yml) · [Development (EN)](README.en.md#development) · [UBports Installer](https://github.com/ubports/ubports-installer) · GPL-3.0-or-later
