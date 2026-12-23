# TuxPhone Installer

[Deutsch](README.md) · [English](README.en.md) · [Français](README.fr.md) · [Italiano](README.it.md) · Español · [Nederlands](README.nl.md) · [Português](README.pt.md) · [日本語](README.ja.md)

[Tuxphone](https://github.com/LiohMoeller/Tuxphone/blob/main/README.es.md)

> [!WARNING]
> Versión alfa para OnePlus 6 y Pixel 3a (se excluyen 6T y XL). Haz una copia externa de tus datos y prepara una imagen de recuperación. **Se borrarán todos los datos del teléfono. Comprueba el modelo y el menú Fastboot.** El desbloqueo también borra todos los datos. ¡Haz una copia antes! Un fallo puede impedir el arranque. Si tienes dudas, detente.

## Modelos de dispositivo

| Modelos | Android | SoC | Installer |
| --- | --- | --- | --- |
| OnePlus 6 | enchilada | sdm845 | Alpha |
| Google Pixel 3a | sargo | sdm670 | Alpha |
| Fairphone 5 | fp5 | sc7280 | Previsto |
| SHIFTphone 8 | otter | sc7280 | Previsto |

Los modelos previstos aún no tienen un paquete de instalación aprobado.

## [Descarga y sumas de verificación](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest)

[Linux AppImage](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-x86_64.AppImage) · [Debian / Ubuntu DEB](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/tuxphone-installer_amd64.deb) · [Windows EXE](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-Windows-x64.exe) · [macOS Intel ZIP](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-macOS-x64.zip)

Asegúrate de tener al menos **7 GB de espacio libre** en tu ordenador. El instalador ya incluye ADB y Fastboot. Antes de abrirlo, compara la suma de comprobación del archivo descargado con la indicada arriba.

- **Linux** (Intel o AMD de 64 bits): concede permisos de ejecución al AppImage y ábrelo. En Debian o Ubuntu también puedes instalar el paquete DEB; esto puede requerir permisos de administrador. Después, abre el instalador como usuario normal, sin `sudo`.
- **Windows** (Intel o AMD de 64 bits): abre el archivo EXE descargado. Windows SmartScreen puede mostrar una advertencia al iniciarlo por primera vez.
- **macOS** (Mac Intel): descomprime el ZIP y abre la aplicación. macOS puede avisar de que no puede verificar al desarrollador.

Las versiones para Windows y macOS aún no están firmadas digitalmente. Verifica con especial cuidado la suma de comprobación antes de abrirlas.

*Las capturas usan datos simulados de dispositivo, versión y progreso.*

### 1. Conecta el teléfono

Conecta un solo teléfono con un cable de datos USB. Si Android está en funcionamiento, activa la depuración USB y autoriza el acceso en el teléfono. Elige **Detectar dispositivo** y luego **Reiniciar en Fastboot**. El instalador espera el reinicio y detecta automáticamente el teléfono.

También puedes apagarlo e iniciarlo directamente en Fastboot: OnePlus 6 con subir volumen + encendido, Pixel 3a con bajar volumen + encendido. Cuando aparezca el menú Fastboot, conecta el cable USB y elige **Detectar dispositivo**. Desbloquear el bootloader no es suficiente. Si hay problemas de conexión, el instalador muestra indicaciones específicas.

![Conecta el teléfono](docs/installer/es/1.png)

### 2. Elegir modelo

Fastboot · SDM845 · Comprueba el modelo en el teléfono. Un fallo puede impedir el arranque. Si tienes dudas, detente.

![Elegir modelo](docs/installer/es/2.png)

### 3. Instalar U-Boot (primera instalación)

Escribe «OnePlus 6». El modelo OnePlus 6T no es compatible. Desmarca solo si ya tienes la misma versión de U-Boot. La preparación no escribe en el teléfono.

![Instalar U-Boot (primera instalación)](docs/installer/es/3.png)

### 4. Elegir versión

**Actualizar** · Al actualizar la lista se selecciona la versión compatible más reciente. Revisa la fecha y las novedades.

![Elegir versión](docs/installer/es/4.png)

### 5. Descargando el sistema

**Siguiente** · El instalador descarga y verifica la imagen en el ordenador. Linux usa la caché del usuario o el directorio temporal. Mantén conectado el cable USB.

![Descargando el sistema](docs/installer/es/5.png)

### 6. Gestor de arranque bloqueado

El desbloqueo también borra todos los datos. ¡Haz una copia antes! Activa el desbloqueo OEM en las opciones de desarrollador de Android. Escribe UNLOCK y confirma en el teléfono. Sigue las instrucciones del teléfono, vuelve a Fastboot y comprueba el bloqueo de nuevo.

### 7. Confirmar instalación

Se borrarán todos los datos del teléfono. Comprueba el modelo y el menú Fastboot. Comprueba la versión y la ranura de destino. Acepta la última solicitud solo si ves el menú completo de Fastboot. Mantén el cable conectado hasta el reinicio.

**Copia realizada y teléfono verificado** → **Escribe FLASH** → **Revisar instalación**

### USB · ADB · Fastboot

Comprueba los permisos USB en Linux o el controlador en Windows. Si hay cortes, revisa el ahorro de energía.

Debian / Ubuntu · `android-sdk-platform-tools-common` · [TLP USB](https://linrunner.de/tlp/settings/usb.html#usb-denylist)

## Ayuda y créditos

[GitHub Issues](https://github.com/LiohMoeller/Tuxphone-Installer/issues) · [VibeOS](tuxphone/CREDITS)

## Node.js 24 · x86-64

```sh
npm ci
npm test
npm start
```

AppImage · DEB · NSIS · macOS Intel → `npm run dist`

[CI](.github/workflows/ci.yml) · [Development (EN)](README.en.md#development) · [UBports Installer](https://github.com/ubports/ubports-installer) · GPL-3.0-or-later
