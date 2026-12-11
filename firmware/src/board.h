// LILYGO T-Display S3 (estándar, sin táctil) — pantalla ST7789 170×320 en bus paralelo de 8 bits.
// Pines oficiales de LILYGO; son los mismos que usa cualquier firmware de esta placa, incluido el tuyo.
#pragma once
#define LGFX_USE_V1
#include <LovyanGFX.hpp>

#define PIN_POWER_ON   15   // ¡obligatorio a HIGH para que la pantalla funcione con batería!
#define PIN_LCD_BL     38
#define PIN_BAT_VOLT    4   // divisor 1/2
#define PIN_BUTTON_1    0   // BOOT
#define PIN_BUTTON_2   14

class LGFX_TDisplayS3 : public lgfx::LGFX_Device {
  lgfx::Panel_ST7789  _panel;
  lgfx::Bus_Parallel8 _bus;
  lgfx::Light_PWM     _light;
public:
  LGFX_TDisplayS3() {
    { auto c = _bus.config();
      c.freq_write = 20000000;
      c.pin_wr = 8; c.pin_rd = 9; c.pin_rs = 7;
      c.pin_d0 = 39; c.pin_d1 = 40; c.pin_d2 = 41; c.pin_d3 = 42;
      c.pin_d4 = 45; c.pin_d5 = 46; c.pin_d6 = 47; c.pin_d7 = 48;
      _bus.config(c); _panel.setBus(&_bus); }
    { auto c = _panel.config();
      c.pin_cs = 6; c.pin_rst = 5; c.pin_busy = -1;
      c.panel_width = 170; c.panel_height = 320;
      c.memory_width = 240; c.memory_height = 320;
      c.offset_x = 35; c.offset_y = 0; c.offset_rotation = 0;
      c.readable = false; c.invert = true; c.rgb_order = false;
      c.dlen_16bit = false; c.bus_shared = false;
      _panel.config(c); }
    { auto c = _light.config();
      c.pin_bl = PIN_LCD_BL; c.invert = false; c.freq = 12000; c.pwm_channel = 7;
      _light.config(c); _panel.setLight(&_light); }
    setPanel(&_panel);
  }
};
