'use strict';

// Auto-translated from out/vxeze-decoded.lua lines 2860..3098.
// Opcode: 14  name: _IliIlljii1j491608

// The generic-for closure in the original forwards every iterator result
// into the coroutine that runs it.  The original lists 200 loop variables;
// they are all assigned the same values, so the list only matters to the
// compiler and not to the runtime behaviour.
const FOR_VARIABLE_COUNT = 200;
void FOR_VARIABLE_COUNT;

module.exports = {
  14: {
    name: '_IliIlljii1j491608',
    fn(ctx) {
      const value = ctx.reg[ctx.ins.A];

      // `_YbXj(x)` is `type(x) == "function"`.
      if (
        ctx.truthy(ctx.options['IIIjllIlll__j__i___Il1291']) &&
        ctx.type(value) !== 'function'
      ) {
        // TODO(bridge): original _YbqJ(block, pc, nil, token, expected, false)
        // descriptor decoder -> ctx.decodeInstruction(...).
        const key = ctx.decodeInstruction(
          ctx.block,
          ctx.pc + ctx.ins.jump,
          null,
          ctx.token,
          ctx.expected,
          false
        );

        if (ctx.envKeys[key] == null) {
          const iteratorClosure = (...args) => {
            const iterator = args[0];
            const state = args[1];
            let control = args[2];

            for (;;) {
              const results = ctx.multiret(iterator, state, control);
              // A nil first result ends the generic-for loop.
              if (results[0] === undefined || results[0] === null) break;

              // `_Ybd({...})` is `coroutine.yield({...})`.
              ctx.coroutineYield(results);
              control = results[0];
            }

            // `_Ybd(_YbXr)` is `coroutine.yield(sentinel)`.
            ctx.coroutineYield(ctx.returnSentinel);
          };

          // `_YbS(fn)` is `coroutine.create(fn)`.
          ctx.envKeys[key] = ctx.coroutineCreate(iteratorClosure);
        }

        return { jump: ctx.ins.jump };
      }

      // `_Ybw("520546"..name.." op: "..hash)`
      ctx.error(ctx.concat('520546', ctx.ins.name, ' op: ', ctx.op));
      return undefined;
    },
  },
};
