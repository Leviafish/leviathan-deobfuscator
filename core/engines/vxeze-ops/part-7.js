'use strict';

// Auto-translated from out/vxeze-decoded.lua lines 3696..3770.
// Opcode: 45  name: _IIIlIl1ll1I1l1907056

module.exports = {
  // Auto-translated from out/vxeze-decoded.lua lines 3696..3697.
  // Opcode: 45  name: _IIIlIl1ll1I1l1907056
  45: {
    name: '_IIIlIl1ll1I1l1907056',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.ins.jump;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3698..3702.
  // Opcode: 60  name: lI______l_ll___218210
  60: {
    name: 'lI______l_ll___218210',
    fn(ctx) {
      if (!ctx.truthy(ctx.reg[ctx.ins.A])) {
        return { jump: ctx.ins.jump };
      }
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3703..3705.
  // Opcode: 0  name: iIIlIIOOl630107
  0: {
    name: 'iIIlIIOOl630107',
    fn(ctx) {
      ctx.reg[ctx.ins.B][ctx.reg[ctx.ins.C]] = ctx.reg[ctx.ins.A];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3706..3711.
  // Opcode: 15  name: jOOlloO1100I601748
  15: {
    name: 'jOOlloO1100I601748',
    fn(ctx) {
      const value = ctx.reg[ctx.ins.A];
      // `_YbXj(x)` is `type(x) == "function"`, so the guard rejects anything
      // that is not callable.
      if (ctx.type(value) !== 'function') {
        ctx.error(ctx.concat('attempt to iterate over a ', ctx.type(value), ' value'));
      }
      return { jump: ctx.ins.jump };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3712..3716.
  // Opcode: 75  name: i_oO_______0___0______O516488
  75: {
    name: 'i_oO_______0___0______O516488',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B] / ctx.reg[ctx.ins.C];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3717..3719.
  // Opcode: 30  name: o_______ll11_l__1885275
  30: {
    name: 'o_______ll11_l__1885275',
    fn(ctx) {
      // TODO(bridge): original descriptor counter _YboF._IlloOllO0IIllolIollo14 -> raw ctx.ins descriptor field.
      ctx.ins._IlloOllO0IIllolIollo14 += 1;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3720..3720.
  // Opcode: 13  name: _IOo_IllIllllIl__Il366311
  13: {
    name: '_IOo_IllIllllIl__Il366311',
    fn(ctx) {
      // The original opcode-251 branch has an empty body.
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3721..3723.
  // Opcode: 76  name: il1__0oI0747106
  76: {
    name: 'il1__0oI0747106',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.resolve(ctx.ins.K);
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3724..3726.
  // Opcode: 78  name: _I______llll____II752056
  78: {
    name: '_I______llll____II752056',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = undefined;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3727..3731.
  // Opcode: 63  name: lo0i0il0jj279931
  63: {
    name: 'lo0i0il0jj279931',
    fn(ctx) {
      const key = ctx.resolve(ctx.ins.K);
      ctx.reg[ctx.ins.B][key] = ctx.reg[ctx.ins.A];
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3732..3732.
  // Opcode: 1  name: jIll1llljj210149
  1: {
    name: 'jIll1llljj210149',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B] + ctx.ins.K;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3733..3740.
  // Opcode: 61  name: _l0Iil11lo525526
  61: {
    name: '_l0Iil11lo525526',
    fn(ctx) {
      if (ctx.interruptHook) {
        // TODO(bridge): original _Ybnb/_Ybna/_Ybnr hook arguments -> ctx.frame/ctx.block/ctx.closure.
        ctx.interruptHook(ctx.reg, ctx.frame, ctx.block, ctx.closure, ctx.pool);
      }
      return { jump: ctx.ins.jump };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3741..3751.
  // Opcode: 46  name: iIlIllIIIlIIllIlIlI397991
  46: {
    name: 'iIlIllIIIlIIllIlIlI397991',
    fn(ctx) {
      const source = ctx.ins.K;
      const result = {};
      for (const [, value] of ctx.pairs(source)) {
        // TODO(bridge): original _YbnJ[value + 1] mapping lookup -> ctx.pool[value] (closest mapped VM table).
        delete result[ctx.resolve(ctx.pool[value])];
      }
      ctx.reg[ctx.ins.A] = result;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3752..3757.
  // Opcode: 16  name: I_________ll__1_____________965267
  16: {
    name: 'I_________ll__1_____________965267',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B] - ctx.reg[ctx.ins.C];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3758..3763.
  // Opcode: 48  name: _I__lIlI_Il_Il904880
  48: {
    name: '_I__lIlI_Il_Il904880',
    fn(ctx) {
      const key = ctx.resolve(ctx.ins.K);
      ctx.env[key] = ctx.reg[ctx.ins.A];
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3764..3770.
  // Opcode: 33  name: IlIoII00I11oIIIoIl921230
  33: {
    name: 'IlIoII00I11oIIIoIl921230',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.mod(ctx.reg[ctx.ins.B], ctx.reg[ctx.ins.C]);
    },
  },
};
