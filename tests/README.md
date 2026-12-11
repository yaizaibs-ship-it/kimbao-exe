# Pruebas
* `parity.cpp` + `parity.mjs`: compila `firmware/src/textfx.cpp` en el ordenador y compara con el motor JS
  (6 efectos × 6 instantes, píxel a píxel).
  `g++ -std=c++17 -Ihostshim -I../firmware/src parity.cpp ../firmware/src/textfx.cpp -o parity && ./parity && node parity.mjs`
* `kimg_gen.mjs` + `kimg_test.cpp`: 20 imágenes codificadas en JS, decodificadas en C, con CRC-32 y truncado.
* `transport_test.mjs`: `KimbaoLink` contra una réplica de la lógica BLE del firmware. Inyecta MTU 23,
  pérdidas de paquetes y CRC corrupto. Es solo para pruebas: la app nunca simula la placa.
* `ui_smoke.py`: Playwright en escritorio y en tamaño iPhone. Abre las 7 ventanas y comprueba que no hay errores.
