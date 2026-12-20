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

Conecta un solo teléfono por USB. Activa la depuración USB en Android y permite el acceso en el teléfono. **Detectar dispositivo** → **Reiniciar en Fastboot** → **Detectar dispositivo**. En Fastboot se comprueba el identificador del producto.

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

Haz clic en **Siguiente**. El instalador descarga el sistema en tu ordenador, comprueba la suma de verificación y extrae la imagen. Mantén conectado el cable USB. La descarga puede tardar unos minutos, según tu conexión. En este paso todavía no se escribe nada en el teléfono.

En Linux, los archivos se guardan temporalmente en `~/.cache/tuxphone-installer` (o en `$XDG_CACHE_HOME/tuxphone-installer`, si está configurado). Si no hay suficiente espacio o no se puede usar esa carpeta, el instalador utiliza el directorio temporal del sistema, normalmente `/tmp`. Al cerrar el instalador normalmente, se eliminan los archivos descargados y extraídos.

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

Si encuentras algún problema, puedes comunicarlo en [GitHub Issues](https://github.com/LiohMoeller/Tuxphone-Installer/issues).

El fondo espacial procede de [VibeOS](https://github.com/pulpoff/vibeos/tree/139584dd7b3d419205fc740a26451b8d6788d8ea/vibeos-launcher/parallax/solar-system). [Créditos y licencia](tuxphone/CREDITS).
