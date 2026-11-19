with open('core/obfuscate/vm/runtime.js', 'r') as f:
    content = f.read()

# Find the start and end of the dispatch loop
start_marker = '  while true do\n    local op = code[pc]\n    pc = pc + 4'
end_marker = '    else\n      C_ERROR("bad vm opcode " .. C_TOSTR(op))\n    end\n  end'

start_idx = content.find(start_marker)
if start_idx == -1:
    print("Start marker not found")
    exit(1)

# Find the end of the dispatch loop (after the 'end' that closes the while loop)
end_search_start = content.find(end_marker, start_idx)
if end_search_start == -1:
    print("End marker not found")
    exit(1)

end_idx = end_search_start + len(end_marker)

print(f"Found dispatch loop: {start_idx} to {end_idx}")

old_dispatch = content[start_idx:end_idx]
print(f"Old dispatch length: {len(old_dispatch)}")

new_dispatch = '''  while true do
    local op = code[pc]
    pc = pc + 4
    if op == 0 then
      -- NOP
    elseif op == 1 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = consts[A]
    elseif op == 2 then
      sp = sp + 1; stack[sp] = nil
    elseif op == 3 then
      sp = sp + 1; stack[sp] = true
    elseif op == 4 then
      sp = sp + 1; stack[sp] = false
    elseif op == 5 then
      A = code[pc-3]
      sp = sp - A
    elseif op == 6 then
      sp = sp + 1; stack[sp] = stack[sp-1]
    elseif op == 7 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = slots[A]
    elseif op == 8 then
      A = code[pc-3]
      slots[A] = stack[sp]; sp = sp - 1
    elseif op == 9 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = slots[A].v
    elseif op == 10 then
      A = code[pc-3]
      slots[A].v = stack[sp]; sp = sp - 1
    elseif op == 11 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = upvals[A].v
    elseif op == 12 then
      A = code[pc-3]
      upvals[A].v = stack[sp]; sp = sp - 1
    elseif op == 13 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = gget(consts[A])
    elseif op == 14 then
      A = code[pc-3]
      gset(consts[A], stack[sp]); sp = sp - 1
    elseif op == 15 then
      local k = stack[sp]
      local o = stack[sp-1]
      stack[sp-1] = getindex(o, k)
      sp = sp - 1
    elseif op == 16 then
      A = code[pc-3]
      B = code[pc-2]
      local v = stack[sp]; sp = sp - 1
      setindex(temps[A], consts[B], v)
    elseif op == 17 then
      local k = stack[sp]
      local o = stack[sp-1]
      stack[sp-1] = getindex(o, k)
      sp = sp - 1
    elseif op == 18 then
      A = code[pc-3]
      B = code[pc-2]
      local v = stack[sp]; sp = sp - 1
      setindex(temps[A], temps[B], v)
    elseif op == 19 then
      sp = sp + 1; stack[sp] = {}
    elseif op == 20 then
      A = code[pc-3]
      B = code[pc-2]
      C = code[pc-1]
      local t = stack[C]
      local n = B
      if n < 0 then n = sp - C end
      for i = 1, n do t[A+i-1] = stack[C+i] end
      sp = C
    elseif op == 21 then
      A = code[pc-3]
      local v = stack[sp]; sp = sp - 1
      setindex(stack[sp], consts[A], v)
    elseif op == 22 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("+", a, b); sp = sp - 1
    elseif op == 23 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("-", a, b); sp = sp - 1
    elseif op == 24 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("*", a, b); sp = sp - 1
    elseif op == 25 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("/", a, b); sp = sp - 1
    elseif op == 26 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("//", a, b); sp = sp - 1
    elseif op == 27 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("%", a, b); sp = sp - 1
    elseif op == 28 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("^", a, b); sp = sp - 1
    elseif op == 29 then
      stack[sp] = unm(stack[sp])
    elseif op == 30 then
      stack[sp] = not stack[sp]
    elseif op == 31 then
      stack[sp] = lenof(stack[sp])
    elseif op == 32 then
      A = code[pc-3]
      local n = A
      local r = stack[sp-n+1]
      for i = sp-n+2, sp do r = arith2("..", r, stack[i]) end
      stack[sp-n+1] = r
      sp = sp - n + 1
    elseif op == 33 then
      stack[sp-1] = eqv(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 34 then
      stack[sp-1] = not eqv(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 35 then
      stack[sp-1] = less(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 36 then
      stack[sp-1] = leq(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 37 then
      stack[sp-1] = less(stack[sp], stack[sp-1]); sp = sp - 1
    elseif op == 38 then
      stack[sp-1] = leq(stack[sp], stack[sp-1]); sp = sp - 1
    elseif op == 39 then
      A = code[pc-3]
      pc = A*4 + 1
    elseif op == 40 then
      A = code[pc-3]
      if not stack[sp] then pc = A*4 + 1 end
      sp = sp - 1
    elseif op == 41 then
      A = code[pc-3]
      if stack[sp] then pc = A*4 + 1 end
      sp = sp - 1
    elseif op == 42 then
      A = code[pc-3]
      local p = PROTOS[A]
      local ups = {}
      for i = 0, p.nup - 1 do
        local d = p.upvals[i]
        if d[1] then ups[i] = slots[d[2]] else ups[i] = upvals[d[2]] end
      end
      sp = sp + 1; stack[sp] = makeclosure(A, ups)
    elseif op == 43 then
      A = code[pc-3]
      B = code[pc-2]
      C = code[pc-1]
      local n = A
      if n < 0 then n = C + mret end
      local f = stack[sp-n]
      sp = sp - n - 1
      local res = callvalue(f, stack, sp+1, n)
      local rn = res.n
      if B < 0 then
        mret = rn
        for i = 1, rn do sp = sp + 1; stack[sp] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          sp = sp + 1; stack[sp] = v
        end
      end
    elseif op == 44 then
      A = code[pc-3]
      B = code[pc-2]
      C = code[pc-1]
      local n = A
      if n < 0 then n = C + mret end
      local name = stack[sp-n]
      local obj = stack[sp-n-1]
      local base = sp - n
      sp = sp - n - 2
      local res
      local mt = C_GETMT(obj)
      if C_TYPE(obj) ~= "table" and C_TYPE(mt) == "table" then
        local nc = C_RAWGET(mt, "__namecall")
        if nc ~= nil then
          res = pack(nc(C_UNPACK(stack, base-1, base+n)))
        end
      end
      if res == nil then
        local m = getindex(obj, name)
        if C_TYPE(m) == "function" then
          stack[base] = obj
          res = pack(m(C_UNPACK(stack, base, base+n)))
        else
          res = callvalue(m, stack, base, n)
        end
      end
      local rn = res.n
      if B < 0 then
        mret = rn
        for i = 1, rn do sp = sp + 1; stack[sp] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          sp = sp + 1; stack[sp] = v
        end
      end
    elseif op == 45 then
      A = code[pc-3]
      local n = A
      if n < 0 then n = #varargs end
      if A < 0 then mret = #varargs end
      for i = 1, n do sp = sp + 1; stack[sp] = varargs[i] end
    elseif op == 46 then
      A = code[pc-3]
      local n = A
      if n < 0 then n = sp end
      local res = {n = n}
      for i = 1, n do res[i] = stack[sp-n+i] end
      return res
    elseif op == 47 then
      A = code[pc-3]
      local var = stack[sp]; local s = stack[sp-1]; local f = stack[sp-2]
      sp = sp - 3
      ctrls[A] = {f, s, var}
    elseif op == 48 then
      A = code[pc-3]
      B = code[pc-2]
      C = code[pc-1]
      local c = ctrls[A]
      local res = callvalue(c[1], c, 1, 2)
      local rn = res.n
      for i = 1, B do
        local slot = C + i - 1
        local v = (i <= rn) and res[i] or nil
        if cellset[slot] then slots[slot] = {v = v} else slots[slot] = v end
      end
      c[3] = (rn >= 1) and res[1] or nil
    elseif op == 49 then
      A = code[pc-3]
      B = code[pc-2]
      local step = stack[sp]; local limit = stack[sp-1]; local start = stack[sp-2]
      sp = sp - 3
      ctrls[A] = {limit = limit, step = step, index = start, slot = B}
      if cellset[B] then slots[B] = {v = start} else slots[B] = start end
    elseif op == 50 then
      A = code[pc-3]
      B = code[pc-2]
      local c = ctrls[A]
      local ok
      if c.step > 0 then ok = c.index <= c.limit else ok = c.index >= c.limit end
      if ok then
        if cellset[c.slot] then slots[c.slot] = {v = c.index} else slots[c.slot] = c.index end
        pc = B*4 + 1
      end
    elseif op == 51 then
      A = code[pc-3]
      B = code[pc-2]
      local c = ctrls[A]
      c.index = c.index + c.step
      pc = B*4 + 1
    elseif op == 52 then
      A = code[pc-3]
      B = code[pc-2]
      local cnt = A
      local base = B
      local n = sp - base
      if n > cnt then
        sp = base + cnt
      elseif n < cnt then
        for i = n+1, cnt do sp = sp + 1; stack[sp] = nil end
      end
    elseif op == 53 then
      A = code[pc-3]
      B = code[pc-2]
      for i = B, 1, -1 do
        local slot = A+i-1
        local v = stack[sp]; sp = sp - 1
        if cellset[slot] then slots[slot].v = v else slots[slot] = v end
      end
    elseif op == 54 then
      A = code[pc-3]
      temps[A] = stack[sp]; sp = sp - 1
    elseif op == 55 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = temps[A]
    elseif op == 56 then
      stack[sp-1] = C_BAND(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 57 then
      stack[sp-1] = C_BOR(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 58 then
      stack[sp-1] = C_BXOR(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 59 then
      stack[sp] = C_BNOT(stack[sp])
    elseif op == 60 then
      stack[sp-1] = C_LSHIFT(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 61 then
      stack[sp-1] = C_RSHIFT(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 62 then
      local key = stack[sp]; sp = sp - 1
      local v = stack[sp]; sp = sp - 1
      setindex(stack[sp], key, v)
    elseif op == 63 then
      A = code[pc-3]
      local target = proto.labels[consts[A]]
      if target == nil then C_ERROR("vm: unknown label") end
      pc = target*4 + 1
    elseif op == 64 then
      stack[sp] = C_LROT(stack[sp], stack[sp-1]); sp = sp - 1
    elseif op == 65 then
      stack[sp] = C_RROT(stack[sp], stack[sp-1]); sp = sp - 1
    elseif op == 66 then
      stack[sp] = C_ARSHIFT(stack[sp])
    else
      C_ERROR("bad vm opcode " .. C_TOSTR(op))
    end
  end'''

if old_dispatch == content[start_idx:end_idx]:
    content = content[:start_idx] + new_dispatch + content[end_idx:]
    with open('core/obfuscate/vm/runtime.js', 'w') as f:
        f.write(content)
    print("Dispatch loop replaced successfully")
else:
    print("Content mismatch - showing diff")
    print("Expected start:", repr(old_dispatch[:200]))
    print("Actual start:", repr(content[start_idx:start_idx+200]))