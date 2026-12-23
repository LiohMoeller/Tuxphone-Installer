# TuxPhone Installer

[Deutsch](README.md) · English · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Nederlands](README.nl.md) · [Português](README.pt.md) · [日本語](README.ja.md)

[Tuxphone](https://github.com/LiohMoeller/Tuxphone/blob/main/README.en.md)

> [!WARNING]
> Alpha for OnePlus 6 and Pixel 3a (no 6T or XL). Back up your data externally and keep a recovery image ready. **All data on the phone will be erased. Check the model and the Fastboot menu.** Unlocking also wipes all data. Back up first! A failed flash can prevent booting. Stop if anything is unclear.

## Device profiles

| Models | Android | SoC | Installer |
| --- | --- | --- | --- |
| OnePlus 6 | enchilada | sdm845 | Alpha |
| Google Pixel 3a | sargo | sdm670 | Alpha |
| Fairphone 5 | fp5 | sc7280 | Planned |
| SHIFTphone 8 | otter | sc7280 | Planned |

Models marked as planned have no approved installation package yet.

## [Downloads and checksums](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest)

[Linux AppImage](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-x86_64.AppImage) · [Debian / Ubuntu DEB](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/tuxphone-installer_amd64.deb) · [Windows EXE](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-Windows-x64.exe) · [macOS Intel ZIP](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-macOS-x64.zip)

Make sure you have at least **7 GB of free space** on your computer. ADB and Fastboot are included with the installer. Before you open it, compare the downloaded file's checksum with the one linked above.

- **Linux** (64-bit Intel or AMD): Make the AppImage executable and open it directly. On Debian or Ubuntu, you can install the DEB package instead; this may require administrator permissions. Afterwards, launch the TuxPhone Installer as your regular user, not with `sudo`.
- **Windows** (64-bit Intel or AMD): Open the downloaded EXE file. Windows SmartScreen may display a warning when you first run it.
- **macOS** (Intel Mac): Extract the ZIP file and open the app. macOS may warn that the developer cannot be verified.

The Windows and macOS versions are not digitally signed yet. Take extra care to verify their checksums before opening the installer.

*Example with simulated device, release and progress data.*

### 1. Connect your phone

Connect just one phone via a USB data cable. If Android is running, enable USB debugging and authorize access on the phone. Select **Detect device**, then **Reboot to Fastboot**. The installer waits for the reboot and detects your phone again automatically.

Alternatively, switch the phone off and boot directly into Fastboot: OnePlus 6 with Volume Up + Power, Pixel 3a with Volume Down + Power. Once you see the Fastboot menu, connect the USB cable and select **Detect device**. An unlocked bootloader alone is not enough. If the installer cannot detect the phone, it displays guidance for the specific connection issue.

![Connect your phone](docs/installer/en/1.png)

### 2. Select model

Fastboot · SDM845 · Verify the physical model. A failed flash can prevent booting. Stop if anything is unclear.

![Select model](docs/installer/en/2.png)

### 3. Install U-Boot (first installation)

Type “OnePlus 6”. The OnePlus 6T is unsupported. Uncheck only if the same U-Boot is already installed. Preparation does not write to your phone.

![Install U-Boot (first installation)](docs/installer/en/3.png)

### 4. Select version

**Refresh** · Refreshing selects the newest compatible preview. Check its date and release notes.

![Select version](docs/installer/en/4.png)

### 5. Downloading system

**Next** · The installer downloads and verifies the image locally. Linux uses the user cache or temporary directory. Keep the USB cable connected.

![Downloading system](docs/installer/en/5.png)

### 6. Bootloader locked

Unlocking also wipes all data. Back up first! Enable OEM unlocking in Android developer options. Type UNLOCK and then confirm on the phone. Follow the prompts on the phone and return to Fastboot. Check the unlock status again.

### 7. Confirm installation

All data on the phone will be erased. Check the model and the Fastboot menu. Check the version and target slot. Accept the final prompt only with the full Fastboot menu visible. Keep USB connected until reboot.

**Data backed up and phone verified** → **Type FLASH** → **Review installation**

### USB · ADB · Fastboot

Check Linux USB permissions or the Windows driver. Check power management if the connection stalls.

Debian / Ubuntu · `android-sdk-platform-tools-common` · [TLP USB](https://linrunner.de/tlp/settings/usb.html#usb-denylist)

## Help and credits

[GitHub Issues](https://github.com/LiohMoeller/Tuxphone-Installer/issues) · [VibeOS](tuxphone/CREDITS)

## Development

Use Node.js 24 and npm on x86-64. Run `npm ci`, `npm test`, then `npm start`. Run `npm run dist` for local packages. [CI builds](https://github.com/LiohMoeller/Tuxphone-Installer/actions/workflows/ci.yml) target AppImage, DEB, Windows NSIS and Intel macOS ZIP. Packages are unsigned. To publish, update the package version and lockfile, add release notes in releases/vVERSION.md and use the exact commit message `Release vVERSION` on master or select Publish when running the workflow on master. Normal pushes only build artifacts.

This GPL-3.0-or-later fork uses the [UBports Installer](https://github.com/ubports/ubports-installer) plugin base, Electron packaging and UBports Android binaries. The dedicated wizard and device plugin live in tuxphone/. The original Ubuntu Touch interface and other upstream plugins remain in the source tree and are excluded from the application. Additional devices need their own reviewed flashing procedure and hardware tests.

The installer verifies the split XZ against the release SHA256SUMS and the U-Boot binary against a pinned SHA-256. The release checksum is downloaded with the image and does not independently authenticate the publisher. The sparse GPT check verifies the primary header and table CRCs and enforces the 24 UTF-16 unit partition name limit. It does not validate the entire disk layout. Fastboot commands are bound to the selected serial. U-Boot targets only the verified active boot slot. The installer erases dtbo, writes userdata in 100 MB sparse transfers and requests a reboot only after success. A successful write does not confirm a successful boot.
