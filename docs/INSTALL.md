# Instalación de KIMBAO.exe

Necesitas tres cosas: el firmware en la LilyGO, la web app publicada en HTTPS y la
extensión beacio en el iPhone.

## 1. Firmware en la LILYGO T-Display S3

### Opción A — flashear el paquete ya compilado (lo más rápido)
`firmware/flash_package/` tiene **el mismo formato que tu firmware de Schematik**
(misma tabla de particiones de 16 MB, comprobado byte a byte):

| Offset | Archivo |
|---|---|
| 0x0 | bootloader.bin |
| 0x8000 | partitions.bin |
| 0xe000 | boot_app0.bin |
| 0x10000 | firmware.bin |

O un solo archivo: `kimbao_full_0x0.bin` en `0x0`.

* **Desde el navegador** (Chrome/Edge en ordenador): el flasheador web de Espressif
  (*esptool-js*) o el mismo flujo USB que usas en Schematik, con el cable USB-C.
  Elige `kimbao_full_0x0.bin` en 0x0, o los cuatro archivos con sus offsets.
* **Con esptool**:
  ```
  pip install esptool
  esptool --chip esp32s3 --baud 921600 write-flash 0x0 bootloader.bin 0x8000 partitions.bin 0xe000 boot_app0.bin 0x10000 firmware.bin
  ```
* Si no la detecta: mantén pulsado **BOOT**, pulsa y suelta **RST** y suelta BOOT.

### Opción B — Schematik (o cualquier editor de un solo archivo)
`firmware_schematik/` contiene **todo el firmware en un único `src/main.cpp`** (solo texto, ~59 KB)
más `platformio.ini`. No hay binarios: se copia exacto, byte a byte.
Librerías: LovyanGFX 1.3.1, NimBLE-Arduino 2.3.9, ArduinoJson 7.4.3.

### Opción C — PlatformIO en tu ordenador
`firmware/` es el mismo código separado en módulos: `cd firmware && pio run -t upload`.

### Animaciones: se instalan desde la app
El firmware no lleva las animaciones dentro (así es solo texto). La **primera vez que conectas** la
web app, instala automáticamente en la placa las animaciones originales de costura y ordenador
(~320 KB comprimidos, sin pérdida) y la pantalla del armario. Tarda unos segundos y solo se hace
una vez: quedan guardadas en la memoria de la placa y funcionan sin el móvil. Hasta entonces, esos
modos muestran una ventana rosa con «Instala las animaciones desde la app».
Puedes repetirlo en Bluetooth → «Reinstalar animaciones».

### Qué hace la placa al encender
1. Pone a HIGH el pin 15 (alimentación de la pantalla con batería) y el brillo guardado.
2. Muestra enseguida una ventana rosa (nunca pantalla negra) y recupera **el último modo**.
3. Se anuncia por Bluetooth como **KIMBAO.exe**. No usa Wi-Fi.

Botones: **KEY (GPIO14)** cambia de modo y **BOOT (GPIO0)** cambia el brillo.
Funcionan sin móvil.

## 2. Publicar la web app (GitHub Pages)

Web Bluetooth solo funciona en **HTTPS**. Este repositorio ya publica `webapp/` automáticamente:
1. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions** (solo la primera vez).
2. Cada vez que se sube algo a `main`, la acción «Publicar KIMBAO.exe» actualiza la web.
3. Dirección: **https://yaizaibs-ship-it.github.io/kimbao-exe/**. En el iPhone, Compartir → *Añadir a pantalla de inicio*.

En local: `cd webapp && python3 -m http.server` (la interfaz y el modo demo funcionan; el Bluetooth real necesita HTTPS).

## 3. iPhone: extensión beacio (Web Bluetooth para Safari)

Safari no trae Web Bluetooth. La app **beacio / ioswebble** (App Store) añade una extensión
de Safari que lo implementa. Según su documentación, necesita iOS 26 o posterior.
1. Instala la app y ábrela una vez.
2. En Safari: **aA → Gestionar extensiones → beacio → activar** y **Permitir en todos los sitios web**
   (o al menos en tu dominio de GitHub Pages).
3. Abre KIMBAO.exe → **Conectar**. iOS muestra su selector de dispositivos → elige **KIMBAO.exe**.

La web carga automáticamente el puente oficial de beacio
(`cdn.beacio.com/@beacio/core@2.1.0/dist/auto.mjs`) **solo** si `navigator.bluetooth` no
existe. En la ventana **Bluetooth** ves qué API detectó, si el navegador permite escritura
rápida y el registro de cada confirmación.

Lo que no he podido comprobar sin tu iPhone y tu placa: si beacio expone
`writeValueWithoutResponse` y el MTU que negocia. La app se adapta a ambos casos: usa la
escritura con respuesta si la rápida no existe, y el tamaño de fragmento que le indica la placa.

## 4. Primer uso
1. Enciende la LilyGO.
2. En la web: **Conectar** → KIMBAO.exe. El indicador se pone verde y la app instala las animaciones (solo la primera vez).
3. **Armario.exe** → cambia prendas → **Aplicar look**. Si «Actualizar la LilyGO en cada cambio» está
   activado, se envía solo tras cada cambio. Un look tarda ~1–3 s: unos 15–25 KB comprimidos.
4. **Texto.exe** → escribe → **Enviar a mi LilyGO**.
5. **Ajustes.exe → Modo reposo**: elige qué mostrar al cerrar la app y el intervalo para alternar.
6. Desconecta y cierra Safari: la placa sigue sola, también con batería y tras reiniciarse.

## 5. Añadir prendas nuevas
* **Rápido (solo en tu móvil)**: Armario.exe → *Añadir nuevas prendas* → PNG de 96×144.
* **Para siempre**: copia el PNG en `webapp/catalog/<categoría>/` y añade una entrada en
  `webapp/catalog/manifest.json` (`id`, `category`, `group`, `label`, `file`). Para vestidos:
  `"category": "tops", "group": "vestidos", "covers": ["bottoms"]`. No hay que tocar ni el código ni el firmware.

## 6. Regenerar todo
`bash tools/build_all.sh` regenera protocolo, fuentes, animaciones y pantalla de armario por
defecto, compila el firmware y crea el paquete de flasheo.
Las pruebas están en `tests/`.
