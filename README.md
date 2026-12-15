# TuxPhone Installer

Deutsch · [English](README.en.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Nederlands](README.nl.md) · [Português](README.pt.md) · [日本語](README.ja.md)

[Tuxphone](https://github.com/LiohMoeller/Tuxphone/blob/main/README.md)

> [!WARNING]
> Alpha für OnePlus 6 und Pixel 3a (kein 6T oder XL). Sichere deine Daten extern und halte ein Wiederherstellungsimage bereit. **Alle Daten auf dem Telefon werden gelöscht. Prüfe das Modell und das Fastboot-Menü.** Auch das Entsperren löscht alle Daten. Vorher sichern! Ein Fehler kann den Start verhindern. Brich bei unklaren Angaben ab.

## Gerätemodelle

| Modelle | Android | SoC | Installer |
| --- | --- | --- | --- |
| OnePlus 6 | enchilada | sdm845 | Alpha |
| Google Pixel 3a | sargo | sdm670 | Alpha |
| Fairphone 5 | fp5 | sc7280 | Vorgemerkt |
| SHIFTphone 8 | otter | sc7280 | Vorgemerkt |

Für die vorgemerkten Modelle ist noch kein Flash-Paket freigegeben.

## [Download und Prüfsummen](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest)

[Linux AppImage](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-x86_64.AppImage) · [Debian / Ubuntu DEB](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/tuxphone-installer_amd64.deb) · [Windows EXE](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-Windows-x64.exe) · [macOS Intel ZIP](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-macOS-x64.zip)

Prüfe die Prüfsumme und halte 7 GB frei. Starte das ausführbare AppImage oder installiere das DEB ohne den Installer als root auszuführen. Windows und macOS sind unsigniert. Öffne die EXE oder entpacke die ZIP-Datei.

*Beispiel mit simulierten Geräte-, Versions- und Fortschrittsdaten.*

### 1. Telefon verbinden

Schließe ein einziges Telefon per USB an. Aktiviere unter Android USB-Debugging und bestätige den Zugriff am Telefon. **Gerät erkennen** → **In Fastboot starten** → **Gerät erkennen**. In Fastboot prüft der Installer die Produktkennung.

![Telefon verbinden](docs/installer/de/1.png)

### 2. Modell wählen

Fastboot · SDM845 · Prüfe das Modell am Telefon. Ein Fehler kann den Start verhindern. Brich bei unklaren Angaben ab.

![Modell wählen](docs/installer/de/2.png)

### 3. U-Boot installieren (Erstinstallation)

Gib «OnePlus 6» ein. Das OnePlus 6T wird nicht unterstützt. Nur abwählen, wenn dieselbe U-Boot-Version bereits installiert ist. Die Vorbereitung schreibt nichts auf das Telefon.

![U-Boot installieren (Erstinstallation)](docs/installer/de/3.png)

### 4. Version wählen

**Aktualisieren** · Nach dem Aktualisieren ist die neueste passende Preview ausgewählt. Prüfe das Datum und die Änderungen.

![Version wählen](docs/installer/de/4.png)

### 5. System herunterladen

**Weiter** · Das Image wird lokal geladen und geprüft. Unter Linux nutzt der Installer den Benutzer-Cache oder das temporäre Verzeichnis. Lass das USB-Kabel angeschlossen.

![System herunterladen](docs/installer/de/5.png)

### 6. Bootloader gesperrt

Auch das Entsperren löscht alle Daten. Vorher sichern! Aktiviere die OEM-Entsperrung in den Android-Entwickleroptionen. Gib UNLOCK ein und bestätige anschließend am Telefon. Folge den Hinweisen auf dem Telefon und starte es wieder in Fastboot. Prüfe den Entsperrstatus erneut.

### 7. Installation bestätigen

Alle Daten auf dem Telefon werden gelöscht. Prüfe das Modell und das Fastboot-Menü. Prüfe Version und Zielslot. Bestätige die letzte Rückfrage nur bei vollständigem Fastboot-Menü. Lass das Kabel bis zum Neustart angeschlossen.

**Daten gesichert und Gerät geprüft** → **FLASH eingeben** → **Installation prüfen**

### USB · ADB · Fastboot

Prüfe USB-Rechte unter Linux und den Treiber unter Windows. Bei Aussetzern prüfe die Energieverwaltung.

Debian / Ubuntu · `android-sdk-platform-tools-common` · [TLP USB](https://linrunner.de/tlp/settings/usb.html#usb-denylist)

## Hilfe und Bildnachweise

[GitHub Issues](https://github.com/LiohMoeller/Tuxphone-Installer/issues) · [VibeOS](tuxphone/CREDITS)

## Node.js 24 · x86-64

```sh
npm ci
npm test
npm start
```

AppImage · DEB · NSIS · macOS Intel → `npm run dist`

[CI](.github/workflows/ci.yml) · [Development (EN)](README.en.md#development) · [UBports Installer](https://github.com/ubports/ubports-installer) · GPL-3.0-or-later
