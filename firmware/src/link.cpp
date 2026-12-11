#include "link.h"
#include <NimBLEDevice.h>
#include "krle.h"

static NimBLECharacteristic* txChr = nullptr;
static NimBLEServer* server = nullptr;
static SemaphoreHandle_t txLock;
static QueueHandle_t ready;            // InMessage completos (propiedad pasa al bucle principal)
static volatile bool isConn = false, flagDisc = false, flagConn = false;
static volatile uint16_t curMtu = 23, connHandle = BLE_HS_CONN_HANDLE_NONE;

// mensaje entrante en curso (lo escribe solo la tarea de NimBLE)
static struct {
  bool active = false; uint16_t id = 0; uint8_t kind = 0; char name[32] = {0};
  uint8_t* buf = nullptr; uint32_t total = 0, crc = 0, got = 0, lastAck = 0;
} rx;

static inline void put16(uint8_t* p, uint16_t v) { p[0] = v; p[1] = v >> 8; }
static inline void put32(uint8_t* p, uint32_t v) { p[0] = v; p[1] = v >> 8; p[2] = v >> 16; p[3] = v >> 24; }
static inline uint16_t get16(const uint8_t* p) { return p[0] | (p[1] << 8); }
static inline uint32_t get32(const uint8_t* p) { return p[0] | (p[1] << 8) | (p[2] << 16) | ((uint32_t)p[3] << 24); }

static void sendRaw(const uint8_t* d, size_t n) {
  if (!isConn || !txChr) return;
  xSemaphoreTake(txLock, portMAX_DELAY);
  for (int tries = 0; tries < 60; tries++) { if (txChr->notify(d, n)) break; vTaskDelay(pdMS_TO_TICKS(5)); }
  xSemaphoreGive(txLock);
}
static void sendResult(uint16_t id, uint8_t st) { uint8_t b[4] = {OP_RESULT}; put16(b + 1, id); b[3] = st; sendRaw(b, 4); }
static void sendProgress(uint16_t id, uint32_t got, uint8_t flag) { uint8_t b[8] = {OP_PROGRESS}; put16(b + 1, id); put32(b + 3, got); b[7] = flag; sendRaw(b, 8); }
static void sendParts(uint8_t op, uint16_t id, const String& s) {
  size_t room = min(512, max(20, (int)curMtu - 3)) - 5, n = s.length(), off = 0; uint8_t seq = 0;
  uint8_t* b = (uint8_t*)malloc(room + 5); if (!b) return;
  do {
    size_t k = min(room, n - off); b[0] = op; put16(b + 1, id); b[3] = seq++; b[4] = (off + k >= n);
    memcpy(b + 5, s.c_str() + off, k); sendRaw(b, k + 5); off += k;
  } while (off < n);
  free(b);
}
static void dropRx() { if (rx.buf) free(rx.buf); rx = {}; }

class ServerCB : public NimBLEServerCallbacks {
  void onConnect(NimBLEServer* s, NimBLEConnInfo& ci) override {
    connHandle = ci.getConnHandle(); curMtu = ci.getMTU(); isConn = true; flagConn = true;
    Serial.printf("[kimbao] BLE conectado, MTU %u\n", curMtu);
    s->updateConnParams(ci.getConnHandle(), 12, 24, 0, 400); // 15–30 ms: transferencias más rápidas
  }
  void onDisconnect(NimBLEServer* s, NimBLEConnInfo& ci, int reason) override {
    isConn = false; flagDisc = true; curMtu = 23; dropRx(); NimBLEDevice::startAdvertising();
    Serial.printf("[kimbao] BLE desconectado (motivo %d)\n", reason);
  }
  void onMTUChange(uint16_t m, NimBLEConnInfo& ci) override { curMtu = m; }
};

class RxCB : public NimBLECharacteristicCallbacks {
  void onWrite(NimBLECharacteristic* c, NimBLEConnInfo& ci) override {
    NimBLEAttValue v = c->getValue(); const uint8_t* p = v.data(); size_t n = v.size();
    if (n < 3) return;
    uint8_t op = p[0]; uint16_t id = get16(p + 1);
    switch (op) {
      case OP_BEGIN: {
        if (n < 13) { sendResult(id, ST_BAD_LENGTH); return; }
        dropRx();
        uint8_t kind = p[3]; uint32_t total = get32(p + 4), crc = get32(p + 8); uint8_t nl = p[12];
        if (total == 0 || total > KB_MAX_MESSAGE) { sendResult(id, ST_TOO_LARGE); return; }
        if (kind != KIND_COMMAND && kind != KIND_RESOURCE) { sendResult(id, ST_BAD_ARGS); return; }
        uint8_t* buf = (uint8_t*)ps_malloc(total + 1); if (!buf) buf = (uint8_t*)malloc(total + 1);
        if (!buf) { sendResult(id, ST_NO_MEMORY); return; }
        rx.active = true; rx.id = id; rx.kind = kind; rx.total = total; rx.crc = crc; rx.buf = buf;
        nl = min<uint8_t>(nl, 31); if (13 + nl <= n) { memcpy(rx.name, p + 13, nl); rx.name[nl] = 0; }
        uint8_t r[5] = {OP_READY}; put16(r + 1, id); put16(r + 3, min(512, max(20, (int)curMtu - 3)) - 7); sendRaw(r, 5);
        break;
      }
      case OP_DATA: {
        if (!rx.active || id != rx.id || n < 7) { sendResult(id, ST_OUT_OF_ORDER); return; }
        uint32_t off = get32(p + 3); size_t k = n - 7;
        if (off != rx.got) { sendProgress(id, rx.got, 1); return; }          // hueco: pide reenviar desde rx.got
        if (off + k > rx.total) { sendResult(id, ST_BAD_LENGTH); dropRx(); return; }
        memcpy(rx.buf + off, p + 7, k); rx.got += k;
        if (rx.got - rx.lastAck >= KB_WINDOW || rx.got == rx.total) { rx.lastAck = rx.got; sendProgress(id, rx.got, 0); }
        break;
      }
      case OP_END: {
        if (!rx.active || id != rx.id) { sendResult(id, ST_OUT_OF_ORDER); return; }
        if (rx.got != rx.total) { sendResult(id, ST_BAD_LENGTH); dropRx(); return; }
        if (kb_crc32(rx.buf, rx.total) != rx.crc) { sendResult(id, ST_CRC_MISMATCH); dropRx(); return; }
        rx.buf[rx.total] = 0;
        InMessage m; m.id = rx.id; m.kind = rx.kind; memcpy(m.name, rx.name, 32); m.data = rx.buf; m.len = rx.total;
        rx.buf = nullptr; rx.active = false;
        if (xQueueSend(ready, &m, 0) != pdTRUE) { free(m.data); sendResult(id, ST_BUSY); }
        break;
      }
      case OP_ABORT: if (rx.active && rx.id == id) dropRx(); break;
    }
  }
};

namespace Link {
void begin() {
  txLock = xSemaphoreCreateMutex(); ready = xQueueCreate(4, sizeof(InMessage));
  NimBLEDevice::init(KB_DEVICE_NAME);
  NimBLEDevice::setMTU(517);
  NimBLEDevice::setPower(9);
  server = NimBLEDevice::createServer(); server->setCallbacks(new ServerCB()); server->advertiseOnDisconnect(true);
  NimBLEService* svc = server->createService(KB_SERVICE_UUID);
  NimBLECharacteristic* rxc = svc->createCharacteristic(KB_RX_UUID, NIMBLE_PROPERTY::WRITE | NIMBLE_PROPERTY::WRITE_NR, 512);
  rxc->setCallbacks(new RxCB());
  txChr = svc->createCharacteristic(KB_TX_UUID, NIMBLE_PROPERTY::NOTIFY | NIMBLE_PROPERTY::READ, 512);
  svc->start();
  NimBLEAdvertising* adv = NimBLEDevice::getAdvertising();
  NimBLEAdvertisementData ad, sr;
  ad.setFlags(BLE_HS_ADV_F_DISC_GEN | BLE_HS_ADV_F_BREDR_UNSUP); ad.setName(KB_DEVICE_NAME);
  sr.addServiceUUID(KB_SERVICE_UUID);
  adv->setAdvertisementData(ad); adv->setScanResponseData(sr);
  adv->start();
}
bool connected() { return isConn; }
uint16_t mtu() { return curMtu; }
bool poll(InMessage& out) { return xQueueReceive(ready, &out, 0) == pdTRUE; }
void finish(const InMessage& m, uint8_t status, const String& reply) {
  if (reply.length()) sendParts(OP_REPLY, m.id, reply);
  sendResult(m.id, status);
}
void event(const String& json) { sendParts(OP_EVENT, 0, json); }
bool justDisconnected() { bool f = flagDisc; flagDisc = false; return f; }
bool justConnected() { bool f = flagConn; flagConn = false; return f; }
}
