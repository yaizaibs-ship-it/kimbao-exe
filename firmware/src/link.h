// Enlace BLE GATT (NimBLE): transporte fragmentado con ventana de confirmación y CRC-32.
// Ver docs/PROTOCOL.md
#pragma once
#include <Arduino.h>
#include "protocol_gen.h"

struct InMessage {
  uint16_t id; uint8_t kind; char name[32]; uint8_t* data; size_t len;
};

namespace Link {
  void begin();
  bool connected();
  uint16_t mtu();
  bool poll(InMessage& out);                 // mensaje completo y verificado listo para procesar
  void finish(const InMessage& m, uint8_t status, const String& replyJson); // REPLY + RESULT
  void event(const String& json);            // notificación espontánea (id 0)
  bool justDisconnected();                   // flanco de desconexión (para el modo reposo)
  bool justConnected();
}
