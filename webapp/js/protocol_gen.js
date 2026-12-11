// GENERADO por tools/gen_protocol.py desde shared/protocol.json — no editar
export const PROTO={
 "name": "KIMBAO.exe",
 "protocol_version": 1,
 "service_uuid": "4b494d42-414f-2e65-7865-000000000001",
 "rx_uuid": "4b494d42-414f-2e65-7865-000000000002",
 "tx_uuid": "4b494d42-414f-2e65-7865-000000000003",
 "screen": {
  "w": 320,
  "h": 170
 },
 "ops": {
  "BEGIN": 1,
  "DATA": 2,
  "END": 3,
  "ABORT": 4,
  "READY": 129,
  "PROGRESS": 130,
  "RESULT": 131,
  "REPLY": 132,
  "EVENT": 133
 },
 "kinds": {
  "COMMAND": 1,
  "RESOURCE": 2
 },
 "status": {
  "OK": 0,
  "CRC_MISMATCH": 1,
  "BAD_LENGTH": 2,
  "UNKNOWN_CMD": 3,
  "BAD_JSON": 4,
  "FS_ERROR": 5,
  "BUSY": 6,
  "OUT_OF_ORDER": 7,
  "TOO_LARGE": 8,
  "BAD_ARGS": 9,
  "NO_MEMORY": 10
 },
 "max_message": 614400,
 "window": 4096,
 "modes": [
  "WARDROBE",
  "TEXT",
  "SEWING",
  "COMPUTER",
  "AUTO"
 ],
 "effects": [
  "static",
  "scroll",
  "typewriter",
  "letters",
  "blink",
  "alternate"
 ],
 "auto_intervals": [
  15,
  30,
  60,
  300
 ]
};
