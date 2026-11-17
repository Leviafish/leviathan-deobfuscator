'use strict';

// Auto-translated from out/vxeze-decoded.lua lines 2722..2799.
// Opcodes: 20, 65, 68, 81, 23, 6, 38, 21, 53, 36.

module.exports = {
  // Auto-translated from out/vxeze-decoded.lua lines 2722..2722.
  // Opcode: 20  name: _lllII__lI___Il______IIIl_458401
  20: {
    name: '_lllII__lI___Il______IIIl_458401',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = Math.pow(ctx.reg[ctx.ins.B], ctx.ins.K);
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2723..2730.
  // Opcode: 65  name: j_____O_0oo427717
  65: {
    name: 'j_____O_0oo427717',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = !ctx.truthy(ctx.reg[ctx.ins.B]);
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2731..2746.
  // Opcode: 68  name: o_______lI__0IIII___lI___116706
  68: {
    name: 'o_______lI__0IIII___lI___116706',
    fn(ctx) {
      const expected = ctx.resolve(ctx.ins.K);
      const flag = ctx.ins.flag;
      const actual = ctx.reg[ctx.ins.A];

      if ((actual === expected) !== flag) {
        return { jump: ctx.ins.jump };
      }
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2747..2747.
  // Opcode: 81  name: I_________jj394351
  81: {
    name: 'I_________jj394351',
    fn(ctx) {
      ctx.error('encountered unhandled CAPTURE');
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2748..2748.
  // Opcode: 23  name: Io___0jiii320861
  23: {
    name: 'Io___0jiii320861',
    fn(ctx) {
      const key = ctx.resolve(ctx.ins.K);
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B][key];
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2749..2754.
  // Opcode: 6  name: l___II_lIjl____Illl__563839
  6: {
    name: 'l___II_lIjl____Illl__563839',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.array(ctx.ins.packed);
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2755..2762.
  // Opcode: 38  name: I______ij___941753
  38: {
    name: 'I______ij___941753',
    fn(ctx) {
      if (ctx.reg[ctx.ins.A] <= ctx.reg[ctx.ins.packed]) {
        return { jump: 1 };
      }
      return { jump: ctx.ins.jump };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2763..2772.
  // Opcode: 21  name: jlI_____lllI____II______ll__357819
  21: {
    name: 'jlI_____lllI____II______ll__357819',
    fn(ctx) {
      if (ctx.reg[ctx.ins.A] < ctx.reg[ctx.ins.packed]) {
        return { jump: ctx.ins.jump };
      }
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2773..2780.
  // Opcode: 53  name: oijlljlliIlIllI947377
  53: {
    name: 'oijlljlliIlIllI947377',
    fn(ctx) {
      const source = ctx.reg[ctx.ins.B];
      ctx.reg[ctx.ins.A] = ctx.truthy(source)
        ? ctx.luOr(ctx.reg[ctx.ins.C], false)
        : source;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 2781..2799.
  // Opcode: 36  name: _oIllIlIIlIIIll358490
  36: {
    name: '_oIllIlIIlIIIll358490',
    fn(ctx) {
      // TODO(bridge): original options["j0j_______ojoljji9617"].breakHook -> ctx.options.breakHook.
      const breakHook = ctx.options.breakHook;
      if (breakHook) {
        // TODO(bridge): original _Ybnb/_Ybna/_Ybnr hook arguments -> ctx.frame/ctx.block/ctx.closure.
        const results = ctx.pcall(
          breakHook,
          ctx.reg,
          ctx.frame,
          ctx.block,
          ctx.closure,
          ctx.pool
        );
        if (ctx.truthy(results[0])) {
          return { ret: ctx.slice(2, results.length) };
        }
      }

      // TODO(bridge): original _Ybnd -= 1/_YbqJ/_YbXh/_YboD/_YboQ forced re-decode
      // -> a -1 relative jump lets the host decode and dispatch the preceding instruction.
      return { jump: -1 };
    },
  },
};
