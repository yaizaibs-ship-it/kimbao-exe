// GENERADO por tools/gen_protocol.py desde shared/protocol.json — no editar
#pragma once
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
