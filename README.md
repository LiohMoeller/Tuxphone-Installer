# TuxPhone Installer

**Alpha · OnePlus 6 (enchilada) and Google Pixel 3a (sargo) · No hardware validation yet.** Installing or unlocking wipes all user data. A failed flash can leave the device unbootable. Back up externally and have a recovery image available.

[Aktueller Installer / Latest installer](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest) · Linux (AppImage, DEB), Windows (EXE), Intel macOS (ZIP)

![TuxPhone Installer in German](tuxphone/preview.png)

Space wallpaper · [Image credits and licence](tuxphone/CREDITS)

## Geräteprofile / Device profiles

| Gerät / Device | Android | Plattform | Installer |
| --- | --- | --- | --- |
| OnePlus 6 | enchilada | sdm845 | Alpha |
| Google Pixel 3a | sargo | sdm670 | Alpha |
| Fairphone 5 | fp5 | sc7280 | Erkennung / Detection |
| SHIFTphone 8 | otter | sc7280 | Erkennung / Detection |

Die [Geräteliste](https://github.com/LiohMoeller/Tuxphone/blob/main/devices.tsv) umfasst vier Modelle. Der Installer prüft Modell und Gerätekennung per ADB oder die Produktkennung per Fastboot. Bei `sdm845` musst du das OnePlus 6 selbst bestätigen. Für das Pixel 3a ist `sargo` erforderlich. Der erste Hardwaretest steht noch aus.

The installer checks Android device and model identifiers via ADB or the Fastboot product identifier. Confirm the physical OnePlus 6 when Fastboot only reports `sdm845`. The Pixel 3a requires `sargo` and a compatible release. Its first hardware test is pending.

## Deutsch

Dieser grafische Installer für [TuxPhone](https://github.com/LiohMoeller/Tuxphone) ist experimentell. **Entsperren und Installieren löschen alle Daten.** Ein abgebrochener Flash kann das Gerät unbrauchbar machen. Sichere deine Daten extern und halte ein Wiederherstellungsimage bereit.

1. Schliesse genau ein Telefon an. Mit USB-Debugging erkennt der Installer das Modell per ADB. Bestätige den Zugriff am Telefon. Alternativ starte direkt in Fastboot.
2. Prüfe und bestätige das Modell und lass U-Boot bei der Erstinstallation ausgewählt. Bei gesperrtem Bootloader ist eine separate Bestätigung nötig. Aktiviere vorher die OEM-Entsperrung in Android.
3. «Version wählen» zeigt die passenden GitHub-Releases mit Datum und Versionshinweisen. Die zuletzt veröffentlichte Version ist vorausgewählt. «Aktualisieren» lädt die Liste neu und markiert wieder die neueste Version. Mit «Weiter» lädst und prüfst du das ausgewählte Image. Unter Linux nutzt der Installer bevorzugt den Benutzer-Cache (normalerweise `~/.cache/tuxphone-installer`) und weicht bei Bedarf auf den temporären Ordner aus. Halte mindestens 7 GB frei. Bei entsperrtem Bootloader kannst du bis zur Zusammenfassung testen und dort abbrechen, ohne aufs Telefon zu schreiben.
4. Prüfe den Zielslot am Gerät. Nur bei vollständigem Fastboot-Menü fortfahren. Erst nach FLASH und der letzten Rückfrage beginnt die Installation. Das Kabel bis zum Neustart angeschlossen lassen.

Linux benötigt USB-Zugriffsrechte für ADB und Fastboot (z. B. android-sdk-platform-tools-common auf Debian/Ubuntu). Starte die Anwendung als normaler Benutzer. Windows kann einen passenden USB-Treiber benötigen. Bei unklaren Fastboot-Antworten abbrechen und USB-Verbindung sowie Energiespareinstellungen prüfen.

## English

Connect one device over authorized USB debugging or enter Fastboot directly. Check the physical model. Keep U-Boot selected for a first installation. Unlocking requires OEM unlocking in Android and a separate destructive confirmation. Select a GitHub release by date and review its notes. The newest compatible release is selected each time the list loads or refreshes. Allow at least 7 GB of free space. Linux uses the user cache by default, falling back to the temporary directory. On an unlocked phone you can stop at the summary without writing. Verify the slot and the full Fastboot menu before confirming FLASH and the final native dialog. Keep USB connected until reboot. Linux requires USB permissions for both modes. Windows may need a USB driver.

## Development

Use Node.js 24 and npm on x86-64. Run `npm ci`, `npm test`, then `npm start`. Run `npm run dist` for local packages. [CI builds](https://github.com/LiohMoeller/Tuxphone-Installer/actions/workflows/ci.yml) target AppImage, DEB, Windows NSIS and Intel macOS ZIP. Packages are unsigned. To publish, update the package version and lockfile, add release notes in releases/vVERSION.md and use the exact commit message `Release vVERSION` on master or select Publish when running the workflow on master. Normal pushes only build artifacts.

This GPL-3.0-or-later fork uses the [UBports Installer](https://github.com/ubports/ubports-installer) plugin base, Electron packaging and UBports Android binaries. The dedicated wizard and device plugin live in tuxphone/. The original Ubuntu Touch interface and other upstream plugins remain in the source tree and are excluded from the application. Additional devices need their own reviewed flashing procedure and hardware tests.

The installer verifies the split XZ against the release SHA256SUMS and the U-Boot binary against a pinned SHA-256. The release checksum is downloaded with the image and does not independently authenticate the publisher. The sparse GPT check verifies the primary header and table CRCs and enforces the 24 UTF-16 unit partition name limit. It does not validate the entire disk layout. Fastboot commands are bound to the selected serial. U-Boot targets only the verified active boot slot. The installer erases dtbo, writes userdata in 100 MB sparse transfers and requests a reboot only after success. A successful write does not confirm a successful boot.
