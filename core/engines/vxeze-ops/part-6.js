'use strict';

// Auto-translated from out/vxeze-decoded.lua lines 3482..3695.

module.exports = {
  // Auto-translated from out/vxeze-decoded.lua lines 3482..3487.
  // Opcode: 69  name: lIl___lllllI_Il543725
  69: {
    name: 'lIl___lllllI_Il543725',
    fn(ctx) {
      // `_Ybne` is the closure's upvalue array; the operand id is 0-based.
      const upvalue = ctx.upvalues[ctx.ins.B + 1];
      upvalue.store[upvalue.index] = ctx.reg[ctx.ins.A];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3488..3543.
  // Opcode: 39  name: oo00o__O_129999
  39: {
    name: 'oo00o__O_129999',
    fn(ctx) {
      const base = ctx.ins.A;
      let limit = ctx.reg[base];

      if (ctx.type(limit) !== 'number') {
        const convertedLimit = ctx.tonumber(limit);
        if (convertedLimit == null) {
          ctx.error("invalid 'for' limit (number expected)");
        }
        ctx.reg[base] = convertedLimit;
        limit = convertedLimit;
      }

      let step = ctx.reg[base + 1];
      if (ctx.type(step) !== 'number') {
        const convertedStep = ctx.tonumber(step);
        if (convertedStep == null) {
          ctx.error("invalid 'for' step (number expected)");
        }
        ctx.reg[base + 1] = convertedStep;
        step = convertedStep;
      }

      let index = ctx.reg[base + 2];
      if (ctx.type(index) !== 'number') {
        const convertedIndex = ctx.tonumber(index);
        if (convertedIndex == null) {
          ctx.error("invalid 'for' index (number expected)");
        }
        ctx.reg[base + 2] = convertedIndex;
        index = convertedIndex;
      }

      if (step > 0) {
        if (!(index <= limit)) {
          return { jump: ctx.ins.jump };
        }
      } else if (!(limit <= index)) {
        return { jump: ctx.ins.jump };
      }

      return undefined;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3544..3550.
  // Opcode: 54  name: I_0__0jl_____Olli646265
  54: {
    name: 'I_0__0jl_____Olli646265',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.reg[ctx.ins.B];
      // The original `_Ybnh[_YboF["_lIlllIIIilIillIIllllIIIl650"]]` operand was commented out.
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3551..3556.
  // Opcode: 56  name: _Ili1l_____l___l207894
  56: {
    name: '_Ili1l_____l___l207894',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = ctx.ins.B === 1;
      return { jump: ctx.ins.C };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3557..3628.
  // Opcode: 41  name: _I111Iil1652685
  41: {
    name: '_I111Iil1652685',
    fn(ctx) {
      // TODO(bridge): original _YbnD closure-descriptor index table -> ctx.block[500090].
      const descriptorIndex = ctx.block[500090][ctx.ins.jump + 1];
      // TODO(bridge): original _Ybqd global constant table -> ctx.globalConstants.
      const descriptor = ctx.globalConstants[descriptorIndex - 1];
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
        } else if (instructionA === 1) {
          const instructionB = instruction['i____iljjoO_313'];
          // `_YbnP` is the open-upvalue table, keyed by register number.
          let upvalue = ctx.openUpvalues[instructionB];
          if (upvalue == null) {
            upvalue = {
              index: instructionB,
              store: ctx.reg,
            };
            ctx.openUpvalues[instructionB] = upvalue;
          }
          closureValues[variableIndex] = upvalue;
        } else if (instructionA === 2) {
          // `_Ybne` is the parent closure's upvalue array.
          closureValues[variableIndex] =
            ctx.upvalues[instruction['i____iljjoO_313'] + 1];
        }
      }

      return { jump: variableCount };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3629..3647.
  // Opcode: 43  name: I_0___o_______639456
  43: {
    name: 'I_0___o_______639456',
    fn(ctx) {
      const expected = ctx.ins.K;
      const flag = ctx.ins.flag;
      const actual = ctx.reg[ctx.ins.A];
      const isBoolean = ctx.type(actual) === 'boolean';

      if ((isBoolean && actual === expected) !== flag) {
        return { jump: ctx.ins.jump };
      }
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3648..3653.
  // Opcode: 58  name: _l______O_o108858
  58: {
    name: '_l______O_o108858',
    fn(ctx) {
      const source = ctx.reg[ctx.ins.B];
      ctx.reg[ctx.ins.A] = ctx.truthy(source)
        ? source
        : ctx.luOr(ctx.resolve(ctx.ins.K), false);
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3654..3658.
  // Opcode: 28  name: o1IIlllIlIll1IllIll597262
  28: {
    name: 'o1IIlllIlIll1IllIll597262',
    fn(ctx) {
      return { jump: 1 };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3659..3678.
  // Opcode: 71  name: _Il1111iIjl124938
  71: {
    name: '_Il1111iIjl124938',
    fn(ctx) {
      const destination = ctx.ins.A;
      let count = ctx.ins.B - 1;

      // TODO(bridge): original _Ybnc {len,list} vararg stack -> ctx.varargs.
      const varargs = ctx.varargs;
      if (count === -1) {
        count = varargs.len;
        ctx.top = destination + count - 1;
      }

      ctx.push(varargs.list, 1, count, destination, ctx.reg);
      return undefined;
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3679..3686.
  // Opcode: 26  name: IIIllO10lOllI971959
  26: {
    name: 'IIIllO10lOllI971959',
    fn(ctx) {
      if (ctx.reg[ctx.ins.A] === ctx.reg[ctx.ins.packed]) {
        return { jump: 1 };
      }
      return { jump: ctx.ins.jump };
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3687..3688.
  // Opcode: 11  name: _IIII1llIIIIl315829
  11: {
    name: '_IIII1llIIIIl315829',
    fn(ctx) {
      ctx.reg[ctx.ins.A] = -ctx.reg[ctx.ins.B];
    },
  },

  // Auto-translated from out/vxeze-decoded.lua lines 3689..3695.
  // Opcode: 73  name: l____llll_____________911746
  73: {
    name: 'l____llll_____________911746',
    fn(ctx) {
      const value = ctx.resolve(ctx.ins.K);
      ctx.reg[ctx.ins.A] = value;
      return { jump: 1 };
    },
  },
};
