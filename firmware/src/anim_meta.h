// GENERADO por tools/gen_anims.py — no editar
#pragma once
#include <stdint.h>
struct KAnimMeta { uint8_t frames; uint8_t seqLen; const uint8_t* seq; const uint16_t* dur; uint8_t blink; uint16_t blinkDur; uint8_t blinkHost; };
static const uint8_t ANIM_COMPUTER_SEQ[]={0,1,2,0,1,2,0,1,2,0,1,2,0,1,2};
static const uint16_t ANIM_COMPUTER_DUR[]={400,400,400,400,400,400,400,400,400,400,400,400,400,400,400};
static const KAnimMeta ANIM_COMPUTER_META={4,15,ANIM_COMPUTER_SEQ,ANIM_COMPUTER_DUR,3,140,2};
static const uint8_t ANIM_SEWING_SEQ[]={0,1,2,3,1,2,3,1,2,3,1,2,3,1,2};
static const uint16_t ANIM_SEWING_DUR[]={400,400,400,400,400,400,400,400,400,400,400,400,400,400,400};
static const KAnimMeta ANIM_SEWING_META={5,15,ANIM_SEWING_SEQ,ANIM_SEWING_DUR,4,140,2};
