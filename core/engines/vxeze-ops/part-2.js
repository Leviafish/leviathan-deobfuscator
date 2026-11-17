'use strict';

// Auto-translated from out/vxeze-decoded.lua lines 2800..2806.
// Opcode: 66  name: j0o0O00110480622

module.exports = {
  66: {
    name: 'j0o0O00110480622',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B];
      // The `_YboF["_IlIIll_Il_ll840"]` operand was commented out in the original.
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2807..2810.
  // Opcode: 29  name: l_IlIIIl1Illl1Il__lI316501
  29: {
    name: 'l_IlIIIl1Illl1Il__lI316501',
    fn(ctx) {
      ctx.callSub(ctx.ins, ctx.pc - 1);
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2811..2814.
  // Opcode: 59  name: ll______i1______274250
  59: {
    name: 'll______i1______274250',
    fn(ctx) {
      ctx.reg[ctx.ins.B][ctx.ins.C + 1] = ctx.reg[ctx.ins.A];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2815..2818.
  // Opcode: 74  name: IlIl_ii831218
  74: {
    name: 'IlIl_ii831218',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B] - ctx.ins.K;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2819..2820.
  // Opcode: 27  name: ii___j___i______jji___j114620
  27: {
    name: 'ii___j___i______jji___j114620',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = Math.pow(ctx.reg[ctx.ins.B], ctx.reg[ctx.ins.C]);
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2821..2821.
  // Opcode: 72  name: lIll1jill1ji1IlllII174843
  72: {
    name: 'lIll1jill1ji1IlllII174843',
    fn(ctx) {
      // The original opcode-235 branch has an empty body.
      return undefined;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2822..2838.
  // Opcode: 57  name: ilI1llllIIl1IllII498176
  57: {
    name: 'ilI1llllIIl1IllII498176',
    fn(ctx) {
      const destination = ctx.ins.A;
      const start = ctx.ins.B;
      let count = ctx.ins.C - 1;
      if (count === -1) {
        count = ctx.top - start + 1;
      }
      ctx.push(
        ctx.reg,
        start,
        start + count - 1,
        ctx.ins.packed,
        ctx.reg[destination]
      );
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2839..2844.
  // Opcode: 42  name: jlljIljIlllIlIIIljlll907622
  42: {
    name: 'jlljIljIlllIlIIIljlll907622',
    fn(ctx) {
      if (ctx.reg[ctx.ins.A] === ctx.reg[ctx.ins.packed]) {
        return { jump: ctx.ins.jump };
      }
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2845..2851.
  // Opcode: 44  name: ij0OIllIi878368
  44: {
    name: 'ij0OIllIi878368',
    fn(ctx) {
      const key = ctx.resolve(ctx.ins.K);
      ctx.reg[ctx.ins.A] = ctx.luOr(ctx.globals[key], ctx.env[key]);
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2852..2859.
  // Opcode: 12  name: _olIIIIIIIIlIIIlIlIl919255
  12: {
    name: '_olIIIIIIIIlIIIlIlIl919255',
    fn(ctx) {
      if (ctx.interruptHook) {
        // TODO(bridge): original _Ybnb/_Ybna/_Ybnr hook arguments -> ctx.frame/ctx.block/ctx.closure.
        ctx.interruptHook(ctx.reg, ctx.frame, ctx.block, ctx.closure, ctx.pool);
      }
      // TODO(bridge): original descriptor counter _YboF._IlloOllO0IIllolIollo14 -> raw ctx.ins descriptor field.
      return { jump: ctx.ins._IlloOllO0IIllolIollo14 };
    },
  },
};
