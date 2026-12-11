"""shared/protocol.json -> firmware/src/protocol_gen.h + webapp/js/protocol_gen.js"""
import json, os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p=json.load(open(f'{R}/shared/protocol.json'))
js='// GENERADO por tools/gen_protocol.py desde shared/protocol.json — no editar\nexport const PROTO='+json.dumps(p,indent=1)+';\n'
open(f'{R}/webapp/js/protocol_gen.js','w').write(js)
L=['// GENERADO por tools/gen_protocol.py desde shared/protocol.json — no editar','#pragma once',
 f'#define KB_DEVICE_NAME "{p["name"]}"', f'#define KB_PROTO_VERSION {p["protocol_version"]}',
 f'#define KB_SERVICE_UUID "{p["service_uuid"]}"', f'#define KB_RX_UUID "{p["rx_uuid"]}"', f'#define KB_TX_UUID "{p["tx_uuid"]}"',
 f'#define KB_MAX_MESSAGE {p["max_message"]}', f'#define KB_WINDOW {p["window"]}',
 f'#define KB_SCREEN_W {p["screen"]["w"]}', f'#define KB_SCREEN_H {p["screen"]["h"]}']
L+= [f'#define OP_{k} {v}' for k,v in p['ops'].items()]
L+= [f'#define KIND_{k} {v}' for k,v in p['kinds'].items()]
L+= [f'#define ST_{k} {v}' for k,v in p['status'].items()]
L.append('enum KMode : uint8_t { '+', '.join(f'MODE_{m}={i}' for i,m in enumerate(p['modes']))+', MODE_COUNT };')
L.append('static const char* const KMODE_NAMES[] = {'+','.join(f'"{m}"' for m in p['modes'])+'};')
L.append('enum KEffect : uint8_t { '+', '.join(f'FX_{e.upper()}={i}' for i,e in enumerate(p['effects']))+', FX_COUNT };')
L.append('static const char* const KEFFECT_NAMES[] = {'+','.join(f'"{e}"' for e in p['effects'])+'};')
L.insert(2,'#include <stdint.h>'); open(f'{R}/firmware/src/protocol_gen.h','w').write('\n'.join(L)+'\n')
print('ok')
