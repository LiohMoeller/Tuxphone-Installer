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

Connect just one phone via USB. Enable USB debugging in Android and allow access on the phone. **Detect device** → **Reboot to Fastboot** → **Detect device**. In Fastboot, the installer checks the product identifier.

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

Click **Next**. The installer downloads the system to your computer, verifies the checksum and extracts the image. Please keep the USB cable connected. Depending on your internet connection, the download may take several minutes. Nothing is written to your phone at this stage.

On Linux, the installer temporarily stores the files in `~/.cache/tuxphone-installer` (or `$XDG_CACHE_HOME/tuxphone-installer` if configured). If there is not enough space there or the folder cannot be used, it uses the system's temporary directory, usually `/tmp`. When you quit the installer normally, the downloaded and extracted files are removed.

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

If you run into a problem, please report it on [GitHub Issues](https://github.com/LiohMoeller/Tuxphone-Installer/issues).

The space wallpaper comes from [VibeOS](https://github.com/pulpoff/vibeos/tree/139584dd7b3d419205fc740a26451b8d6788d8ea/vibeos-launcher/parallax/solar-system). [Image credits and licence](tuxphone/CREDITS).
