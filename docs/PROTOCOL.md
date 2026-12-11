# Protocolo BLE de KIMBAO.exe (v1)

Fuente única: `shared/protocol.json`. De ella se generan `webapp/js/protocol_gen.js` y
`firmware/src/protocol_gen.h` (`python3 tools/gen_protocol.py`), así que los UUID y códigos
nunca se desincronizan.

## Dispositivo GATT

| Elemento | Valor |
|---|---|
| Nombre anunciado | `KIMBAO.exe` (en el paquete de anuncio) |
| Servicio | `4b494d42-414f-2e65-7865-000000000001` (en la respuesta de escaneo) |
| RX (móvil → placa) | `…0002` · Write + Write Without Response · hasta 512 B |
| TX (placa → móvil) | `…0003` · Notify |
| MTU | La placa pide 517; iOS suele negociar 185 y Chrome 247–517. La placa informa del MTU real |

Los UUID son el texto `KIMBAO.exe` en hexadecimal (`4b 49 4d 42 41 4f 2e 65 78 65`).

## Transporte: nada se asume en un solo paquete

Todo, desde un `PING` hasta una imagen de 110 KB, viaja como **mensaje** fragmentado.
Enteros en little-endian.

### Móvil → placa (escritura en RX)

| Op | Bytes | Significado |
|---|---|---|
| `BEGIN` 0x01 | `op · id u16 · kind u8 · total u32 · crc32 u32 · nameLen u8 · name` | Empieza un mensaje. `kind` 1 = comando JSON, 2 = recurso (archivo) |
| `DATA` 0x02 | `op · id u16 · offset u32 · bytes…` | Fragmento. Tamaño máximo = el que dice `READY` (MTU − 10) |
| `END` 0x03 | `op · id u16` | Fin: la placa verifica longitud y CRC-32 |
| `ABORT` 0x04 | `op · id u16` | Cancela el mensaje en curso |

### Placa → móvil (notificaciones en TX)

| Op | Bytes | Significado |
|---|---|---|
| `READY` 0x81 | `op · id · maxChunk u16` | BEGIN aceptado, memoria reservada |
| `PROGRESS` 0x82 | `op · id · recibido u32 · flag u8` | Confirmación de bloque cada 4 KB y al final. `flag=1`: **hueco detectado**, reenvía desde `recibido` |
| `REPLY` 0x84 | `op · id · seq u8 · last u8 · json…` | Respuesta JSON troceada al MTU (puede ocupar varias notificaciones) |
| `RESULT` 0x83 | `op · id · status u8` | **Confirmación real** del comando: solo se envía después de aplicarlo/guardarlo |
| `EVENT` 0x85 | igual que REPLY con id 0 | Cambio espontáneo (p. ej. botón físico) |

### Flujo y control de errores

```
móvil                          placa
BEGIN(id,kind,total,crc) ───▶  reserva PSRAM
                       ◀───   READY(maxChunk)
DATA(off=0)… DATA(off=n) ───▶  copia; si off≠esperado → PROGRESS(flag=1)
                       ◀───   PROGRESS(cada 4096 B)   ← ventana deslizante
END                     ───▶  ¿longitud? ¿CRC-32? → procesa (comando o archivo atómico)
                       ◀───   REPLY… + RESULT(status)
```

* **Ventana**: el móvil nunca tiene más de 4 KB sin confirmar. Si el navegador permite
  *write without response*, los DATA van sin respuesta (rápido) y la ventana evita desbordes.
  Si no, se usa *write with response*.
* **Huecos**: si se pierde un DATA, la placa lo detecta por el `offset` y pide reenviar desde su
  última posición válida; no hace falta repetir todo.
* **Integridad**: CRC-32 (IEEE, como zlib) de todo el mensaje. Si falla → `CRC_MISMATCH` y la web
  reintenta (hasta 3 veces). Los archivos se escriben en `*.tmp` y se renombran: nunca quedan a medias.
* **Tiempo de espera**: 6 s para READY, 8 s por bloque y 15 s para RESULT. Si vence, se envía `ABORT`.
* **Estados** (`status`): 0 OK, 1 CRC_MISMATCH, 2 BAD_LENGTH, 3 UNKNOWN_CMD, 4 BAD_JSON,
  5 FS_ERROR, 6 BUSY, 7 OUT_OF_ORDER, 8 TOO_LARGE (máx. 600 KB), 9 BAD_ARGS, 10 NO_MEMORY.

## Comandos (kind 1, JSON UTF-8)

Toda respuesta OK incluye el estado completo de la placa (salvo `GET_TEXT`), así la app siempre
muestra lo que la placa tiene de verdad.

| Comando | Argumentos | Efecto |
|---|---|---|
| `HELLO` / `PING` / `GET_STATUS` | — | Devuelve estado: fw, MTU, batería, memoria, `config` completa |
| `GET_TEXT` | — | Devuelve la lista de frases guardada |
| `SET_MODE` | `mode`: WARDROBE · TEXT · SEWING · COMPUTER · AUTO | Cambia y guarda el modo |
| `SET_OUTFIT` | `outfit` {categoría: id}, `show` | Guarda los id del look (la imagen va como recurso `wardrobe.kimg`) |
| `SET_TEXT` | `playlist` {loop, items[]}, `show` | Guarda y reproduce las frases |
| `SET_TEXT_COLOR` / `SET_BACKGROUND_COLOR` | `color` "#rrggbb" | Aplica a todas las frases guardadas |
| `SET_TEXT_SPEED` | `speed` 1–10 | Ídem |
| `SET_ANIMATION_SPEED` | `percent` 25–300 | Velocidad de costura/ordenador |
| `SET_BRIGHTNESS` | `value` 5–255 | Brillo (PWM del pin 38) |
| `SET_SETTINGS` | `settings` {brightness, animSpeed, blinkMin, blinkMax, idleMode, autoInterval, autoModes, rotation, mode, textLoop} | Varios ajustes a la vez |
| `SAVE_CONFIG` | — | Fuerza el guardado en NVS (también se guarda solo a los 1,5 s de cada cambio) |
| `RESET_CONFIG` | — | Restablece ajustes y borra frases y recursos |
| `LIST_RES` / `DELETE_RES` | `name` | Gestión de recursos en LittleFS |

Elemento de frase: `{text, fg, bg, font: clasica|bloque|mini, size 1–6, effect: static|scroll|typewriter|letters|blink|alternate, speed 1–10, dur ms}`.

## Recursos (kind 2)

Nombre `[A-Za-z0-9_.-]{1,31}`, guardado en `/res/<nombre>`. Los `.kimg` se validan
(cabecera, 320×170 y decodificación completa) **antes** de guardarlos.
`wardrobe.kimg` es la pantalla del Armario compuesta en el móvil: por eso cualquier prenda
nueva funciona sin cambiar el firmware.

`anim_sewing.z` y `anim_computer.z` son los fotogramas únicos RGB565 de cada animación
comprimidos con zlib (`webapp/anim/*/anim.z`). La placa comprueba que descomprimen exactamente
al tamaño esperado antes de guardarlos, y los descomprime a PSRAM con el `tinfl` de la ROM.
`GET_STATUS` informa en `resources` de qué recursos tiene instalados; la app instala los que falten al conectar.

## Formato KIMG v1

```
'K' 'I' 'M' 'G' | ver=1 | flags=0 | ancho u16 | alto u16 | reservado u16   (12 bytes)
paquetes: ctrl u8
  ctrl & 0x80 → repetir ((ctrl & 0x7F)+1) veces el píxel u16 siguiente
  si no       → (ctrl+1) píxeles u16 literales
```
Píxeles RGB565. Implementaciones idénticas en `webapp/js/core/krle.js`, `firmware/src/krle.h` y
`tools/kimbao_convert.py` (verificado con `tests/`).
