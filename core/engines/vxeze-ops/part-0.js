'use strict';

// Auto-translated from out/vxeze-decoded.lua lines 2626..2628.
// Opcode: 70  name: _IlIlIIIIII163135

module.exports = {
  70: {
    name: '_IlIlIIIIII163135',
    fn(ctx) {
      if (ctx.truthy(ctx.reg[ctx.ins.A])) {
        return { jump: ctx.ins.jump };
      }
      return undefined;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2629..2636.
  // Opcode: 55  name: llIIlIl1IlI1ll1IIll817843
  55: {
    name: 'llIIlIl1IlI1ll1IIll817843',
    fn(ctx) {
      ctx.reg[ctx.ins.A] =
        ctx.reg[ctx.ins.B] + ctx.reg[ctx.ins.C];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2637..2654.
  // Opcode: 10  name: jOIIOlljIIj572618
  10: {
    name: 'jOIIOlljIIj572618',
    fn(ctx) {
      const first = ctx.ins.B;
      const last = ctx.ins.C;
      const [ok, value] = ctx.pcall(() =>
        ctx.tableConcat(ctx.slice(first, last), '')
      );
      let result = value;

      if (!ok) {
        result = ctx.reg[first];
        for (let index = first + 1; index <= last; index++) {
          result = ctx.concat(result, ctx.reg[index]);
        }
      }

      ctx.reg[ctx.ins.A] = result;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2655..2668.
  // Opcode: 8  name: _IIIllllOo0lI258174
  8: {
    name: '_IIIllllOo0lI258174',
    fn(ctx) {
      for (const [key, upvalue] of ctx.pairs(ctx.openUpvalues)) {
        if (upvalue.index >= ctx.ins.A) {
          upvalue.value = upvalue.store[upvalue.index];
          upvalue.store = upvalue;
          upvalue.index = 'value';
          ctx.openUpvalues[key] = null;
        }
      }
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2669..2680.
  // Opcode: 40  name: _olOili______0__oO0_523587
  40: {
    name: '_olOili______0__oO0_523587',
    fn(ctx) {
      const first = ctx.reg[ctx.ins.B];
      ctx.reg[ctx.ins.A] = ctx.truthy(first)
        ? first
        : ctx.luOr(ctx.reg[ctx.ins.C], false);
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2681..2690.
  // Opcode: 25  name: _lj1j_____li_l481454
  25: {
    name: '_lj1j_____li_l481454',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.ins.K - ctx.reg[ctx.ins.C];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2691..2693.
  // Opcode: 35  name: o__0___o0o925240
  35: {
    name: 'o__0___o0o925240',
    fn(ctx) {
      return undefined;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2694..2700.
  // Opcode: 50  name: _llIlllilIlliIlII992568
  50: {
    name: '_llIlllilIlliIlII992568',
    fn(ctx) {
      // `_Ybne` is the closure's upvalue array; the operand id is 0-based.
      const upvalue = ctx.upvalues[ctx.ins.B + 1];
      ctx.reg[ctx.ins.A] = upvalue.store[upvalue.index];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2701..2703.
  // Opcode: 18  name: j_lI___lI_lIII______lIll__IllI202002
  18: {
    name: 'j_lI___lI_lIII______lIll__IllI202002',
    fn(ctx) {
      ctx.reg[ctx.ins.A] =
        ctx.reg[ctx.ins.B] * ctx.reg[ctx.ins.C];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2704..2709.
  // Opcode: 3  name: _II0IIIO1ll806779
  3: {
    name: '_II0IIIO1ll806779',
    fn(ctx) {
      const value = ctx.reg[ctx.ins.A];
      const valueType = ctx.type(value);
      // `_YbXj(x)` is `type(x) == "function"`, so the guard rejects anything
      // that is not callable.
      if (valueType !== 'function') {
        ctx.error(ctx.concat('attempt to iterate over a ', valueType, ' value'));
      }
      return { jump: ctx.ins.jump };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2710..2719.
  // Opcode: 5  name: _oOIIllollI1I0130790
  5: {
    name: '_oOIIllollI1I0130790',
    fn(ctx) {
      const flag = ctx.ins.flag;
      const isNil = ctx.reg[ctx.ins.A] == null;
      if (isNil !== flag) {
        return { jump: ctx.ins.jump };
      }
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2720..2721.
  // Opcode: 80  name: llllIlIIlIIlII598754
  80: {
    name: 'llllIlIIlIIlII598754',
    fn(ctx) {
      return undefined;
    },
  },
};
