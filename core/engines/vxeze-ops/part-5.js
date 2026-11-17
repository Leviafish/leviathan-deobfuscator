'use strict';

// Auto-translated from out/vxeze-decoded.lua lines 3250..3481.

module.exports = {
  // Auto-translated from out/vxeze-decoded.lua lines 3250..3258.
  // Opcode: 2  name: o___Illi1ljij364178
  2: {
    name: 'o___Illi1ljij364178',
    fn(ctx) {
      if (ctx.reg[ctx.ins.A] <= ctx.reg[ctx.ins.packed]) {
        return { jump: ctx.ins.jump };
      }
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3259..3267.
  // Opcode: 49  name: _o0lI0ooIlII0602696
  49: {
    name: '_o0lI0ooIlII0602696',
    fn(ctx) {
      const source = ctx.reg[ctx.ins.B];
      ctx.reg[ctx.ins.A] = ctx.truthy(source)
        ? ctx.luOr(ctx.resolve(ctx.ins.K), false)
        : source;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3268..3270.
  // Opcode: 34  name: jO__oIIlI_00_OlIlI0O282034
  34: {
    name: 'jO__oIIlI_00_OlIlI0O282034',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B][ctx.ins.C + 1];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3271..3274.
  // Opcode: 47  name: _oI__1lIllII___125001
  47: {
    name: '_oI__1lIllII___125001',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.ins.K / ctx.reg[ctx.ins.C];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3275..3298.
  // Opcode: 7  name: _o____j_illI___l__1l1389505
  7: {
    name: '_o____j_illI___l__1l1389505',
    fn(ctx) {
      if (ctx.truthy(ctx.options['llIOIlOIloIlIlllIIoIlIIlI6469'])) {
        ctx.reg[ctx.ins.A] = ctx.resolve(ctx.ins.K);
      } else {
        const mode = ctx.ins.mode4;
        const name = ctx.resolve(ctx.ins.op1);
        const container = ctx.luOr(ctx.globals[name], ctx.env[name]);

        if (mode === 1) {
          ctx.reg[ctx.ins.A] = container;
        } else if (mode === 2) {
          ctx.reg[ctx.ins.A] = container[ctx.resolve(ctx.ins.op2)];
        } else if (mode === 3) {
          ctx.reg[ctx.ins.A] =
            container[ctx.resolve(ctx.ins.op2)][ctx.resolve(ctx.ins.op3)];
        }
      }

      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3299..3343.
  // Opcode: 24  name: _lijj____l___j__l984054
  24: {
    name: '_lijj____l___j__l984054',
    fn(ctx) {
      if (ctx.interruptHook) {
        // TODO(bridge): original _Ybnb/_Ybna/_Ybnr hook arguments -> ctx.frame/ctx.block/ctx.closure.
        ctx.interruptHook(ctx.reg, ctx.frame, ctx.block, ctx.closure, ctx.pool);
      }

      const destination = ctx.ins.A;
      const operand = ctx.ins.B;
      let count = operand - 1;
      if (count === -1) {
        count = ctx.top - destination + 1;
      }

      const oldExpected = ctx.expected;
      const prepare = ctx.options['i1I01lol9883'];
      const token = prepare(
        ctx.token,
        oldExpected,
        ctx.block['ollljljjll160'],
        ctx.pc - 1,
        count
      );
      const expected = prepare(
        oldExpected,
        oldExpected,
        ctx.block['ollljljjll160'],
        ctx.pc - 1,
        count
      );
      ctx.token = token;
      ctx.expected = expected;

      // TODO(bridge): original _Ybnx pending-call state -> ctx.callState.
      if (ctx.callState != null) {
        ctx.callState.token = ctx.token;
        ctx.callState.expected = ctx.expected;
      }

      return { ret: ctx.slice(destination, destination + count - 1) };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3344..3346.
  // Opcode: 37  name: _o0ilj0jii830304
  37: {
    name: '_o0ilj0jii830304',
    fn(ctx) {
      return { jump: ctx.ins.jump };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3347..3348.
  // Opcode: 52  name: _llI000oIloIIIl464522
  52: {
    name: '_llI000oIloIIIl464522',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B] * ctx.ins.K;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3349..3394.
  // Opcode: 9  name: ji0__j_Oj237138
  9: {
    name: 'ji0__j_Oj237138',
    fn(ctx) {
      // TODO(bridge): original _Ybqd[K + 1] global constant table -> ctx.globalConstants.
      const descriptor = ctx.globalConstants[ctx.ins.K];
      const prepared = ctx.options['_I_______l____l_1515'](
        ctx.expected,
        ctx.block['ollljljjll160'],
        descriptor['ollljljjll160'],
        ctx.pc - 1,
        ctx.ins.A
      );
      const variableCount = descriptor['ollll1IlIllIl1ll1446'];
      const closureValues = ctx.array(variableCount);

      // TODO(bridge): original _Ybns closure constructor -> ctx.createClosure.
      ctx.reg[ctx.ins.A] = ctx.createClosure(
        ctx.closure,
        descriptor,
        closureValues,
        prepared,
        prepared
      );

      let instructionPc = ctx.pc;
      for (let variableIndex = 1; variableIndex <= variableCount; variableIndex++) {
        // TODO(bridge): original _YbqJ descriptor decoder -> ctx.decodeInstruction.
        const instruction = ctx.decodeInstruction(
          ctx.block,
          instructionPc,
          null,
          ctx.token,
          ctx.expected
        );
        instructionPc += 1;

        const instructionA = instruction[765221];
        if (instructionA === 0) {
          const cell = {
            value: ctx.reg[instruction['i____iljjoO_313']],
            index: 'value',
          };
          cell.store = cell;
          closureValues[variableIndex] = cell;
        } else if (instructionA === 2) {
          // `_Ybne` is the parent closure's upvalue array.
          closureValues[variableIndex] =
            ctx.upvalues[instruction['i____iljjoO_313'] + 1];
        }
      }

      return { jump: variableCount };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3395..3395.
  // Opcode: 82  name: j1i1j1jIllij__i499116
  82: {
    name: 'j1i1j1jIllij__i499116',
    fn(ctx) {
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3396..3399.
  // Opcode: 22  name: lll___II___Il__626336
  22: {
    name: 'lll___II___Il__626336',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.mod(ctx.reg[ctx.ins.B], ctx.ins.K);
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3400..3481.
  // Opcode: 67  name: jljjj___ll_____ji_798497
  67: {
    name: 'jljjj___ll_____ji_798497',
    fn(ctx) {
      const destination = ctx.ins.A;
      const source = ctx.ins.B;
      const constant = ctx.resolve(ctx.ins.K);
      const callee = ctx.reg[source];
      ctx.reg[destination + 1] = callee;

      let nextPc = ctx.pc + 1;
      let optimized = false;

      if (ctx.truthy(ctx.options['_ojjjioo0Oo0jjoo9016'])) {
        const handler = ctx.options['oIIlIIlll_lI8369'];
        // TODO(bridge): original _YbqJ descriptor decoder -> ctx.decodeInstruction.
        const instruction = ctx.decodeInstruction(
          ctx.block,
          nextPc,
          null,
          ctx.token,
          ctx.expected
        );
        const opcodeHash = ctx.hash(instruction);
        const instructionPc = nextPc;
        const instructionA = instruction[765221];
        const instructionB = instruction['i____iljjoO_313'];
        const instructionC = instruction['_lIlllIIIilIillIIllllIIIl650'];

        if (ctx.stepHook) {
          // TODO(bridge): original _Ybnb/_Ybna/_Ybnr hook arguments -> ctx.frame/ctx.block/ctx.closure.
          ctx.stepHook(ctx.reg, ctx.frame, ctx.block, ctx.closure, ctx.pool);
        }
        if (ctx.interruptHook) {
          // TODO(bridge): original _Ybnb/_Ybna/_Ybnr hook arguments -> ctx.frame/ctx.block/ctx.closure.
          ctx.interruptHook(ctx.reg, ctx.frame, ctx.block, ctx.closure, ctx.pool);
        }

        const argumentCount =
          instructionB === 0 ? ctx.top - instructionA : instructionB - 1;
        const packedValues = ctx.multiret(
          handler,
          constant,
          ctx.slice(ctx.reg, instructionA + 1, instructionA + argumentCount)
        );
        const packed = [null, ...packedValues];
        packed.n = packedValues.length;

        if (packed[1] === true) {
          optimized = true;
          nextPc += 1;

          // TODO(bridge): original _YboF/_Yboz replacement -> ctx.ins/ctx.op.
          ctx.ins = instruction;
          ctx.op = opcodeHash;
          if (ctx.tracing) {
            ctx.frame.pc = nextPc;
            ctx.frame.name = instruction[567077];
          }

          ctx.tableLib.unpack(packed, 1);
          let resultCount = packed.n - 1;
          if (instructionC === 0) {
            ctx.top = instructionA + resultCount - 1;
          } else {
            resultCount = instructionC - 1;
          }
          ctx.push(packed, 1, resultCount, instructionA, ctx.reg);
          ctx.callBlock(
            ctx.token,
            ctx.expected,
            0,
            resultCount,
            instructionPc
          );
        }
      }

      if (!optimized) {
        ctx.reg[destination] = callee[constant];
      }

      return { jump: optimized ? 2 : 1 };
    },
  },
};
