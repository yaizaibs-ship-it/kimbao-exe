// KIMBAO.exe — firmware para LILYGO T-Display S3 en UN SOLO ARCHIVO (generado por tools/amalgamate.py).
// Código idéntico a firmware/src/. No editar a mano: edita firmware/src y vuelve a generar.
// Librerías: LovyanGFX 1.3.1 · NimBLE-Arduino 2.3.9 · ArduinoJson 7.4.3

// ================= protocol_gen.h =================
// GENERADO por tools/gen_protocol.py desde shared/protocol.json — no editar

#include <stdint.h>
#define KB_DEVICE_NAME "KIMBAO.exe"
#define KB_PROTO_VERSION 1
#define KB_SERVICE_UUID "4b494d42-414f-2e65-7865-000000000001"
#define KB_RX_UUID "4b494d42-414f-2e65-7865-000000000002"
#define KB_TX_UUID "4b494d42-414f-2e65-7865-000000000003"
#define KB_MAX_MESSAGE 614400
#define KB_WINDOW 4096
#define KB_SCREEN_W 320
#define KB_SCREEN_H 170
#define OP_BEGIN 1
#define OP_DATA 2
#define OP_END 3
#define OP_ABORT 4
#define OP_READY 129
#define OP_PROGRESS 130
#define OP_RESULT 131
#define OP_REPLY 132
#define OP_EVENT 133
#define KIND_COMMAND 1
#define KIND_RESOURCE 2
#define ST_OK 0
#define ST_CRC_MISMATCH 1
#define ST_BAD_LENGTH 2
#define ST_UNKNOWN_CMD 3
#define ST_BAD_JSON 4
#define ST_FS_ERROR 5
#define ST_BUSY 6
#define ST_OUT_OF_ORDER 7
#define ST_TOO_LARGE 8
#define ST_BAD_ARGS 9
#define ST_NO_MEMORY 10
enum KMode : uint8_t { MODE_WARDROBE=0, MODE_TEXT=1, MODE_SEWING=2, MODE_COMPUTER=3, MODE_AUTO=4, MODE_COUNT };
static const char* const KMODE_NAMES[] = {"WARDROBE","TEXT","SEWING","COMPUTER","AUTO"};
enum KEffect : uint8_t { FX_STATIC=0, FX_SCROLL=1, FX_TYPEWRITER=2, FX_LETTERS=3, FX_BLINK=4, FX_ALTERNATE=5, FX_COUNT };
static const char* const KEFFECT_NAMES[] = {"static","scroll","typewriter","letters","blink","alternate"};

// ================= fonts_data.h =================
// GENERADO por tools/gen_fonts.py — no editar

#include <stdint.h>
struct KGlyph { uint32_t cp; uint8_t w, adv; uint16_t off; };
struct KFont { const char* id; uint8_t h; uint16_t count; const KGlyph* glyphs; const uint8_t* rows; };
static const uint8_t FONT_CLASICA_ROWS[] = {0,0,0,0,0,0,0,0,4,4,4,4,4,0,4,0,10,10,10,0,0,0,0,0,10,10,31,10,31,10,10,0,4,30,5,14,20,15,4,0,3,19,8,4,2,25,24,0,2,5,5,2,21,9,22,0,12,12,4,2,0,0,0,0,8,4,2,2,2,4,8,0,2,4,8,8,8,4,2,0,4,21,14,31,14,21,4,0,0,4,4,31,4,4,0,0,0,0,0,0,12,12,4,2,0,0,0,31,0,0,0,0,0,0,0,0,0,12,12,0,0,16,8,4,2,1,0,0,14,17,25,21,19,17,14,0,4,6,4,4,4,4,14,0,14,17,16,14,1,1,31,0,31,16,8,12,16,17,14,0,8,12,10,9,31,8,8,0,31,1,15,16,16,17,14,0,28,2,1,15,17,17,14,0,31,16,16,8,4,2,1,0,14,17,17,14,17,17,14,0,14,17,17,30,16,8,7,0,0,0,4,0,4,0,0,0,0,0,4,0,4,4,2,0,16,8,4,2,4,8,16,0,0,0,31,0,31,0,0,0,2,4,8,16,8,4,2,0,14,17,16,12,4,0,4,0,14,17,21,29,13,1,30,0,4,10,17,17,31,17,17,0,15,17,17,15,17,17,15,0,14,17,1,1,1,17,14,0,15,17,17,17,17,17,15,0,31,1,1,15,1,1,31,0,31,1,1,15,1,1,1,0,30,17,1,1,25,17,30,0,17,17,17,31,17,17,17,0,14,4,4,4,4,4,14,0,28,8,8,8,8,9,6,0,17,9,5,3,5,9,17,0,1,1,1,1,1,1,31,0,17,27,21,21,21,17,17,0,17,17,19,21,25,17,17,0,14,17,17,17,17,17,14,0,15,17,17,15,1,1,1,0,14,17,17,17,21,9,22,0,15,17,17,15,5,9,17,0,14,17,1,14,16,17,14,0,31,21,4,4,4,4,4,0,17,17,17,17,17,17,14,0,17,17,17,17,17,10,4,0,17,17,17,21,21,21,10,0,17,17,10,4,10,17,17,0,17,17,10,4,4,4,4,0,31,16,8,14,2,1,31,0,30,2,2,2,2,2,30,0,0,1,2,4,8,16,0,0,30,16,16,16,16,16,30,0,4,10,17,0,0,0,0,0,0,0,0,0,0,0,31,0,6,6,4,8,0,0,0,0,0,0,6,8,14,9,30,0,1,1,13,19,17,19,13,0,0,0,14,17,1,17,14,0,16,16,22,25,17,25,22,0,0,0,14,17,31,1,14,0,8,20,4,14,4,4,4,0,0,0,14,25,25,22,16,14,1,1,13,19,17,17,17,0,4,0,6,4,4,4,14,0,8,0,8,8,8,9,6,0,1,1,9,5,3,5,9,0,6,4,4,4,4,4,14,0,0,0,11,21,21,21,21,0,0,0,13,19,17,17,17,0,0,0,14,17,17,17,14,0,0,0,13,19,19,13,1,1,0,0,22,25,25,22,16,16,0,0,13,19,1,1,1,0,0,0,30,1,14,16,15,0,4,4,31,4,4,20,8,0,0,0,17,17,17,25,22,0,0,0,17,17,17,10,4,0,0,0,17,17,21,21,10,0,0,0,17,10,4,10,17,0,0,0,17,17,30,16,17,14,0,0,31,8,4,2,31,0,8,4,4,2,4,4,8,0,4,4,4,0,4,4,4,0,2,4,4,8,4,4,2,0,2,21,8,0,0,0,0,0,4,4,0,4,4,4,4,0,4,0,4,6,1,17,14,0,4,10,17,17,31,17,17,0,4,10,17,17,31,17,17,0,14,17,1,1,17,14,8,6,31,1,1,15,1,1,31,0,12,0,15,1,7,1,15,0,14,4,4,4,4,4,14,0,31,0,19,23,29,25,17,0,14,17,17,17,17,17,14,0,14,17,17,17,17,17,14,0,17,17,17,17,17,17,14,0,17,0,17,17,17,17,14,0,3,0,6,8,14,9,30,0,24,0,6,8,14,9,30,0,0,30,3,3,30,8,12,0,3,0,14,17,31,1,30,0,24,0,14,17,31,1,30,0,24,0,12,8,8,8,28,0,0,30,0,14,18,18,18,0,0,3,0,14,17,17,14,0,0,24,0,14,17,17,14,0,0,24,0,17,17,25,22,0,0,17,0,17,17,25,22,0,0,8,28,127,62,20,34,0,62,65,85,65,93,65,62,0,28,6,3,3,3,6,28,0,0,54,127,127,62,28,8,0,24,40,8,8,14,15,6,0,0,8,8,62,8,8,0,0,20,62,107,62,20,8,28,0,99,85,73,85,107,20,34,0};
static const KGlyph FONT_CLASICA_GLYPHS[] = {{0x20,5,6,0},{0x21,5,6,8},{0x22,5,6,16},{0x23,5,6,24},{0x24,5,6,32},{0x25,5,6,40},{0x26,5,6,48},{0x27,5,6,56},{0x28,5,6,64},{0x29,5,6,72},{0x2A,5,6,80},{0x2B,5,6,88},{0x2C,5,6,96},{0x2D,5,6,104},{0x2E,5,6,112},{0x2F,5,6,120},{0x30,5,6,128},{0x31,5,6,136},{0x32,5,6,144},{0x33,5,6,152},{0x34,5,6,160},{0x35,5,6,168},{0x36,5,6,176},{0x37,5,6,184},{0x38,5,6,192},{0x39,5,6,200},{0x3A,5,6,208},{0x3B,5,6,216},{0x3C,5,6,224},{0x3D,5,6,232},{0x3E,5,6,240},{0x3F,5,6,248},{0x40,5,6,256},{0x41,5,6,264},{0x42,5,6,272},{0x43,5,6,280},{0x44,5,6,288},{0x45,5,6,296},{0x46,5,6,304},{0x47,5,6,312},{0x48,5,6,320},{0x49,5,6,328},{0x4A,5,6,336},{0x4B,5,6,344},{0x4C,5,6,352},{0x4D,5,6,360},{0x4E,5,6,368},{0x4F,5,6,376},{0x50,5,6,384},{0x51,5,6,392},{0x52,5,6,400},{0x53,5,6,408},{0x54,5,6,416},{0x55,5,6,424},{0x56,5,6,432},{0x57,5,6,440},{0x58,5,6,448},{0x59,5,6,456},{0x5A,5,6,464},{0x5B,5,6,472},{0x5C,5,6,480},{0x5D,5,6,488},{0x5E,5,6,496},{0x5F,5,6,504},{0x60,5,6,512},{0x61,5,6,520},{0x62,5,6,528},{0x63,5,6,536},{0x64,5,6,544},{0x65,5,6,552},{0x66,5,6,560},{0x67,5,6,568},{0x68,5,6,576},{0x69,5,6,584},{0x6A,5,6,592},{0x6B,5,6,600},{0x6C,5,6,608},{0x6D,5,6,616},{0x6E,5,6,624},{0x6F,5,6,632},{0x70,5,6,640},{0x71,5,6,648},{0x72,5,6,656},{0x73,5,6,664},{0x74,5,6,672},{0x75,5,6,680},{0x76,5,6,688},{0x77,5,6,696},{0x78,5,6,704},{0x79,5,6,712},{0x7A,5,6,720},{0x7B,5,6,728},{0x7C,5,6,736},{0x7D,5,6,744},{0x7E,5,6,752},{0xA1,5,6,760},{0xBF,5,6,768},{0xC0,5,6,776},{0xC1,5,6,784},{0xC7,5,6,792},{0xC8,5,6,800},{0xC9,5,6,808},{0xCD,5,6,816},{0xD1,5,6,824},{0xD2,5,6,832},{0xD3,5,6,840},{0xDA,5,6,848},{0xDC,5,6,856},{0xE0,5,6,864},{0xE1,5,6,872},{0xE7,5,6,880},{0xE8,5,6,888},{0xE9,5,6,896},{0xED,5,6,904},{0xF1,5,6,912},{0xF2,5,6,920},{0xF3,5,6,928},{0xFA,5,6,936},{0xFC,5,6,944},{0x2605,7,8,952},{0x263A,7,8,960},{0x263E,7,8,968},{0x2665,7,8,976},{0x266A,7,8,984},{0x2726,7,8,992},{0x273F,7,8,1000},{0x1F380,7,8,1008}};
static const uint8_t FONT_BLOQUE_ROWS[] = {0,0,0,0,0,0,0,0,24,60,60,24,24,0,24,0,54,54,0,0,0,0,0,0,54,54,127,54,127,54,54,0,12,62,3,30,48,31,12,0,0,99,51,24,12,102,99,0,28,54,28,110,59,51,110,0,6,6,3,0,0,0,0,0,24,12,6,6,6,12,24,0,6,12,24,24,24,12,6,0,0,102,60,255,60,102,0,0,0,12,12,63,12,12,0,0,0,0,0,0,0,12,12,6,0,0,0,63,0,0,0,0,0,0,0,0,0,12,12,0,96,48,24,12,6,3,1,0,62,99,115,123,111,103,62,0,12,14,12,12,12,12,63,0,30,51,48,28,6,51,63,0,30,51,48,28,48,51,30,0,56,60,54,51,127,48,120,0,63,3,31,48,48,51,30,0,28,6,3,31,51,51,30,0,63,51,48,24,12,12,12,0,30,51,51,30,51,51,30,0,30,51,51,62,48,24,14,0,0,12,12,0,0,12,12,0,0,12,12,0,0,12,12,6,24,12,6,3,6,12,24,0,0,0,63,0,0,63,0,0,6,12,24,48,24,12,6,0,30,51,48,24,12,0,12,0,62,99,123,123,123,3,30,0,12,30,51,51,63,51,51,0,63,102,102,62,102,102,63,0,60,102,3,3,3,102,60,0,31,54,102,102,102,54,31,0,127,70,22,30,22,70,127,0,127,70,22,30,22,6,15,0,60,102,3,3,115,102,124,0,51,51,51,63,51,51,51,0,30,12,12,12,12,12,30,0,120,48,48,48,51,51,30,0,103,102,54,30,54,102,103,0,15,6,6,6,70,102,127,0,99,119,127,127,107,99,99,0,99,103,111,123,115,99,99,0,28,54,99,99,99,54,28,0,63,102,102,62,6,6,15,0,30,51,51,51,59,30,56,0,63,102,102,62,54,102,103,0,30,51,7,14,56,51,30,0,63,45,12,12,12,12,30,0,51,51,51,51,51,51,63,0,51,51,51,51,51,30,12,0,99,99,99,107,127,119,99,0,99,99,54,28,28,54,99,0,51,51,51,30,12,12,30,0,127,99,49,24,76,102,127,0,30,6,6,6,6,6,30,0,3,6,12,24,48,96,64,0,30,24,24,24,24,24,30,0,8,28,54,99,0,0,0,0,0,0,0,0,0,0,0,255,12,12,24,0,0,0,0,0,0,0,30,48,62,51,110,0,7,6,6,62,102,102,59,0,0,0,30,51,3,51,30,0,56,48,48,62,51,51,110,0,0,0,30,51,63,3,30,0,28,54,6,15,6,6,15,0,0,0,110,51,51,62,48,31,7,6,54,110,102,102,103,0,12,0,14,12,12,12,30,0,48,0,48,48,48,51,51,30,7,6,102,54,30,54,103,0,14,12,12,12,12,12,30,0,0,0,51,127,127,107,99,0,0,0,31,51,51,51,51,0,0,0,30,51,51,51,30,0,0,0,59,102,102,62,6,15,0,0,110,51,51,62,48,120,0,0,59,110,102,6,15,0,0,0,62,3,30,48,31,0,8,12,62,12,12,44,24,0,0,0,51,51,51,51,110,0,0,0,51,51,51,30,12,0,0,0,99,107,127,127,54,0,0,0,99,54,28,54,99,0,0,0,51,51,51,62,48,31,0,0,63,25,12,38,63,0,56,12,12,7,12,12,56,0,24,24,24,0,24,24,24,0,7,12,12,56,12,12,7,0,110,59,0,0,0,0,0,0,24,24,0,24,24,24,24,0,12,0,12,6,3,51,30,0,7,0,28,54,99,127,99,0,112,0,28,54,99,127,99,0,30,51,3,51,30,24,48,30,7,0,63,6,30,6,63,0,56,0,63,6,30,6,63,0,56,0,30,12,12,12,30,0,63,0,51,55,63,59,51,0,14,0,24,60,102,60,24,0,112,0,24,60,102,60,24,0,112,0,102,102,102,102,60,0,51,0,51,51,51,51,30,0,7,0,30,48,62,51,126,0,56,0,30,48,62,51,126,0,0,0,30,3,3,30,48,28,7,0,30,51,63,3,30,0,56,0,30,51,63,3,30,0,28,0,14,12,12,12,30,0,0,31,0,31,51,51,51,0,0,7,0,30,51,51,30,0,0,56,0,30,51,51,30,0,0,56,0,51,51,51,126,0,0,51,0,51,51,51,126,0,0,8,28,127,62,20,34,0,62,65,85,65,93,65,62,0,28,6,3,3,3,6,28,0,0,54,127,127,62,28,8,0,24,40,8,8,14,15,6,0,0,8,8,62,8,8,0,0,20,62,107,62,20,8,28,0,99,85,73,85,107,20,34,0};
static const KGlyph FONT_BLOQUE_GLYPHS[] = {{0x20,8,8,0},{0x21,8,8,8},{0x22,8,8,16},{0x23,8,8,24},{0x24,8,8,32},{0x25,8,8,40},{0x26,8,8,48},{0x27,8,8,56},{0x28,8,8,64},{0x29,8,8,72},{0x2A,8,8,80},{0x2B,8,8,88},{0x2C,8,8,96},{0x2D,8,8,104},{0x2E,8,8,112},{0x2F,8,8,120},{0x30,8,8,128},{0x31,8,8,136},{0x32,8,8,144},{0x33,8,8,152},{0x34,8,8,160},{0x35,8,8,168},{0x36,8,8,176},{0x37,8,8,184},{0x38,8,8,192},{0x39,8,8,200},{0x3A,8,8,208},{0x3B,8,8,216},{0x3C,8,8,224},{0x3D,8,8,232},{0x3E,8,8,240},{0x3F,8,8,248},{0x40,8,8,256},{0x41,8,8,264},{0x42,8,8,272},{0x43,8,8,280},{0x44,8,8,288},{0x45,8,8,296},{0x46,8,8,304},{0x47,8,8,312},{0x48,8,8,320},{0x49,8,8,328},{0x4A,8,8,336},{0x4B,8,8,344},{0x4C,8,8,352},{0x4D,8,8,360},{0x4E,8,8,368},{0x4F,8,8,376},{0x50,8,8,384},{0x51,8,8,392},{0x52,8,8,400},{0x53,8,8,408},{0x54,8,8,416},{0x55,8,8,424},{0x56,8,8,432},{0x57,8,8,440},{0x58,8,8,448},{0x59,8,8,456},{0x5A,8,8,464},{0x5B,8,8,472},{0x5C,8,8,480},{0x5D,8,8,488},{0x5E,8,8,496},{0x5F,8,8,504},{0x60,8,8,512},{0x61,8,8,520},{0x62,8,8,528},{0x63,8,8,536},{0x64,8,8,544},{0x65,8,8,552},{0x66,8,8,560},{0x67,8,8,568},{0x68,8,8,576},{0x69,8,8,584},{0x6A,8,8,592},{0x6B,8,8,600},{0x6C,8,8,608},{0x6D,8,8,616},{0x6E,8,8,624},{0x6F,8,8,632},{0x70,8,8,640},{0x71,8,8,648},{0x72,8,8,656},{0x73,8,8,664},{0x74,8,8,672},{0x75,8,8,680},{0x76,8,8,688},{0x77,8,8,696},{0x78,8,8,704},{0x79,8,8,712},{0x7A,8,8,720},{0x7B,8,8,728},{0x7C,8,8,736},{0x7D,8,8,744},{0x7E,8,8,752},{0xA1,8,8,760},{0xBF,8,8,768},{0xC0,8,8,776},{0xC1,8,8,784},{0xC7,8,8,792},{0xC8,8,8,800},{0xC9,8,8,808},{0xCD,8,8,816},{0xD1,8,8,824},{0xD2,8,8,832},{0xD3,8,8,840},{0xDA,8,8,848},{0xDC,8,8,856},{0xE0,8,8,864},{0xE1,8,8,872},{0xE7,8,8,880},{0xE8,8,8,888},{0xE9,8,8,896},{0xED,8,8,904},{0xF1,8,8,912},{0xF2,8,8,920},{0xF3,8,8,928},{0xFA,8,8,936},{0xFC,8,8,944},{0x2605,7,8,952},{0x263A,7,8,960},{0x263E,7,8,968},{0x2665,7,8,976},{0x266A,7,8,984},{0x2726,7,8,992},{0x273F,7,8,1000},{0x1F380,7,8,1008}};
static const uint8_t FONT_MINI_ROWS[] = {0,0,0,0,0,0,1,1,1,0,1,0,5,5,0,0,0,0,5,7,5,7,5,0,6,3,6,3,2,0,1,4,2,1,4,0,3,3,7,5,6,0,1,1,0,0,0,0,2,1,1,1,2,0,1,2,2,2,1,0,5,2,5,0,0,0,0,2,7,2,0,0,0,0,0,2,1,0,0,0,7,0,0,0,0,0,0,0,1,0,4,4,2,1,1,0,6,5,5,5,3,0,2,3,2,2,2,0,3,4,2,1,7,0,3,4,2,4,3,0,5,5,7,4,4,0,7,1,3,4,3,0,6,1,7,5,7,0,7,4,2,1,1,0,7,5,7,5,7,0,7,5,7,4,3,0,0,1,0,1,0,0,0,2,0,2,1,0,4,2,1,2,4,0,0,7,0,7,0,0,1,2,4,2,1,0,7,4,2,0,2,0,2,5,7,1,6,0,2,5,7,5,5,0,3,5,3,5,3,0,6,1,1,1,6,0,3,5,5,5,3,0,7,1,7,1,7,0,7,1,7,1,1,0,6,1,7,5,6,0,5,5,7,5,5,0,7,2,2,2,7,0,4,4,4,5,2,0,5,5,3,5,5,0,1,1,1,1,7,0,5,7,7,5,5,0,5,7,7,7,5,0,2,5,5,5,2,0,3,5,3,1,1,0,2,5,5,7,6,0,3,5,7,3,5,0,6,1,2,4,3,0,7,2,2,2,2,0,5,5,5,5,6,0,5,5,5,2,2,0,5,5,7,7,5,0,5,5,2,5,5,0,5,5,2,2,2,0,7,4,2,1,7,0,7,1,1,1,7,0,0,1,2,4,0,0,7,4,4,4,7,0,2,5,0,0,0,0,0,0,0,0,7,0,1,2,0,0,0,0,0,3,6,5,7,0,1,3,5,5,3,0,0,6,1,1,6,0,4,6,5,5,6,0,0,6,5,3,6,0,4,2,7,2,2,0,0,6,5,7,4,2,1,3,5,5,5,0,1,0,1,1,1,0,4,0,4,4,5,2,1,5,3,3,5,0,3,2,2,2,7,0,0,7,7,7,5,0,0,3,5,5,5,0,0,2,5,5,2,0,0,3,5,5,3,1,0,6,5,5,6,4,0,6,1,1,1,0,0,6,3,6,3,0,2,7,2,2,6,0,0,5,5,5,6,0,0,5,5,7,2,0,0,5,7,7,7,0,0,5,2,2,5,0,0,5,5,6,4,2,0,7,6,3,7,0,6,2,1,2,6,0,1,1,0,1,1,0,3,2,4,2,3,0,6,3,0,0,0,0,1,1,1,0,1,0,7,4,2,0,2,0,2,5,7,5,5,0,2,5,7,5,5,0,6,1,1,1,6,0,7,1,7,1,7,0,7,1,7,1,7,0,7,2,2,2,7,0,5,7,7,7,5,0,2,5,5,5,2,0,2,5,5,5,2,0,5,5,5,5,6,0,5,5,5,5,6,0,0,3,6,5,7,0,0,3,6,5,7,0,0,6,1,1,6,0,0,6,5,3,6,0,0,6,5,3,6,0,1,0,1,1,1,0,0,3,5,5,5,0,0,2,5,5,2,0,0,2,5,5,2,0,0,5,5,5,6,0,0,5,5,5,6,0,4,14,31,10,0,0,14,27,17,31,14,0,14,1,1,1,14,0,10,31,31,14,4,0,12,4,4,6,2,0,4,4,14,4,0,0,10,21,14,10,14,0,17,21,27,21,0,0};
static const KGlyph FONT_MINI_GLYPHS[] = {{0x20,1,2,0},{0x21,1,2,6},{0x22,3,4,12},{0x23,3,4,18},{0x24,3,4,24},{0x25,3,4,30},{0x26,3,4,36},{0x27,1,2,42},{0x28,2,3,48},{0x29,2,3,54},{0x2A,3,4,60},{0x2B,3,4,66},{0x2C,2,3,72},{0x2D,3,4,78},{0x2E,1,2,84},{0x2F,3,4,90},{0x30,3,4,96},{0x31,2,3,102},{0x32,3,4,108},{0x33,3,4,114},{0x34,3,4,120},{0x35,3,4,126},{0x36,3,4,132},{0x37,3,4,138},{0x38,3,4,144},{0x39,3,4,150},{0x3A,1,2,156},{0x3B,2,3,162},{0x3C,3,4,168},{0x3D,3,4,174},{0x3E,3,4,180},{0x3F,3,4,186},{0x40,3,4,192},{0x41,3,4,198},{0x42,3,4,204},{0x43,3,4,210},{0x44,3,4,216},{0x45,3,4,222},{0x46,3,4,228},{0x47,3,4,234},{0x48,3,4,240},{0x49,3,4,246},{0x4A,3,4,252},{0x4B,3,4,258},{0x4C,3,4,264},{0x4D,3,4,270},{0x4E,3,4,276},{0x4F,3,4,282},{0x50,3,4,288},{0x51,3,4,294},{0x52,3,4,300},{0x53,3,4,306},{0x54,3,4,312},{0x55,3,4,318},{0x56,3,4,324},{0x57,3,4,330},{0x58,3,4,336},{0x59,3,4,342},{0x5A,3,4,348},{0x5B,3,4,354},{0x5C,3,4,360},{0x5D,3,4,366},{0x5E,3,4,372},{0x5F,3,4,378},{0x60,2,3,384},{0x61,3,4,390},{0x62,3,4,396},{0x63,3,4,402},{0x64,3,4,408},{0x65,3,4,414},{0x66,3,4,420},{0x67,3,4,426},{0x68,3,4,432},{0x69,1,2,438},{0x6A,3,4,444},{0x6B,3,4,450},{0x6C,3,4,456},{0x6D,3,4,462},{0x6E,3,4,468},{0x6F,3,4,474},{0x70,3,4,480},{0x71,3,4,486},{0x72,3,4,492},{0x73,3,4,498},{0x74,3,4,504},{0x75,3,4,510},{0x76,3,4,516},{0x77,3,4,522},{0x78,3,4,528},{0x79,3,4,534},{0x7A,3,4,540},{0x7B,3,4,546},{0x7C,1,2,552},{0x7D,3,4,558},{0x7E,3,4,564},{0xA1,1,2,570},{0xBF,3,4,576},{0xC0,3,4,582},{0xC1,3,4,588},{0xC7,3,4,594},{0xC8,3,4,600},{0xC9,3,4,606},{0xCD,3,4,612},{0xD1,3,4,618},{0xD2,3,4,624},{0xD3,3,4,630},{0xDA,3,4,636},{0xDC,3,4,642},{0xE0,3,4,648},{0xE1,3,4,654},{0xE7,3,4,660},{0xE8,3,4,666},{0xE9,3,4,672},{0xED,1,2,678},{0xF1,3,4,684},{0xF2,3,4,690},{0xF3,3,4,696},{0xFA,3,4,702},{0xFC,3,4,708},{0x2605,5,6,714},{0x263A,5,6,720},{0x263E,5,6,726},{0x2665,5,6,732},{0x266A,5,6,738},{0x2726,5,6,744},{0x273F,5,6,750},{0x1F380,5,6,756}};
static const KFont KFONTS[] = {{"clasica",8,127,FONT_CLASICA_GLYPHS,FONT_CLASICA_ROWS},{"bloque",8,127,FONT_BLOQUE_GLYPHS,FONT_BLOQUE_ROWS},{"mini",6,127,FONT_MINI_GLYPHS,FONT_MINI_ROWS}};
static const uint8_t KFONT_COUNT = 3;

// ================= anim_meta.h =================
// GENERADO por tools/gen_anims.py — no editar

#include <stdint.h>
struct KAnimMeta { uint8_t frames; uint8_t seqLen; const uint8_t* seq; const uint16_t* dur; uint8_t blink; uint16_t blinkDur; uint8_t blinkHost; };
static const uint8_t ANIM_COMPUTER_SEQ[]={0,1,2,0,1,2,0,1,2,0,1,2,0,1,2};
static const uint16_t ANIM_COMPUTER_DUR[]={400,400,400,400,400,400,400,400,400,400,400,400,400,400,400};
static const KAnimMeta ANIM_COMPUTER_META={4,15,ANIM_COMPUTER_SEQ,ANIM_COMPUTER_DUR,3,140,2};
static const uint8_t ANIM_SEWING_SEQ[]={0,1,2,3,1,2,3,1,2,3,1,2,3,1,2};
static const uint16_t ANIM_SEWING_DUR[]={400,400,400,400,400,400,400,400,400,400,400,400,400,400,400};
static const KAnimMeta ANIM_SEWING_META={5,15,ANIM_SEWING_SEQ,ANIM_SEWING_DUR,4,140,2};

// ================= krle.h =================
// KIMG v1 (RGB565 + PackBits 16 bits) y CRC-32 — espejo exacto de webapp/js/core/krle.js

#include <stdint.h>
#include <stddef.h>

static inline uint32_t kb_crc32_update(uint32_t c, const uint8_t* p, size_t n) {
  static uint32_t T[256]; static bool init = false;
  if (!init) { for (uint32_t i = 0; i < 256; i++) { uint32_t x = i; for (int k = 0; k < 8; k++) x = (x & 1) ? 0xEDB88320u ^ (x >> 1) : x >> 1; T[i] = x; } init = true; }
  c = ~c; while (n--) c = T[(c ^ *p++) & 255] ^ (c >> 8); return ~c;
}
static inline uint32_t kb_crc32(const uint8_t* p, size_t n) { return kb_crc32_update(0, p, n); }

struct KimgInfo { uint16_t w, h; };
static inline bool kimg_header(const uint8_t* b, size_t n, KimgInfo& info) {
  if (n < 12 || b[0] != 'K' || b[1] != 'I' || b[2] != 'M' || b[3] != 'G' || b[4] != 1) return false;
  info.w = b[6] | (b[7] << 8); info.h = b[8] | (b[9] << 8); return info.w && info.h;
}
// Decodifica a un búfer de w*h píxeles. Devuelve false si el flujo está corrupto.
static inline bool kimg_decode(const uint8_t* b, size_t n, uint16_t* out, size_t outPixels) {
  KimgInfo info; if (!kimg_header(b, n, info) || (size_t)info.w * info.h != outPixels) return false;
  size_t p = 12, o = 0;
  while (o < outPixels) {
    if (p >= n) return false;
    uint8_t c = b[p++];
    if (c & 0x80) {
      if (p + 2 > n) return false;
      uint16_t v = b[p] | (b[p + 1] << 8); p += 2; size_t r = (c & 0x7F) + 1;
      if (o + r > outPixels) return false; while (r--) out[o++] = v;
    } else {
      size_t r = c + 1; if (p + 2 * r > n || o + r > outPixels) return false;
      while (r--) { out[o++] = b[p] | (b[p + 1] << 8); p += 2; }
    }
  }
  return true;
}

// ================= board.h =================
// LILYGO T-Display S3 (estándar, sin táctil) — pantalla ST7789 170×320 en bus paralelo de 8 bits.
// Pines oficiales de LILYGO; son los mismos que usa cualquier firmware de esta placa, incluido el tuyo.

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

// ================= textfx.h =================
// Motor de texto en bucle — espejo de webapp/js/core/textfx.js

#include <Arduino.h>
#include <vector>


struct Canvas565 {
  uint16_t* px; int w, h;
  void fill(uint16_t c) { for (int i = 0; i < w * h; i++) px[i] = c; }
  void rect(int x, int y, int rw, int rh, uint16_t c) {
    int x0 = max(0, x), y0 = max(0, y), x1 = min(w, x + rw), y1 = min(h, y + rh);
    for (int yy = y0; yy < y1; yy++) { uint16_t* p = px + yy * w; for (int xx = x0; xx < x1; xx++) p[xx] = c; }
  }
};

struct TextItem {
  String text; uint16_t fg = 0xFFFF, bg = 0xE213; uint8_t font = 0, size = 3; KEffect effect = FX_SCROLL;
  uint8_t speed = 5; uint32_t dur = 4000;
};
struct Placed { uint32_t cp; int16_t x, y; };

struct TextLayout {
  TextItem it; bool scroll = false; std::vector<uint32_t> cps; int tw = 0, y = 0;
  std::vector<Placed> placed; std::vector<uint16_t> rank; uint32_t total = 0;
};

uint16_t rgb565FromHex(const char* hex);
uint16_t lerp565(uint16_t a, uint16_t b, float k);
uint8_t fontIndex(const char* id);
void layoutItem(const TextItem& it, TextLayout& L);
void renderItem(Canvas565& fb, const TextLayout& L, uint32_t t);
int stringWidth(const char* utf8, uint8_t font, int s);
void drawString(Canvas565& fb, const char* utf8, uint8_t font, int x, int y, int s, uint16_t color);

class TextPlayer {
public:
  std::vector<TextLayout> layouts; bool loop = true; size_t idx = 0; uint32_t t0 = 0; bool started = false;
  void set(const std::vector<TextItem>& items, bool loopFlag);
  void restart() { started = false; idx = 0; }
  void render(Canvas565& fb, uint32_t now);
};

// ================= textfx.cpp =================
#include <math.h>

static const int MARGIN = 8;
static inline uint32_t scrollPxS(int L) { return 12 * L; }
static inline uint32_t typeCps(int L) { return 2 * L; }
static inline uint32_t lettersCps(int L) { return 3 * L; }
static inline uint32_t blinkPeriod(int L) { return max(600, 3200 - 260 * L); }
static inline uint32_t revealMs(int L) { return max(250, 1300 - 100 * L); }

uint16_t rgb565FromHex(const char* hex) {
  if (!hex) return 0; if (*hex == '#') hex++;
  uint32_t n = strtoul(hex, nullptr, 16);
  return (((n >> 16) & 0xF8) << 8) | (((n >> 8) & 0xFC) << 3) | ((n & 0xFF) >> 3);
}
uint16_t lerp565(uint16_t a, uint16_t b, float k) {
  int ar = (a >> 11) & 31, ag = (a >> 5) & 63, ab = a & 31, br = (b >> 11) & 31, bg = (b >> 5) & 63, bb = b & 31;
  int r = ar + (int)floorf((br - ar) * k + 0.5f), g = ag + (int)floorf((bg - ag) * k + 0.5f), bl = ab + (int)floorf((bb - ab) * k + 0.5f);
  return (r << 11) | (g << 5) | bl;
}
uint8_t fontIndex(const char* id) {
  for (uint8_t i = 0; i < KFONT_COUNT; i++) if (id && strcmp(KFONTS[i].id, id) == 0) return i;
  return 0;
}

static const KGlyph* findGlyph(const KFont& f, uint32_t cp) {
  int lo = 0, hi = f.count - 1;
  while (lo <= hi) { int m = (lo + hi) / 2; if (f.glyphs[m].cp == cp) return &f.glyphs[m]; if (f.glyphs[m].cp < cp) lo = m + 1; else hi = m - 1; }
  return cp == '?' ? &f.glyphs[0] : findGlyph(f, '?');
}
static int textWidth(const KFont& f, const std::vector<uint32_t>& cps, int s) { int w = 0; for (auto cp : cps) w += findGlyph(f, cp)->adv * s; return w; }
static void drawGlyph(Canvas565& fb, const KFont& f, uint32_t cp, int x, int y, int s, uint16_t c) {
  const KGlyph* g = findGlyph(f, cp);
  for (int r = 0; r < f.h; r++) { uint32_t bits = f.rows[g->off + r]; int cx = 0; while (bits) { if (bits & 1) fb.rect(x + cx * s, y + r * s, s, s, c); bits >>= 1; cx++; } }
}

static std::vector<uint32_t> utf8(const String& s) {
  std::vector<uint32_t> out; const uint8_t* p = (const uint8_t*)s.c_str();
  while (*p) {
    uint32_t c = *p++; int extra = 0;
    if (c >= 0xF0) { c &= 0x07; extra = 3; } else if (c >= 0xE0) { c &= 0x0F; extra = 2; } else if (c >= 0xC0) { c &= 0x1F; extra = 1; }
    while (extra-- && (*p & 0xC0) == 0x80) c = (c << 6) | (*p++ & 0x3F);
    if (c == '\r') continue; out.push_back(c);
  }
  return out;
}

static std::vector<std::vector<uint32_t>> wrap(const KFont& f, const std::vector<uint32_t>& cps, int s, int maxW) {
  std::vector<std::vector<uint32_t>> lines; std::vector<uint32_t> line, word;
  auto flushWord = [&]() {
    if (word.empty()) return;
    std::vector<uint32_t> cand = line; if (!cand.empty()) cand.push_back(32); cand.insert(cand.end(), word.begin(), word.end());
    if (textWidth(f, cand, s) <= maxW) line = cand;
    else {
      if (!line.empty()) { lines.push_back(line); line.clear(); }
      std::vector<uint32_t> piece;
      for (auto cp : word) {
        std::vector<uint32_t> t = piece; t.push_back(cp);
        if (!piece.empty() && textWidth(f, t, s) > maxW) { lines.push_back(piece); piece.clear(); }
        piece.push_back(cp);
      }
      line = piece;
    }
    word.clear();
  };
  for (auto cp : cps) {
    if (cp == 10) { flushWord(); lines.push_back(line); line.clear(); continue; }
    if (cp == 32) flushWord(); else word.push_back(cp);
  }
  flushWord(); if (!line.empty() || lines.empty()) lines.push_back(line);
  return lines;
}

void layoutItem(const TextItem& in, TextLayout& L) {
  L = TextLayout(); L.it = in; const KFont& f = KFONTS[in.font]; int s = in.size;
  auto cps = utf8(in.text);
  if (in.effect == FX_SCROLL) {
    L.scroll = true; for (auto& c : cps) if (c == 10) c = 32; L.cps = cps;
    L.tw = textWidth(f, cps, s); L.y = (KB_SCREEN_H - f.h * s) / 2;
    uint32_t pass = (uint32_t)ceil((KB_SCREEN_W + L.tw) * 1000.0 / scrollPxS(in.speed));
    L.total = max(in.dur, pass); return;
  }
  auto lines = wrap(f, cps, s, KB_SCREEN_W - 2 * MARGIN);
  int lineH = (f.h + 2) * s, blockH = (int)lines.size() * lineH - 2 * s, y0 = (int)floor((KB_SCREEN_H - blockH) / 2.0);
  for (size_t li = 0; li < lines.size(); li++) {
    int x = (int)floor((KB_SCREEN_W - textWidth(f, lines[li], s)) / 2.0), y = y0 + (int)li * lineH;
    for (auto cp : lines[li]) { L.placed.push_back({cp, (int16_t)x, (int16_t)y}); x += findGlyph(f, cp)->adv * s; }
  }
  size_t n = L.placed.size(); L.total = in.dur;
  if (in.effect == FX_TYPEWRITER) L.total = max(in.dur, (uint32_t)ceil(n * 1000.0 / typeCps(in.speed)) + 1500);
  if (in.effect == FX_LETTERS) L.total = max(in.dur, (uint32_t)ceil(n * 1000.0 / lettersCps(in.speed)) + 1500);
  std::vector<uint16_t> order(n); for (size_t i = 0; i < n; i++) order[i] = i;
  uint32_t x = (uint32_t)(n * 31 + 7);
  for (int i = (int)n - 1; i > 0; i--) { x = (x * 1103515245u + 12345u) & 0x7fffffffu; uint32_t j = x % (i + 1); std::swap(order[i], order[j]); }
  L.rank.assign(n, 0); for (size_t r = 0; r < n; r++) L.rank[order[r]] = r;
}

void renderItem(Canvas565& fb, const TextLayout& L, uint32_t t) {
  const TextItem& it = L.it; const KFont& f = KFONTS[it.font]; int s = it.size;
  fb.fill(it.bg);
  if (L.scroll) {
    uint32_t span = KB_SCREEN_W + L.tw; int off = (uint32_t)((uint64_t)t * scrollPxS(it.speed) / 1000) % span;
    int x = KB_SCREEN_W - off;
    for (auto cp : L.cps) { int adv = findGlyph(f, cp)->adv * s; if (x + adv > 0 && x < KB_SCREEN_W) drawGlyph(fb, f, cp, x, L.y, s, it.fg); x += adv; }
    return;
  }
  uint16_t color = it.fg; size_t visible = L.placed.size(); bool useRank = false;
  if (it.effect == FX_TYPEWRITER) visible = min(L.placed.size(), (size_t)((uint64_t)t * typeCps(it.speed) / 1000));
  if (it.effect == FX_LETTERS) { visible = (size_t)((uint64_t)t * lettersCps(it.speed) / 1000); useRank = true; }
  if (it.effect == FX_BLINK) {
    uint32_t P = blinkPeriod(it.speed); float ph = (float)(t % P) / P;
    color = lerp565(it.fg, it.bg, 0.85f * (1 - cosf(2 * PI * ph)) / 2);
  }
  for (size_t i = 0; i < L.placed.size(); i++)
    if (useRank ? L.rank[i] < visible : i < visible) drawGlyph(fb, f, L.placed[i].cp, L.placed[i].x, L.placed[i].y, s, color);
  if (it.effect == FX_TYPEWRITER && (t / 400) % 2 == 0) {
    int cx, cy;
    if (visible > 0) { auto& g = L.placed[visible - 1]; cx = g.x + findGlyph(f, g.cp)->adv * s; cy = g.y; }
    else if (!L.placed.empty()) { cx = L.placed[0].x; cy = L.placed[0].y; } else { cx = MARGIN; cy = (KB_SCREEN_H - f.h * s) / 2; }
    fb.rect(cx, cy + (f.h - 1) * s, max(2, 4 * s), s, it.fg);
  }
  if (it.effect == FX_ALTERNATE) {
    float p = min(1.0f, (float)t / revealMs(it.speed)); int open = (int)floorf(p * 16);
    if (open < 16) for (int sx = 0; sx < KB_SCREEN_W; sx += 16) fb.rect(sx + open, 0, 16 - open, KB_SCREEN_H, it.bg);
  }
}

void TextPlayer::set(const std::vector<TextItem>& items, bool loopFlag) {
  layouts.clear(); loop = loopFlag;
  if (items.empty()) { TextItem d; d.text = "KIMBAO.exe \xE2\x99\xA5"; d.effect = FX_STATIC; layouts.emplace_back(); layoutItem(d, layouts.back()); }
  for (auto& it : items) { layouts.emplace_back(); layoutItem(it, layouts.back()); }
  restart();
}
void TextPlayer::render(Canvas565& fb, uint32_t now) {
  if (!started) { t0 = now; started = true; }
  uint32_t t = now - t0;
  while (t >= layouts[idx].total && (loop || idx < layouts.size() - 1)) {
    t0 += layouts[idx].total; t -= layouts[idx].total; idx = (idx + 1) % layouts.size();
  }
  renderItem(fb, layouts[idx], t);
}

int stringWidth(const char* s, uint8_t font, int sz) { return textWidth(KFONTS[font], utf8(String(s)), sz); }
void drawString(Canvas565& fb, const char* s, uint8_t font, int x, int y, int sz, uint16_t color) {
  const KFont& f = KFONTS[font];
  for (auto cp : utf8(String(s))) { drawGlyph(fb, f, cp, x, y, sz, color); x += findGlyph(f, cp)->adv * sz; }
}

// ================= store.h =================
// Configuración persistente: NVS (Preferences) para ajustes, LittleFS para textos e imágenes.

#include <Arduino.h>
#include <ArduinoJson.h>
#include <vector>


#define FW_VERSION "1.0.0"
#define IDLE_KEEP 255

struct Config {
  uint8_t mode = MODE_WARDROBE;      // último modo elegido (se restaura al encender)
  uint8_t idleMode = IDLE_KEEP;      // modo al desconectarse el móvil (KEEP = no cambiar)
  uint8_t brightness = 200;          // 5..255
  uint16_t animSpeed = 100;          // % (25..300)
  uint8_t blinkMin = 5, blinkMax = 8; // segundos entre parpadeos
  uint16_t autoInterval = 30;        // s: 15, 30, 60, 300
  uint8_t autoMask = 0b1101;         // bits por modo: WARDROBE|TEXT|SEWING|COMPUTER (por defecto sin TEXT si no hay frases)
  uint8_t rotation = 1;              // 1 ó 3 (girar 180°)
  uint8_t colorMode = 0;             // 0 estándar · 1 ajuste LilyGO completo · 2 solo gamma LilyGO
  String outfitJson = "{}";          // ids de prendas aplicadas (para que la app recupere el estado)
  bool textLoop = true;
};

namespace Store {
  void begin();
  Config& cfg();
  void load();
  void markDirty();             // guarda en NVS tras 1,5 s sin cambios
  void saveNow();
  void tick();
  void factoryReset();
  // textos
  bool saveText(const char* json, size_t len);
  String loadTextJson();
  bool parseText(const char* json, size_t len, std::vector<TextItem>& items, bool& loop);
  // recursos
  bool saveResource(const char* name, const uint8_t* data, size_t len);
  bool readResource(const char* name, std::vector<uint8_t>& out);
  bool deleteResource(const char* name);
  bool hasResource(const char* name);
  void listResources(JsonArray arr);
  bool validName(const char* name);
  size_t fsUsed(); size_t fsTotal();
  void configToJson(JsonObject o);
  bool configFromJson(JsonObjectConst o);
  int modeFromName(const char* s);
}

// ================= store.cpp =================
#include <Preferences.h>
#include <LittleFS.h>

static Config C; static Preferences prefs; static bool dirty = false; static uint32_t dirtyAt = 0;

namespace Store {
Config& cfg() { return C; }

int modeFromName(const char* s) {
  if (!s) return -1;
  for (int i = 0; i < MODE_COUNT; i++) if (strcasecmp(s, KMODE_NAMES[i]) == 0) return i;
  return -1;
}

void configToJson(JsonObject o) {
  o["mode"] = KMODE_NAMES[C.mode];
  o["idleMode"] = C.idleMode == IDLE_KEEP ? "KEEP" : KMODE_NAMES[C.idleMode];
  o["brightness"] = C.brightness; o["animSpeed"] = C.animSpeed;
  o["blinkMin"] = C.blinkMin; o["blinkMax"] = C.blinkMax;
  o["autoInterval"] = C.autoInterval; o["rotation"] = C.rotation; o["textLoop"] = C.textLoop; o["colorMode"] = C.colorMode;
  JsonArray am = o["autoModes"].to<JsonArray>();
  for (int i = 0; i < MODE_AUTO; i++) if (C.autoMask & (1 << i)) am.add(KMODE_NAMES[i]);
  JsonDocument od; if (!deserializeJson(od, C.outfitJson)) o["outfit"] = od.as<JsonObjectConst>();
}

bool configFromJson(JsonObjectConst o) {
  bool ok = true;
  if (o["mode"].is<const char*>()) { int m = modeFromName(o["mode"]); if (m >= 0) C.mode = m; else ok = false; }
  if (o["idleMode"].is<const char*>()) { const char* s = o["idleMode"]; int m = modeFromName(s);
    if (strcasecmp(s, "KEEP") == 0) C.idleMode = IDLE_KEEP; else if (m >= 0) C.idleMode = m; else ok = false; }
  if (o["brightness"].is<int>()) C.brightness = constrain((int)o["brightness"], 5, 255);
  if (o["animSpeed"].is<int>()) C.animSpeed = constrain((int)o["animSpeed"], 25, 300);
  if (o["blinkMin"].is<int>()) C.blinkMin = constrain((int)o["blinkMin"], 1, 60);
  if (o["blinkMax"].is<int>()) C.blinkMax = constrain((int)o["blinkMax"], 1, 60);
  if (C.blinkMax < C.blinkMin) C.blinkMax = C.blinkMin;
  if (o["autoInterval"].is<int>()) { int v = o["autoInterval"]; C.autoInterval = (v == 15 || v == 30 || v == 60 || v == 300) ? v : C.autoInterval; if (!(v == 15 || v == 30 || v == 60 || v == 300)) ok = false; }
  if (o["rotation"].is<int>()) C.rotation = ((int)o["rotation"] == 3) ? 3 : 1;
  if (o["colorMode"].is<int>()) C.colorMode = constrain((int)o["colorMode"], 0, 2);
  if (o["textLoop"].is<bool>()) C.textLoop = o["textLoop"];
  if (o["autoModes"].is<JsonArrayConst>()) {
    uint8_t mask = 0; for (const char* s : o["autoModes"].as<JsonArrayConst>()) { int m = modeFromName(s); if (m >= 0 && m < MODE_AUTO) mask |= 1 << m; }
    if (mask) C.autoMask = mask; else ok = false;
  }
  if (o["outfit"].is<JsonObjectConst>()) { C.outfitJson = ""; serializeJson(o["outfit"], C.outfitJson); }
  markDirty();
  return ok;
}

void load() {
  String s = prefs.getString("cfg", "");
  if (s.length()) { JsonDocument d; if (!deserializeJson(d, s)) configFromJson(d.as<JsonObjectConst>()); }
  dirty = false;
}
void saveNow() {
  JsonDocument d; configToJson(d.to<JsonObject>()); String s; serializeJson(d, s);
  prefs.putString("cfg", s); dirty = false;
}
void markDirty() { dirty = true; dirtyAt = millis(); }
void tick() { if (dirty && millis() - dirtyAt > 1500) saveNow(); }

void begin() {
  prefs.begin("kimbao", false);
  if (!LittleFS.begin(true)) Serial.println("[fs] LittleFS no disponible");
  if (!LittleFS.exists("/res")) LittleFS.mkdir("/res");
  load();
}

void factoryReset() {
  prefs.clear(); C = Config();
  LittleFS.remove("/text.json");
  File dir = LittleFS.open("/res"); std::vector<String> names;
  if (dir) { for (File f = dir.openNextFile(); f; f = dir.openNextFile()) names.push_back(String("/res/") + f.name()); }
  for (auto& n : names) LittleFS.remove(n);
  saveNow();
}

static bool atomicWrite(const String& path, const uint8_t* data, size_t len) {
  String tmp = path + ".tmp";
  File f = LittleFS.open(tmp, "w"); if (!f) return false;
  size_t w = f.write(data, len); f.close();
  if (w != len) { LittleFS.remove(tmp); return false; }
  LittleFS.remove(path); return LittleFS.rename(tmp, path);
}

bool saveText(const char* json, size_t len) { return atomicWrite("/text.json", (const uint8_t*)json, len); }
String loadTextJson() { File f = LittleFS.open("/text.json", "r"); if (!f) return ""; String s = f.readString(); f.close(); return s; }

bool parseText(const char* json, size_t len, std::vector<TextItem>& items, bool& loop) {
  JsonDocument d; if (deserializeJson(d, json, len)) return false;
  JsonObjectConst o = d.as<JsonObjectConst>(); if (!o["items"].is<JsonArrayConst>()) return false;
  loop = o["loop"] | true; items.clear();
  for (JsonObjectConst j : o["items"].as<JsonArrayConst>()) {
    if (items.size() >= 32) break;
    TextItem t; t.text = (const char*)(j["text"] | "");
    if (t.text.length() > 400) t.text = t.text.substring(0, 400);
    t.fg = rgb565FromHex(j["fg"] | "#ffffff"); t.bg = rgb565FromHex(j["bg"] | "#e8409c");
    t.font = fontIndex(j["font"] | "clasica"); t.size = constrain((int)(j["size"] | 3), 1, 6);
    const char* fx = j["effect"] | "static"; t.effect = FX_STATIC;
    for (int k = 0; k < FX_COUNT; k++) if (strcmp(fx, KEFFECT_NAMES[k]) == 0) t.effect = (KEffect)k;
    t.speed = constrain((int)(j["speed"] | 5), 1, 10); t.dur = constrain((int)(j["dur"] | 3000), 500, 60000);
    items.push_back(t);
  }
  return true;
}

bool validName(const char* n) {
  size_t l = n ? strlen(n) : 0; if (l == 0 || l > 31) return false;
  for (size_t i = 0; i < l; i++) { char c = n[i]; if (!(isalnum((unsigned char)c) || c == '_' || c == '-' || c == '.')) return false; }
  return n[0] != '.';
}
bool saveResource(const char* name, const uint8_t* data, size_t len) { return validName(name) && atomicWrite(String("/res/") + name, data, len); }
bool readResource(const char* name, std::vector<uint8_t>& out) {
  File f = LittleFS.open(String("/res/") + name, "r"); if (!f) return false;
  out.resize(f.size()); size_t r = f.read(out.data(), out.size()); f.close(); return r == out.size();
}
bool hasResource(const char* name) { return validName(name) && LittleFS.exists(String("/res/") + name); }
bool deleteResource(const char* name) { return validName(name) && LittleFS.remove(String("/res/") + name); }
void listResources(JsonArray arr) {
  File dir = LittleFS.open("/res"); if (!dir) return;
  for (File f = dir.openNextFile(); f; f = dir.openNextFile()) { JsonObject o = arr.add<JsonObject>(); o["name"] = f.name(); o["size"] = f.size(); }
}
size_t fsUsed() { return LittleFS.usedBytes(); }
size_t fsTotal() { return LittleFS.totalBytes(); }
}

// ================= link.h =================
// Enlace BLE GATT (NimBLE): transporte fragmentado con ventana de confirmación y CRC-32.
// Ver docs/PROTOCOL.md

#include <Arduino.h>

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

// ================= link.cpp =================
#include <NimBLEDevice.h>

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

// ================= main.cpp =================
// KIMBAO.exe — firmware para LILYGO T-Display S3
// Modos: Armario, Texto en bucle, Costura, Ordenador y Automático. Funciona solo, con batería,
// sin Wi-Fi y sin el móvil: todo se guarda en NVS/LittleFS y se restaura al encender.
#include <Arduino.h>
#include <ArduinoJson.h>







#include <anim_sewing.h>     // animaciones originales comprimidas, dentro del firmware
#include <anim_computer.h>

#include "miniz.h"   // descompresor zlib de la ROM del ESP32-S3

SET_LOOP_TASK_STACK_SIZE(24 * 1024);   // margen para JSON, textos y BLE

// Descomprime zlib con el estado en el heap: tinfl_decompressor ocupa ~11 KB y en la pila del
// bucle (8 KB por defecto) reiniciaba la placa al instalar las animaciones.
static size_t inflateTo(void* out, size_t outLen, const uint8_t* in, size_t inLen) {
  tinfl_decompressor* d = (tinfl_decompressor*)malloc(sizeof(tinfl_decompressor));
  if (!d) d = (tinfl_decompressor*)ps_malloc(sizeof(tinfl_decompressor));
  if (!d) return (size_t)-1;
  tinfl_init(d);
  size_t inSz = inLen, outSz = outLen;
  tinfl_status st = tinfl_decompress(d, in, &inSz, (mz_uint8*)out, (mz_uint8*)out, &outSz,
                                     TINFL_FLAG_PARSE_ZLIB_HEADER | TINFL_FLAG_USING_NON_WRAPPING_OUTPUT_BUF);
  free(d);
  return st == TINFL_STATUS_DONE ? outSz : (size_t)-1;
}

static LGFX_TDisplayS3 lcd;
static const size_t PIX = KB_SCREEN_W * KB_SCREEN_H;
static uint16_t *fb, *shown;            // fotograma de trabajo y lo que hay en pantalla (PSRAM)
static Canvas565 canvas;
static TextPlayer text;

// ---------- presentación sin parpadeos: solo se envían las filas que cambian ----------
static void present(bool force = false);
static void present(bool force) {
  int y0 = -1, y1 = -1;
  for (int y = 0; y < KB_SCREEN_H; y++) {
    if (force || memcmp(fb + y * KB_SCREEN_W, shown + y * KB_SCREEN_W, KB_SCREEN_W * 2)) { if (y0 < 0) y0 = y; y1 = y; }
  }
  if (y0 < 0) return;
  lcd.pushImage(0, y0, KB_SCREEN_W, y1 - y0 + 1, (const lgfx::rgb565_t*)(fb + y0 * KB_SCREEN_W));
  memcpy(shown + y0 * KB_SCREEN_W, fb + y0 * KB_SCREEN_W, (y1 - y0 + 1) * KB_SCREEN_W * 2);
}

// ---------- animaciones originales (fotogramas únicos copiados a PSRAM la primera vez) ----------
// Las animaciones originales se instalan desde la web app (recurso anim_<id>.z, zlib) y se
// descomprimen a PSRAM la primera vez que se muestran. Así el firmware es solo texto.
struct Anim {
  const KAnimMeta* meta; const uint8_t* z; size_t zLen; uint16_t* frames = nullptr;
  uint8_t pos = 0; bool inBlink = false, afterBlink = false; uint32_t frameAt = 0, frameDur = 0, nextBlink = 0;
  size_t bytes() const { return (size_t)meta->frames * PIX * 2; }
  bool load() {   // se descomprime a PSRAM la primera vez que se muestra
    if (frames) return true;
    frames = (uint16_t*)ps_malloc(bytes()); if (!frames) return false;
    if (inflateTo(frames, bytes(), z, zLen) != bytes()) { free(frames); frames = nullptr; return false; }
    return true;
  }
  uint16_t* frame(uint8_t i) { return frames + (size_t)i * PIX; }
};
static Anim animComputer{&ANIM_COMPUTER_META, ANIM_COMPUTER_Z, ANIM_COMPUTER_Z_LEN}, animSewing{&ANIM_SEWING_META, ANIM_SEWING_Z, ANIM_SEWING_Z_LEN};

// Pantalla propia (sin recursos): ventana XP rosa con un mensaje, con las fuentes pixel compartidas
static const char* noticeL1 = nullptr; static const char* noticeL2 = nullptr;
static void notice(const char* l1, const char* l2) {
  noticeL1 = l1; noticeL2 = l2;
  const uint16_t pink = rgb565FromHex("#f9cce9"), title = rgb565FromHex("#d82b91"), hi = rgb565FromHex("#f06cb8"),
                 border = rgb565FromHex("#e34a9f"), panel = rgb565FromHex("#fff0f8"), ink = rgb565FromHex("#81205d");
  canvas.fill(pink);
  canvas.rect(0, 0, KB_SCREEN_W, 16, title); canvas.rect(0, 0, KB_SCREEN_W, 2, hi);
  drawString(canvas, "\xE2\x99\xA5 KIMBAO.exe", 0, 6, 4, 1, 0xFFFF);
  canvas.rect(20, 40, 280, 100, border); canvas.rect(21, 41, 278, 98, panel);
  drawString(canvas, l1, 0, (KB_SCREEN_W - stringWidth(l1, 0, 2)) / 2, 62, 2, ink);
  drawString(canvas, l2, 0, (KB_SCREEN_W - stringWidth(l2, 0, 1)) / 2, 100, 1, ink);
  const char* bt = Link::connected() ? "Bluetooth: conectada a la app \xE2\x99\xA5" : "Bluetooth: esperando a la app (KIMBAO.exe)";
  drawString(canvas, bt, 0, (KB_SCREEN_W - stringWidth(bt, 0, 1)) / 2, 122, 1, border);
  present();
}

static uint32_t randBlink() { auto& c = Store::cfg(); return 1000UL * c.blinkMin + random(0, 1000UL * (c.blinkMax - c.blinkMin) + 1); }
static uint32_t scaled(uint32_t ms) { return max<uint32_t>(20, ms * 100 / Store::cfg().animSpeed); }

static void animStart(Anim& a, uint32_t now) {
  noticeL1 = nullptr;
  a.pos = 0; a.inBlink = a.afterBlink = false; a.frameAt = now; a.frameDur = scaled(a.meta->dur[0]); a.nextBlink = now + randBlink();
  memcpy(fb, a.frame(a.meta->seq[0]), PIX * 2); present();
}
static void animTick(Anim& a, uint32_t now) {
  if (now - a.frameAt < a.frameDur) return;
  a.frameAt = now; uint8_t show;
  const KAnimMeta* m = a.meta;
  if (a.inBlink) { a.inBlink = false; a.afterBlink = true; show = m->blinkHost; a.frameDur = scaled(m->dur[a.pos]); }
  else if (!a.afterBlink && m->seq[a.pos] == m->blinkHost && (int32_t)(now - a.nextBlink) >= 0) {
    a.inBlink = true; a.nextBlink = now + randBlink(); show = m->blink; a.frameDur = scaled(m->blinkDur);   // parpadeo
  } else {
    a.afterBlink = false; a.pos = (a.pos + 1) % m->seqLen; show = m->seq[a.pos]; a.frameDur = scaled(m->dur[a.pos]);
  }
  memcpy(fb, a.frame(show), PIX * 2); present();
}

// ---------- armario ----------
static bool wardrobeDirty = true;
static void showWardrobe() {
  std::vector<uint8_t> img;
  bool ok = Store::readResource("wardrobe.kimg", img) && kimg_decode(img.data(), img.size(), fb, PIX);
  wardrobeDirty = false;
  if (ok) noticeL1 = nullptr;
  if (!ok) { notice("Mi armario", "Conecta la app y pulsa Aplicar look"); return; }
  present();
}

// ---------- texto ----------
static void reloadText() {
  String j = Store::loadTextJson(); std::vector<TextItem> items; bool loop = Store::cfg().textLoop;
  if (j.length()) Store::parseText(j.c_str(), j.length(), items, loop);
  text.set(items, loop);
}

// ---------- motor de modos ----------
static uint8_t active = 255;        // modo mostrado ahora mismo (en AUTO, el sub-modo)
static uint32_t autoAt = 0; static uint8_t autoIdx = 0;
static void enter(uint8_t m, uint32_t now) {
  active = m;
  switch (m) {
    case MODE_WARDROBE: showWardrobe(); break;
    case MODE_TEXT: noticeL1 = nullptr; text.restart(); break;
    case MODE_SEWING: if (animSewing.load()) animStart(animSewing, now); else notice("Costura", "No hay memoria para la animacion"); break;
    case MODE_COMPUTER: if (animComputer.load()) animStart(animComputer, now); else notice("Ordenador", "No hay memoria para la animacion"); break;
  }
}
static uint8_t nextAuto(uint8_t from) {
  uint8_t mask = Store::cfg().autoMask;
  for (int k = 1; k <= MODE_AUTO; k++) { uint8_t m = (from + k) % MODE_AUTO; if (mask & (1 << m)) return m; }
  return MODE_WARDROBE;
}
static void applyMode(uint32_t now) {
  auto& c = Store::cfg();
  if (c.mode == MODE_AUTO) { autoIdx = nextAuto(MODE_AUTO - 1); autoAt = now; enter(autoIdx, now); }
  else enter(c.mode, now);
}
static void modeTick(uint32_t now) {
  auto& c = Store::cfg();
  if (c.mode == MODE_AUTO && now - autoAt >= 1000UL * c.autoInterval) { autoAt = now; autoIdx = nextAuto(autoIdx); enter(autoIdx, now); }
  switch (active) {
    case MODE_WARDROBE: if (wardrobeDirty) showWardrobe(); break;
    case MODE_TEXT: { static uint32_t last = 0; if (now - last >= 33) { last = now; text.render(canvas, now); present(); } break; }
    case MODE_SEWING: if (animSewing.frames) animTick(animSewing, now); break;
    case MODE_COMPUTER: if (animComputer.frames) animTick(animComputer, now); break;
  }
}

// ---------- estado ----------
static int batteryMv() { return analogReadMilliVolts(PIN_BAT_VOLT) * 2; }
static String statusJson() {
  JsonDocument d; JsonObject o = d.to<JsonObject>();
  o["fw"] = FW_VERSION; o["proto"] = KB_PROTO_VERSION; o["name"] = KB_DEVICE_NAME;
  o["showing"] = active < MODE_COUNT ? KMODE_NAMES[active] : "BOOT";
  Store::configToJson(o["config"].to<JsonObject>());
  o["battery_mV"] = batteryMv(); o["uptime_s"] = millis() / 1000; o["mtu"] = Link::mtu();
  o["fsUsed"] = Store::fsUsed(); o["fsTotal"] = Store::fsTotal(); o["psramFree"] = ESP.getFreePsram();
  o["hasWardrobe"] = Store::hasResource("wardrobe.kimg");
  JsonObject r = o["resources"].to<JsonObject>();
  r["wardrobe.kimg"] = Store::hasResource("wardrobe.kimg"); r["anim_sewing.z"] = true; r["anim_computer.z"] = true;   // van dentro del firmware
  o["textItems"] = (int)(text.layouts.size());
  String s; serializeJson(d, s); return s;
}

// ---------- comandos ----------
static void handle(InMessage& m) {
  Serial.printf("[kimbao] mensaje %u tipo %u %s (%u bytes) · heap %u · PSRAM %u\n", m.id, m.kind, m.name, (unsigned)m.len, (unsigned)ESP.getFreeHeap(), (unsigned)ESP.getFreePsram());
  uint32_t now = millis(); uint8_t st = ST_OK; String reply;
  auto& c = Store::cfg();
  if (m.kind == KIND_RESOURCE) {
    if (!Store::validName(m.name)) st = ST_BAD_ARGS;
    else {
      size_t L = strlen(m.name); KimgInfo info;
      bool isKimg = L > 5 && strcmp(m.name + L - 5, ".kimg") == 0;
      if (isKimg && (!kimg_header(m.data, m.len, info) || info.w != KB_SCREEN_W || info.h != KB_SCREEN_H || !kimg_decode(m.data, m.len, fb, PIX))) {
        st = ST_BAD_ARGS; memcpy(fb, shown, PIX * 2);
      } else if (!Store::saveResource(m.name, m.data, m.len)) st = ST_FS_ERROR;
      else {
        if (isKimg) memcpy(fb, shown, PIX * 2);
        if (strcmp(m.name, "wardrobe.kimg") == 0) wardrobeDirty = true;
        reply = String("{\"stored\":\"") + m.name + "\",\"bytes\":" + m.len + "}";
      }
    }
    Link::finish(m, st, reply); free(m.data); return;
  }
  JsonDocument d;
  if (deserializeJson(d, (const char*)m.data, m.len)) { Link::finish(m, ST_BAD_JSON, ""); free(m.data); return; }
  JsonObjectConst o = d.as<JsonObjectConst>(); const char* cmd = o["cmd"] | "";
  bool remode = false;
  if (!strcmp(cmd, "HELLO") || !strcmp(cmd, "PING") || !strcmp(cmd, "GET_STATUS")) reply = statusJson();
  else if (!strcmp(cmd, "GET_TEXT")) { reply = Store::loadTextJson(); if (!reply.length()) reply = "{\"loop\":true,\"items\":[]}"; }
  else if (!strcmp(cmd, "SET_MODE")) { int md = Store::modeFromName(o["mode"] | ""); if (md < 0) st = ST_BAD_ARGS; else { c.mode = md; Store::markDirty(); remode = true; } }
  else if (!strcmp(cmd, "SET_OUTFIT")) {
    if (!o["outfit"].is<JsonObjectConst>()) st = ST_BAD_ARGS;
    else { c.outfitJson = ""; serializeJson(o["outfit"], c.outfitJson); Store::markDirty(); wardrobeDirty = true;
      if (o["show"] | false) { c.mode = MODE_WARDROBE; remode = true; } }
  }
  else if (!strcmp(cmd, "SET_TEXT")) {
    std::vector<TextItem> items; bool loop = true; String js; serializeJson(o["playlist"], js);
    if (!o["playlist"].is<JsonObjectConst>() || !Store::parseText(js.c_str(), js.length(), items, loop)) st = ST_BAD_ARGS;
    else if (!Store::saveText(js.c_str(), js.length())) st = ST_FS_ERROR;
    else { c.textLoop = loop; Store::markDirty(); text.set(items, loop); if (o["show"] | false) { c.mode = MODE_TEXT; remode = true; } }
  }
  else if (!strcmp(cmd, "SET_TEXT_COLOR") || !strcmp(cmd, "SET_BACKGROUND_COLOR") || !strcmp(cmd, "SET_TEXT_SPEED")) {
    String j = Store::loadTextJson(); JsonDocument td;
    if (!j.length() || deserializeJson(td, j) || !td["items"].is<JsonArray>()) st = ST_BAD_ARGS;
    else {
      for (JsonObject it : td["items"].as<JsonArray>()) {
        if (!strcmp(cmd, "SET_TEXT_COLOR")) it["fg"] = o["color"] | "#ffffff";
        else if (!strcmp(cmd, "SET_BACKGROUND_COLOR")) it["bg"] = o["color"] | "#000000";
        else it["speed"] = constrain((int)(o["speed"] | 5), 1, 10);
      }
      String out; serializeJson(td, out); Store::saveText(out.c_str(), out.length()); reloadText();
    }
  }
  else if (!strcmp(cmd, "SET_ANIMATION_SPEED")) { c.animSpeed = constrain((int)(o["percent"] | 100), 25, 300); Store::markDirty(); }
  else if (!strcmp(cmd, "SET_BRIGHTNESS")) { c.brightness = constrain((int)(o["value"] | 200), 5, 255); lcd.setBrightness(c.brightness); Store::markDirty(); }
  else if (!strcmp(cmd, "SET_SETTINGS")) {
    uint8_t prevMode = c.mode, prevRot = c.rotation, prevColor = c.colorMode;
    if (!o["settings"].is<JsonObjectConst>() || !Store::configFromJson(o["settings"])) st = ST_BAD_ARGS;
    lcd.setBrightness(c.brightness);
    if (c.colorMode != prevColor) {   // reinicia el panel con el ajuste elegido y redibuja
      lcd.init(); applyLilygoPanelTuning(lcd, c.colorMode); lcd.setRotation(c.rotation); lcd.setBrightness(c.brightness); present(true);
      Serial.printf("[kimbao] color de pantalla %u\n", c.colorMode);
    } else if (c.rotation != prevRot) { lcd.setRotation(c.rotation); present(true); }
    if (c.mode != prevMode) remode = true;
    if (o["settings"]["textLoop"].is<bool>()) reloadText();
  }
  else if (!strcmp(cmd, "SAVE_CONFIG")) Store::saveNow();
  else if (!strcmp(cmd, "RESET_CONFIG")) {
    Store::factoryReset(); lcd.setBrightness(Store::cfg().brightness); lcd.setRotation(Store::cfg().rotation); reloadText(); wardrobeDirty = true; remode = true;
  }
  else if (!strcmp(cmd, "LIST_RES")) { JsonDocument r; Store::listResources(r["files"].to<JsonArray>()); serializeJson(r, reply); }
  else if (!strcmp(cmd, "DELETE_RES")) { if (!Store::deleteResource(o["name"] | "")) st = ST_FS_ERROR; else wardrobeDirty = true; }
  else st = ST_UNKNOWN_CMD;
  if (remode) applyMode(now);
  if (st == ST_OK && !reply.length() && strcmp(cmd, "GET_TEXT")) reply = statusJson();   // toda respuesta OK lleva el estado real
  Link::finish(m, st, reply);
  free(m.data);
}

// ---------- botones (sin móvil): GPIO14 = siguiente modo, BOOT = brillo ----------
static void buttons(uint32_t now) {
  static bool p14 = true, p0 = true; static uint32_t t14 = 0, t0 = 0;
  bool b14 = digitalRead(PIN_BUTTON_2), b0 = digitalRead(PIN_BUTTON_1);
  auto& c = Store::cfg();
  if (!b14 && p14 && now - t14 > 250) { t14 = now; c.mode = (c.mode + 1) % MODE_COUNT; Store::markDirty(); applyMode(now); Link::event(statusJson()); }
  if (!b0 && p0 && now - t0 > 250) { t0 = now; static const uint8_t lv[] = {40, 100, 170, 255}; int i = 0; while (i < 4 && lv[i] <= c.brightness) i++; c.brightness = lv[i % 4]; lcd.setBrightness(c.brightness); Store::markDirty(); Link::event(statusJson()); }
  p14 = b14; p0 = b0;
}

void setup() {
  pinMode(PIN_POWER_ON, OUTPUT); digitalWrite(PIN_POWER_ON, HIGH);   // alimentación de la pantalla con batería
  pinMode(PIN_BUTTON_1, INPUT_PULLUP); pinMode(PIN_BUTTON_2, INPUT_PULLUP);
  Serial.begin(115200);
  Serial.printf("[kimbao] arranque fw %s · PSRAM %u bytes libres\n", FW_VERSION, (unsigned)ESP.getFreePsram());
  fb = (uint16_t*)ps_malloc(PIX * 2); shown = (uint16_t*)ps_malloc(PIX * 2);
  if (!fb || !shown) {   // sin PSRAM no hay búferes: avisar en pantalla en vez de colgarse
    Serial.println("[kimbao] ERROR: no hay PSRAM. Compila con board lilygo-t-display-s3 y memory_type qio_opi");
    lcd.init(); lcd.setRotation(1); lcd.setBrightness(200); lcd.fillScreen(0xF81F);
    lcd.setTextColor(0xFFFF); lcd.setTextSize(2); lcd.setCursor(10, 60); lcd.print("KIMBAO.exe: falta PSRAM");
    lcd.setTextSize(1); lcd.setCursor(10, 95); lcd.print("Activa PSRAM OPI (qio_opi) al compilar");
    while (true) delay(1000);
  }
  canvas = {fb, KB_SCREEN_W, KB_SCREEN_H};
  Store::begin();
  Store::deleteResource("anim_sewing.z"); Store::deleteResource("anim_computer.z");   // ya van en el firmware: libera memoria
  Serial.printf("[kimbao] LittleFS %u/%u bytes · modo guardado %s\n", (unsigned)Store::fsUsed(), (unsigned)Store::fsTotal(), KMODE_NAMES[Store::cfg().mode % MODE_COUNT]);
  lcd.init(); applyLilygoPanelTuning(lcd, Store::cfg().colorMode); lcd.setRotation(Store::cfg().rotation); lcd.setBrightness(Store::cfg().brightness);
  memset(shown, 0, PIX * 2);
  notice("\xC2\xA1Hola!", "Cargando...");   // primera imagen inmediata (nunca pantalla negra)
  randomSeed(esp_random());
  reloadText();
  Serial.println("[kimbao] textos cargados");
  Link::begin();                       // Bluetooth antes que nada pesado: la placa siempre se puede encontrar
  Serial.println("[kimbao] Bluetooth anunciando KIMBAO.exe");
  applyMode(millis());                 // último modo guardado
  Serial.printf("[kimbao] mostrando %s\n", active < MODE_COUNT ? KMODE_NAMES[active] : "?");
}

void loop() {
  uint32_t now = millis();
  InMessage m; if (Link::poll(m)) handle(m);
  bool disc = Link::justDisconnected();
  if (disc && noticeL1) notice(noticeL1, noticeL2);
  if (disc) {
    auto& c = Store::cfg();
    if (c.idleMode != IDLE_KEEP && c.idleMode != c.mode) { c.mode = c.idleMode; Store::markDirty(); applyMode(now); }
  }
  if (Link::justConnected() && noticeL1) notice(noticeL1, noticeL2);
  buttons(now);
  modeTick(now);
  Store::tick();
  delay(1);
}
