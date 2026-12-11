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

// Ajuste de color oficial de LILYGO para esta pantalla (examples/tft de T-Display-S3):
// voltajes y curvas de gamma del ST7789. Sin él los rosas se ven saturados/rojizos.
// mode 1 = ajuste completo de LilyGO (voltajes + gamma); mode 2 = solo las curvas de gamma
static inline void applyLilygoPanelTuning(lgfx::LGFX_Device& d, uint8_t mode = 1) {
  if (mode == 0) return;
  static const uint8_t seq[] = {
    0xB2, 5, 0x0B, 0x0B, 0x00, 0x33, 0x33,
    0xB7, 1, 0x75,
    0xBB, 1, 0x28,
    0xC0, 1, 0x2C,
    0xC2, 1, 0x01,
    0xC3, 1, 0x1F,
    0xC6, 1, 0x13,
    0xD0, 1, 0xA7,
    0xD0, 2, 0xA4, 0xA1,
    0xD6, 1, 0xA1,
    0xE0, 14, 0xF0, 0x05, 0x0A, 0x06, 0x06, 0x03, 0x2B, 0x32, 0x43, 0x36, 0x11, 0x10, 0x2B, 0x32,
    0xE1, 14, 0xF0, 0x08, 0x0C, 0x0B, 0x09, 0x24, 0x2B, 0x22, 0x43, 0x38, 0x15, 0x16, 0x2F, 0x37,
  };
  d.startWrite();
  for (size_t i = 0; i < sizeof(seq);) {
    uint8_t cmd = seq[i++], n = seq[i++];
    bool gamma = (cmd == 0xE0 || cmd == 0xE1);
    if (mode == 2 && !gamma) { i += n; continue; }
    d.writeCommand(cmd); while (n--) d.writeData(seq[i++]);
  }
  d.endWrite();
}
