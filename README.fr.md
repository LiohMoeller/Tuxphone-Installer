# TuxPhone Installer

[Deutsch](README.md) · [English](README.en.md) · Français · [Italiano](README.it.md) · [Español](README.es.md) · [Nederlands](README.nl.md) · [Português](README.pt.md) · [日本語](README.ja.md)

[Tuxphone](https://github.com/LiohMoeller/Tuxphone/blob/main/README.fr.md)

> [!WARNING]
> Version alpha pour OnePlus 6 et Pixel 3a (hors 6T et XL). Sauvegardez vos données sur un support externe et préparez une image de restauration. **Toutes les données du téléphone seront effacées. Vérifiez le modèle et le menu Fastboot.** Le déverrouillage efface aussi toutes les données. Sauvegardez-les d’abord ! Un échec peut empêcher le démarrage. En cas de doute, arrête.

## Modèles d’appareils

| Modèles | Android | SoC | Installer |
| --- | --- | --- | --- |
| OnePlus 6 | enchilada | sdm845 | Alpha |
| Google Pixel 3a | sargo | sdm670 | Alpha |
| Fairphone 5 | fp5 | sc7280 | Prévu |
| SHIFTphone 8 | otter | sc7280 | Prévu |

Les modèles prévus n’ont pas encore de paquet d’installation approuvé.

## [Téléchargement et sommes de contrôle](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest)

[Linux AppImage](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-x86_64.AppImage) · [Debian / Ubuntu DEB](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/tuxphone-installer_amd64.deb) · [Windows EXE](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-Windows-x64.exe) · [macOS Intel ZIP](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-macOS-x64.zip)

Prévoyez au moins **7 Go d’espace libre** sur votre ordinateur. ADB et Fastboot sont déjà inclus dans l’installateur. Avant de le lancer, comparez la somme de contrôle du fichier téléchargé avec celle indiquée ci-dessus.

- **Linux** (Intel ou AMD 64 bits) : rendez l’AppImage exécutable, puis ouvrez-le. Sous Debian ou Ubuntu, vous pouvez aussi installer le paquet DEB, ce qui peut nécessiter des droits administrateur. Lancez ensuite l’installateur avec votre compte habituel, sans `sudo`.
- **Windows** (Intel ou AMD 64 bits) : ouvrez le fichier EXE téléchargé. Windows SmartScreen peut afficher un avertissement au premier lancement.
- **macOS** (Mac Intel) : décompressez le fichier ZIP, puis ouvrez l’application. macOS peut signaler que le développeur ne peut pas être vérifié.

Les versions Windows et macOS ne sont pas encore signées numériquement. Vérifiez donc attentivement leur somme de contrôle avant de les lancer.

*Les captures utilisent des données simulées pour l’appareil, la version et la progression.*

### 1. Connectez votre téléphone

Connectez un seul téléphone avec un câble USB de données. Si Android fonctionne, activez le débogage USB et autorisez l’accès. Choisissez **Détecter l’appareil**, puis **Redémarrer en Fastboot**. Le programme attend le redémarrage et détecte automatiquement le téléphone.

Vous pouvez aussi éteindre le téléphone et démarrer directement en Fastboot : OnePlus 6 avec Volume + et Marche/Arrêt, Pixel 3a avec Volume - et Marche/Arrêt. Une fois le menu Fastboot visible, branchez le câble USB et choisissez **Détecter l’appareil**. Un bootloader déverrouillé ne suffit pas. En cas de problème de connexion, le programme affiche des conseils adaptés.

![Connectez votre téléphone](docs/installer/fr/1.png)

### 2. Choisir le modèle

Fastboot · SDM845 · Vérifiez le modèle sur le téléphone. Un échec peut empêcher le démarrage. En cas de doute, arrête.

![Choisir le modèle](docs/installer/fr/2.png)

### 3. Installer U-Boot (première installation)

Saisissez « OnePlus 6 ». Le modèle OnePlus 6T n’est pas pris en charge. Décochez uniquement si la même version de U-Boot est déjà installée. La préparation n’écrit rien sur le téléphone.

![Installer U-Boot (première installation)](docs/installer/fr/3.png)

### 4. Choisir la version

**Actualiser** · Actualiser la liste sélectionne la dernière version compatible. Vérifie la date et les nouveautés.

![Choisir la version](docs/installer/fr/4.png)

### 5. Téléchargement du système

**Suivant** · Le programme télécharge et vérifie l’image sur l’ordinateur. Sous Linux, il utilise le cache utilisateur ou le dossier temporaire. Laissez le câble USB branché.

![Téléchargement du système](docs/installer/fr/5.png)

### 6. Chargeur de démarrage verrouillé

Le déverrouillage efface aussi toutes les données. Sauvegardez-les d’abord ! Activez le déverrouillage OEM dans les options pour les développeurs Android. Saisissez UNLOCK puis confirmez sur le téléphone. Suivez les instructions du téléphone, revenez en mode Fastboot et vérifiez à nouveau le verrouillage.

### 7. Confirmer l’installation

Toutes les données du téléphone seront effacées. Vérifiez le modèle et le menu Fastboot. Vérifie la version et l’emplacement cible. Accepte la dernière demande uniquement si le menu Fastboot est complet. Laisse le câble branché jusqu’au redémarrage.

**Données sauvegardées et téléphone vérifié** → **Saisissez FLASH** → **Vérifier l’installation**

### USB · ADB · Fastboot

Vérifie les droits USB sous Linux ou le pilote sous Windows. En cas de coupure, vérifie la gestion de l’énergie.

Debian / Ubuntu · `android-sdk-platform-tools-common` · [TLP USB](https://linrunner.de/tlp/settings/usb.html#usb-denylist)

## Aide et crédits

[GitHub Issues](https://github.com/LiohMoeller/Tuxphone-Installer/issues) · [VibeOS](tuxphone/CREDITS)

## Node.js 24 · x86-64

```sh
npm ci
npm test
npm start
```

AppImage · DEB · NSIS · macOS Intel → `npm run dist`

[CI](.github/workflows/ci.yml) · [Development (EN)](README.en.md#development) · [UBports Installer](https://github.com/ubports/ubports-installer) · GPL-3.0-or-later
