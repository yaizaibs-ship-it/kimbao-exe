# ♥ KIMBAO.exe — Personal Digital Universe

Web app con estética Windows XP rosa Y2K que controla por Bluetooth una **LILYGO T-Display S3**.
La pantalla muestra a tu muñeca pixel art: el armario, frases en bucle, la escena de costura y la
del ordenador. Funciona sola, con batería y sin el móvil.

```
kimbao/
├── shared/protocol.json      ← fuente única: UUID, operaciones, estados y modos
├── webapp/                   ← sube esto a GitHub Pages
│   ├── index.html · css/xp.css · manifest.webmanifest
│   ├── catalog/              ← sprites por capas 96×144 + manifest.json (añadir prendas aquí)
│   ├── anim/                 ← fotogramas originales de costura y ordenador + secuencia
│   └── js/
│       ├── core/             ← COMPARTIDO con el firmware: kfb (RGB565), textfx, krle (KIMG+CRC32), scene, anim
│       ├── ble.js            ← transporte BLE fragmentado, ventana, reintentos y reconexión
│       └── apps/             ← Armario, Texto, Cosiendo/Creative, Ajustes, Bluetooth, Conversor
├── firmware/                 ← PlatformIO (Arduino-ESP32 3.3 / IDF 5.5), igual que tu proyecto Schematik
│   ├── src/ main · board (pantalla y pines) · link (BLE) · store (NVS + LittleFS) · textfx · krle
├── firmware_schematik/       ← el mismo firmware en UN solo main.cpp (solo texto) para pegar en Schematik
│   └── flash_package/        ← binarios listos: mismos offsets que tu firmware actual
├── tools/                    ← generadores, conversor RGB565 (CLI) y build_all.sh
├── tests/                    ← paridad web↔placa, códec, transporte con fallos y UI
└── docs/ INSTALL.md · PROTOCOL.md
```

## Arquitectura compartida
* **Un solo protocolo**: `shared/protocol.json` → genera `protocol_gen.js` y `protocol_gen.h`.
* **Mismo dibujo en el móvil y en la placa**: el texto, las fuentes pixel (Clásica 5×7, Bloque 8×8,
  Mini 3×5, con tildes, ñ e iconos ♥★✦✿🎀♪☺☾) y sus 6 animaciones se definen una vez. El firmware
  replica las mismas fórmulas, y `tests/parity` comprueba que 36 fotogramas salen **idénticos píxel a píxel**.
* **Armario sin límites**: el móvil compone la pantalla de 320×170 con las capas del catálogo y la
  envía comprimida (KIMG, unos 16 KB frente a 108 KB). Una prenda nueva = PNG + entrada JSON,
  sin recompilar nada.
* **Animaciones originales sin tocar**: cada GIF solo tiene 4–5 fotogramas distintos. Se guardan tal
  cual en RGB565 (comprimidas sin pérdida; la app las instala en la placa al conectar) y se reproduce la secuencia original. El fotograma de parpadeo del propio GIF se
  inserta cada 5–8 s (configurable) después del fotograma al que pertenece, para que no se note el salto.
* **Sin parpadeos de pantalla**: doble búfer en PSRAM. Solo se envían a la pantalla las filas que
  cambian, se usa `millis()` y nunca `delay()` para animar.
* **Persistencia**: ajustes en NVS (se guardan solos 1,5 s después de cada cambio), y frases y look en
  LittleFS (escritura atómica). Al encender se restaura el último modo.

## Modos de la LilyGO
| Modo | Qué muestra |
|---|---|
| WARDROBE | Tu muñeca con el último look aplicado (ventana XP «Mi armario») |
| TEXT | Tus frases en bucle: estático, desplazamiento, máquina de escribir, letra a letra, parpadeo suave y alternancia |
| SEWING | La muñeca cosiendo (animación original) |
| COMPUTER | La muñeca en el ordenador (animación original) |
| AUTO | Alterna entre los modos que elijas cada 15 s, 30 s, 1 min o 5 min |

**Modo reposo**: en Ajustes eliges qué pasa al desconectar el móvil: seguir con lo último o
pasar a un modo concreto.

## Empezar
Lee **docs/INSTALL.md**. En resumen: flashea `firmware/flash_package/`, sube `webapp/` a GitHub
Pages, activa beacio en Safari y pulsa **Conectar**.

El **modo demo** (ventana Bluetooth) deja probar toda la interfaz sin placa. No se envía nada ni se
inventan confirmaciones: solo cambia la vista previa, y el registro lo marca como «DEMO · no enviado».

## Créditos de recursos
* Muñeca, prendas y animaciones: de Yaiza Kimbao. La base 96×144 se ha generado a partir de su imagen
  con `tools/make_base_sprite.py`.
* Fuentes: glcdfont y TomThumb de Adafruit GFX (BSD, ver `tools/fonts_src/`) y font8x8 de Daniel Hepper (dominio público).
* Iconos pixel de la interfaz: originales de este proyecto.
