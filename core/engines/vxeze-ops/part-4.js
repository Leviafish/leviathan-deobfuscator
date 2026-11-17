'use strict';

// Auto-translated from out/vxeze-decoded.lua lines 3099..3101.
// Opcode: 32  name: _ol__________1____l1___929921

module.exports = {
  32: {
    name: '_ol__________1____l1___929921',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B];
    },
  },

  // Opcode: 31  name: _lOllOlIllllI634328
  //
  // The sample's arm is `_Ybnd += 1` and nothing else: a wide instruction
  // whose only effect is to skip its own continuation slot.  The opcode is
  // NOT unhandled -- the dispatch chain has an arm for its hash (159).
  31: {
    name: '_lOllOlIllllI634328',
    fn(ctx) {
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3102..3121.
  // Opcode: 62  name: i___o___0O500748
  62: {
    name: 'i___o___0O500748',
    fn(ctx) {
      const expected = ctx.ins.K;
      const flag = ctx.ins.flag;
      const equal = ctx.reg[ctx.ins.A] === expected;

      if (equal !== flag) {
        return { jump: ctx.ins.jump };
      }
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3122..3124.
  // Opcode: 77  name: lIljiIl_ll_264284
  77: {
    name: 'lIljiIl_ll_264284',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.len(ctx.reg[ctx.ins.B]);
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3125..3160.
  // Opcode: 17  name: _IlIlljIll529616
  17: {
    name: '_IlIlljIll529616',
    fn(ctx) {
      if (ctx.interruptHook) {
        // TODO(bridge): original _Ybnb/_Ybna/_Ybnr hook arguments -> ctx.frame/ctx.block/ctx.closure.
        ctx.interruptHook(ctx.reg, ctx.frame, ctx.block, ctx.closure, ctx.pool);
      }

      const base = ctx.ins.A;
      const before = ctx.reg[base];
      const step = ctx.reg[base + 1];
      const after = ctx.reg[base + 2] + step;
      ctx.reg[base + 2] = after;

      if (step > 0) {
        if (after <= before) {
          return { jump: ctx.ins.jump };
        }
      } else if (before <= after) {
        return { jump: ctx.ins.jump };
      }
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3161..3169.
  // Opcode: 64  name: looo0o0j978398
  64: {
    name: 'looo0o0j978398',
    fn(ctx) {
      if (ctx.reg[ctx.ins.A] < ctx.reg[ctx.ins.packed]) {
        return { jump: 1 };
      }
      return { jump: ctx.ins.jump };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3170..3172.
  // Opcode: 79  name: _lIIIIlIl111lIIlIIl493504
  79: {
    name: '_lIIIIlIl111lIIlIIl493504',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B] / ctx.ins.K;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3173..3175.
  // Opcode: 4  name: jl0___lO_j_l_i797678
  4: {
    name: 'jl0___lO_j_l_i797678',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B][ctx.reg[ctx.ins.C]];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3176..3249.
  // Opcode: 19  name: jIIlliIIllII163658
  19: {
    name: 'jIIlliIIllII163658',
    fn(ctx) {
      if (ctx.interruptHook) {
        // TODO(bridge): original _Ybnb/_Ybna/_Ybnr hook arguments -> ctx.frame/ctx.block/ctx.closure.
        ctx.interruptHook(ctx.reg, ctx.frame, ctx.block, ctx.closure, ctx.pool);
      }

      const base = ctx.ins.A;
      const resultCount = ctx.ins.K;
      ctx.top = base + 6;
      const callee = ctx.reg[base];

      const optionDisabled =
        ctx.options['IIIjllIlll__j__i___Il1291'] === false;
      // `_YbXj(callee)` is `type(callee) == "function"`: the direct call path
      // runs when the option is off or the callee is callable.
      const directCall = optionDisabled || ctx.type(callee) === 'function';

      if (directCall) {
        const results = ctx.multiret(
          callee,
          ctx.reg[base + 1],
          ctx.reg[base + 2]
        );
        ctx.push(results, 1, resultCount, base + 3, ctx.reg);

        if (ctx.reg[base + 3] !== undefined && ctx.reg[base + 3] !== null) {
          ctx.reg[base + 2] = ctx.reg[base + 3];
          return { jump: ctx.ins.jump };
        }
        return { jump: 1 };
      }

      const cached = ctx.envKeys[ctx.ins];
      // TODO(bridge): original _YbP(cached, callee, arg1, arg2) -> ctx.pcall(cached, callee, arg1, arg2).
      const [ok, result] = ctx.pcall(
        cached,
        callee,
        ctx.reg[base + 1],
        ctx.reg[base + 2]
      );

      if (!ok) {
        ctx.error(result);
      }

      // TODO(bridge): original _YbXr special return sentinel -> ctx.returnSentinel.
      if (result === ctx.returnSentinel) {
        ctx.envKeys[ctx.ins] = null;
        return { jump: 1 };
      }

      ctx.push(result, 1, resultCount, base + 3, ctx.reg);
      ctx.reg[base + 2] = ctx.reg[base + 3];
      return { jump: ctx.ins.jump };
    },
  },
};
