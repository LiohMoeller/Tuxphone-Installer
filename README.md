# TuxPhone Installer

**Alpha · OnePlus 6 (enchilada) only · No hardware validation yet.** Installing or unlocking wipes all user data. A failed flash can leave the device unbootable. Back up externally and have a recovery image available. Do not use on a OnePlus 6T.

![TuxPhone Installer in German](tuxphone/preview.png)

Space wallpaper · [Image credits and licence](tuxphone/CREDITS)

## Geräteprofile / Device profiles

| Gerät / Device | Android | Plattform | Installer |
| --- | --- | --- | --- |
| OnePlus 6 | enchilada | sdm845 | Alpha |
| Google Pixel 3 | blueline | sdm845 | Erkennung / Detection |
| Google Pixel 3a | sargo | sdm670 | Erkennung / Detection |
| SHIFT6mq | axolotl | sdm845 | Erkennung / Detection |
| Fairphone 5 | fp5 | sc7280 | Erkennung / Detection |
| SHIFTphone 8 | otter | sc7280 | Erkennung / Detection |

Die [Geräteliste](https://github.com/LiohMoeller/Tuxphone/blob/main/devices.tsv) umfasst sechs Modelle. Über Android prüft der Installer Gerätekennung und Modell. Direkt in Fastboot wählst du das Modell selbst aus. Nur das OnePlus 6 hat einen Installationsablauf. Ein gemeinsamer Chipsatz reicht für die Auswahl von U-Boot und Partitionen nicht aus.

The installer checks the Android device and model identifiers over ADB. Direct Fastboot requires manual selection. The other five profiles are read-only. Each needs a verified full image, boot procedure and partition mapping before installation can be enabled.

## Deutsch

Dieser grafische Installer für [TuxPhone](https://github.com/LiohMoeller/Tuxphone) ist experimentell. **Entsperren und Installieren löschen alle Daten.** Ein abgebrochener Flash kann das Gerät unbrauchbar machen. Sichere deine Daten extern und halte ein Wiederherstellungsimage bereit. Nur für das OnePlus 6, kein 6T.

1. Schliesse genau ein Telefon an. Mit USB-Debugging erkennt der Installer Modell und Seriennummer per ADB. Bestätige den Zugriff am Telefon. Alternativ starte direkt in Fastboot (Lauter und Ein/Aus). Prüfe das tatsächliche Modell selbst, da Fastboot es nicht eindeutig meldet.
2. Vergleiche die Seriennummer, bestätige das Modell und lass U-Boot bei der Erstinstallation ausgewählt. Bei gesperrtem Bootloader ist eine separate Bestätigung nötig. Aktiviere vorher die OEM-Entsperrung in Android.
3. «Version wählen» zeigt die passenden GitHub-Releases mit Datum und Versionshinweisen. Die zuletzt veröffentlichte Version ist vorausgewählt. «Aktualisieren» lädt die Liste neu und markiert wieder die neueste Version. Mit «Weiter» lädst und prüfst du das ausgewählte Image. Plane mindestens 7 GB freien temporären Speicher für die aktuelle Preview ein. Bei entsperrtem Bootloader kannst du bis zur Zusammenfassung testen und dort abbrechen, ohne aufs Telefon zu schreiben.
4. Prüfe den Zielslot am Gerät. Nur bei vollständigem Fastboot-Menü fortfahren. Erst nach FLASH und der letzten Rückfrage beginnt die Installation. Das Kabel bis zum Neustart angeschlossen lassen.

Linux benötigt USB-Zugriffsrechte für ADB und Fastboot (z. B. android-sdk-platform-tools-common auf Debian/Ubuntu). Starte die Anwendung als normaler Benutzer. Windows kann einen passenden USB-Treiber benötigen. Bei unklaren Fastboot-Antworten abbrechen und USB-Verbindung sowie Energiespareinstellungen prüfen.

## English

Connect one device over authorized USB debugging or enter Fastboot directly. Check the physical model and serial. Fastboot alone cannot distinguish this model. Keep U-Boot selected for a first installation. Unlocking requires OEM unlocking in Android and a separate destructive confirmation. Select a GitHub release by date and review its notes. The newest compatible release is selected each time the list loads or refreshes. Prepare the selected version with at least 7 GB of temporary space. On an unlocked phone you can stop at the summary without writing. Verify the slot and the full Fastboot menu before confirming FLASH and the final native dialog. Keep USB connected until reboot. Linux requires USB permissions for both modes. Windows may need a USB driver.

## Development

Use Node.js 24 and npm on x86-64. Run `npm ci`, `npm test`, then `npm start`. Run `npm run dist` for local packages. [CI builds](https://github.com/LiohMoeller/Tuxphone-Installer/actions/workflows/ci.yml) target AppImage, DEB, Windows NSIS and Intel macOS DMG. Unsigned development builds only. No automatic publication.

This GPL-3.0-or-later fork uses the [UBports Installer](https://github.com/ubports/ubports-installer) plugin base, Electron packaging and UBports Android binaries. The dedicated wizard and device plugin live in tuxphone/. The original Ubuntu Touch interface and other upstream plugins remain in the source tree and are excluded from the application. The OnePlus 6 profile is the only enabled target. Additional devices need their own reviewed flashing procedure and hardware tests.

The installer verifies the split XZ against the release SHA256SUMS and the U-Boot binary against a pinned SHA-256. The release checksum is downloaded with the image and does not independently authenticate the publisher. The sparse GPT check verifies the primary header and table CRCs and enforces the 24 UTF-16 unit partition name limit. It does not validate the entire disk layout. Fastboot commands are bound to the selected serial. U-Boot targets only the verified active boot slot. The installer erases dtbo, writes userdata in 100 MB sparse transfers and requests a reboot only after success. It never queries getvar product. A successful write does not confirm a successful boot.
