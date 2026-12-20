# TuxPhone Installer

Deutsch · [English](README.en.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Nederlands](README.nl.md) · [Português](README.pt.md) · [日本語](README.ja.md)

[Tuxphone](https://github.com/LiohMoeller/Tuxphone/blob/main/README.md)

> [!WARNING]
> Der Installer befindet sich noch in der Alpha-Phase und unterstützt das OnePlus 6 und das Pixel 3a (nicht das 6T oder XL). **Bei der Installation und beim Entsperren werden alle Daten auf deinem Telefon gelöscht.** Sichere sie auf einem anderen Gerät und halte ein Wiederherstellungsimage bereit. Überprüfe das Modell und das Fastboot-Menü sorgfältig. Wenn du dir unsicher bist, brich bitte ab. Ein Fehler kann dazu führen, dass dein Telefon nicht mehr startet.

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

Plane auf deinem Computer mindestens **7 GB freien Speicherplatz** ein. ADB und Fastboot sind bereits im Installer enthalten. Vergleiche vor dem Start die Prüfsumme der heruntergeladenen Datei mit der oben verlinkten Prüfsumme.

- **Linux** (64-Bit, Intel oder AMD): Mache das AppImage ausführbar und starte es daraufhin. Unter Debian oder Ubuntu kannst du alternativ das DEB-Paket installieren. Dafür sind gegebenenfalls Administratorrechte nötig. Starte den TuxPhone Installer anschliessend als normaler Benutzer, nicht mit `sudo`.
- **Windows** (64-Bit, Intel oder AMD): Öffne die heruntergeladene EXE-Datei. Windows SmartScreen kann beim ersten Start eine Warnung anzeigen.
- **macOS** (Intel-Mac): Entpacke die ZIP-Datei und öffne die App. macOS kann darauf hinweisen, dass der Entwickler nicht überprüft werden kann.

Die Versionen für Windows und macOS sind noch nicht digital signiert. Prüfe deshalb besonders sorgfältig die Prüfsumme, bevor du den Installer öffnest.

*Beispiel mit simulierten Geräte-, Versions- und Fortschrittsdaten.*

### 1. Telefon verbinden

Verbinde dein Telefon mit einem USB-Datenkabel mit dem Computer. Wenn Android läuft, aktiviere das USB-Debugging und bestätige den Zugriff auf deinem Telefon. Klicke auf **Gerät erkennen** und anschliessend auf **In Fastboot starten**. Sobald das Fastboot-Menü angezeigt wird, klicke erneut auf **Gerät erkennen**. Der Installer prüft dann die Gerätekennung. Bitte verbinde jeweils nur ein Telefon.

![Telefon verbinden](docs/installer/de/1.png)

### 2. Modell wählen

Vergleiche das erkannte Modell mit deinem Telefon. Wenn nur die Chip-Bezeichnung (z. B. SDM845) angezeigt wird, wähle das genaue Modell aus. Fahre nur fort, wenn du dir sicher bist, denn ein falsch gewähltes Modell kann den Start verhindern.

![Modell wählen](docs/installer/de/2.png)

### 3. U-Boot installieren (Erstinstallation)

Bestätige das ausgewählte Modell, indem du beispielsweise «OnePlus 6» eingibst. Das OnePlus 6T wird nicht unterstützt. Lass die U-Boot-Option aktiviert, sofern nicht bereits dieselbe U-Boot-Version auf deinem Telefon installiert ist. In diesem Schritt werden noch keine Daten auf dein Telefon geschrieben.

![U-Boot installieren (Erstinstallation)](docs/installer/de/3.png)

### 4. Version wählen

Der Installer schlägt dir die neueste passende Preview vor. Du kannst die Versionsliste über **Aktualisieren** neu laden. Schau dir das Datum und die Änderungen an und wähle die Version, die du installieren möchtest.

![Version wählen](docs/installer/de/4.png)

### 5. System herunterladen

Klicke auf **Weiter**. Der Installer lädt das System auf deinen Computer herunter, prüft die Prüfsumme und entpackt das Image. Lass bitte das USB-Kabel angeschlossen. Der Download kann je nach Internetverbindung mehrere Minuten dauern. In diesem Schritt wird noch nichts auf dein Telefon geschrieben.

Unter Linux speichert der Installer die Dateien vorübergehend in `~/.cache/tuxphone-installer` (oder unter `$XDG_CACHE_HOME/tuxphone-installer`, falls dieses Verzeichnis konfiguriert ist). Wenn dort nicht genügend Platz ist oder der Ordner nicht genutzt werden kann, verwendet er das temporäre Verzeichnis des Systems, meist `/tmp`. Beim normalen Beenden des Installers werden die heruntergeladenen und entpackten Dateien wieder gelöscht.

![System herunterladen](docs/installer/de/5.png)

### 6. Bootloader gesperrt

Falls dein Bootloader noch gesperrt ist, musst du ihn zunächst entsperren. Dabei werden ebenfalls alle Daten auf dem Telefon gelöscht. Stelle bitte sicher, dass du sie gesichert hast. Aktiviere die OEM-Entsperrung in den Android-Entwickleroptionen, gib UNLOCK ein und bestätige die Entsperrung auf deinem Telefon. Folge dort den Hinweisen, starte wieder in den Fastboot-Modus und lass den Installer den Entsperrstatus erneut prüfen.

### 7. Installation bestätigen

Jetzt bist du bereit für die Installation. Prüfe bitte noch einmal das Modell, die Version und den Zielslot. **Bei der Installation werden alle Daten auf deinem Telefon gelöscht.** Bestätige die letzte Rückfrage nur, wenn das Fastboot-Menü vollständig angezeigt wird. Lass das USB-Kabel angeschlossen, bis dein Telefon neu startet.

Setze den Haken bei **Daten gesichert und Gerät geprüft**, gib FLASH ein und klicke auf **Installation starten**.

### USB · ADB · Fastboot

Wenn dein Telefon nicht erkannt wird, überprüfe unter Linux die USB-Berechtigungen und unter Windows den USB-Treiber. Falls die Verbindung immer wieder abbricht, kann auch die Energieverwaltung eine Rolle spielen.

Debian / Ubuntu · `android-sdk-platform-tools-common` · [TLP USB](https://linrunner.de/tlp/settings/usb.html#usb-denylist)

## Hilfe und Bildnachweise

Falls du auf ein Problem stösst, kannst du es unter [GitHub Issues](https://github.com/LiohMoeller/Tuxphone-Installer/issues) melden.

Das Weltraumbild stammt aus [VibeOS](https://github.com/pulpoff/vibeos/tree/139584dd7b3d419205fc740a26451b8d6788d8ea/vibeos-launcher/parallax/solar-system). [Bildnachweise und Lizenz](tuxphone/CREDITS).
