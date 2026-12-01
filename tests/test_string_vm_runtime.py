#!/usr/bin/env python3
"""Differential and capability regression tests for the active Python String VM."""

import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

import leviathan


ROOT = Path(__file__).resolve().parents[1]
LUAU = ROOT / "vendor" / "luraph" / "bin" / "luau.exe"
PRESETS = ("fast", "balanced", "strong", "extreme", "maximum")


def run_luau(source, timeout=20):
    fd, path = tempfile.mkstemp(suffix=".lua")
    os.close(fd)
    try:
        Path(path).write_text(source, encoding="utf-8")
        proc = subprocess.run(
            [str(LUAU), path],
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        return proc.returncode, proc.stdout, proc.stderr
    finally:
        os.unlink(path)


def obfuscate(source, preset="maximum", seed=42):
    ok, output, stats = leviathan.obfuscate(
        source, {"preset": preset, "seed": seed}
    )
    if not ok:
        raise AssertionError(f"obfuscation failed for {preset}: {output}")
    return output, stats


def chunk_probe(chunk):
    """Run a chunk with nil-containing arguments and expose exact return counts."""
    return (
        f"local f, err = loadstring({json.dumps(ensure_ascii=False, obj=chunk)})\n"
        "if not f then error(err, 0) end\n"
        "local r = table.pack(f(11, nil, 33))\n"
        "local out = {tostring(r.n)}\n"
        "for i = 1, r.n do\n"
        "    local v = r[i]\n"
        "    out[#out + 1] = type(v) .. ':' .. tostring(v)\n"
        "end\n"
        "print('__returns__' .. table.concat(out, '|'))\n"
    )


def blocked_environment_probe(chunk, blocked):
    """Hide one global through a proxy environment without fabricating a fallback."""
    return (
        f"local f, err = loadstring({json.dumps(ensure_ascii=False, obj=chunk)})\n"
        "if not f then error(err, 0) end\n"
        f"local blocked = {json.dumps(ensure_ascii=False, obj=blocked)}\n"
        "local env = setmetatable({}, {__index = function(_, key)\n"
        "    if key == blocked then return nil end\n"
        "    return _G[key]\n"
        "end})\n"
        "setfenv(f, env)\n"
        "f()\n"
    )


def coroutine_probe(chunk):
    return (
        f"local f, err = loadstring({json.dumps(ensure_ascii=False, obj=chunk)})\n"
        "if not f then error(err, 0) end\n"
        "local co = coroutine.create(function() return f(11, nil, 33) end)\n"
        "for step = 1, 2 do\n"
        "    local r = table.pack(coroutine.resume(co))\n"
        "    local out = {tostring(r.n)}\n"
        "    for i = 1, r.n do out[#out + 1] = type(r[i]) .. ':' .. tostring(r[i]) end\n"
        "    print('__resume__' .. step, table.concat(out, '|'))\n"
        "end\n"
    )


def error_object_probe(chunk):
    return (
        f"local f, err = loadstring({json.dumps(ensure_ascii=False, obj=chunk)})\n"
        "if not f then error(err, 0) end\n"
        "local ok, value = pcall(f)\n"
        "print('__error_object__', ok, type(value), type(value) == 'table' and value.code or -1)\n"
    )


def debug_environment_probe(chunk):
    """Provide stateful debug hooks and expose their state after chunk exit."""
    return (
        "local active = nil\n"
        "local mock = {}\n"
        "function mock.sethook(hook, mask, count)\n"
        "    local previous = active\n"
        "    active = hook\n"
        "    return previous\n"
        "end\n"
        "function mock.gethook() return active end\n"
        f"local f, err = loadstring({json.dumps(ensure_ascii=False, obj=chunk)})\n"
        "if not f then error(err, 0) end\n"
        "local env = setmetatable({debug = mock}, {__index = _G})\n"
        "setfenv(f, env)\n"
        "local ok, message = pcall(f)\n"
        "print('__completion__', ok, type(active))\n"
        "if not ok then print('__error__', message) end\n"
    )


class DifferentialMixin:
    def assert_chunk_equivalent(self, source, preset="maximum", seed=42):
        original = run_luau(chunk_probe(source))
        self.assertEqual(
            original[0], 0, f"original failed: {original[2]}\n{source}"
        )
        output, _ = obfuscate(source, preset, seed)
        protected = run_luau(chunk_probe(output))
        self.assertEqual(
            protected[0],
            0,
            f"obfuscated failed for {preset}: {protected[2]}\n{source}",
        )
        self.assertEqual(
            protected[1],
            original[1],
            f"observable mismatch for {preset}\nSOURCE:\n{source}",
        )
        return output


class CallSemanticsTests(DifferentialMixin, unittest.TestCase):
    REQUIRED_CASES = {
        "add": """
local function add(a, b)
    return a + b
end
assert(add(10, 20) == 30)
print('add-ok')
""",
        "multiple_returns_with_nil": """
local function source()
    return 10, 20, nil, 40
end
local function consume(a, b, c, d)
    assert(a == 10)
    assert(b == 20)
    assert(c == nil)
    assert(d == 40)
end
consume(source())
print('multiple-ok')
""",
        "vararg_forwarding": """
local function forward(...)
    return ...
end
local a, b, c = forward(10, nil, 30)
assert(a == 10)
assert(b == nil)
assert(c == 30)
print('vararg-ok')
""",
        "closure_upvalue": """
local function create()
    local value = 0
    return function()
        value += 1
        return value
    end
end
local counter = create()
assert(counter() == 1)
assert(counter() == 2)
assert(counter() == 3)
print('closure-ok')
""",
    }

    def test_required_cases_across_presets(self):
        for preset in PRESETS:
            for name, source in self.REQUIRED_CASES.items():
                with self.subTest(preset=preset, case=name):
                    self.assert_chunk_equivalent(source, preset)

    def test_top_level_multiple_returns(self):
        self.assert_chunk_equivalent("return 10, nil, 30")

    def test_top_level_single_nil_return(self):
        self.assert_chunk_equivalent("return nil")

    def test_top_level_zero_returns(self):
        self.assert_chunk_equivalent("print('zero-return')")

    def test_chunk_varargs_and_returns(self):
        self.assert_chunk_equivalent(
            "local a, b, c = ...; print(a, b, c); return c, b, a"
        )

    def test_top_level_yield_and_resume_preserves_values(self):
        source = "local a, b, c = ...; coroutine.yield(a, b, c); return c, b, a"
        original = run_luau(coroutine_probe(source))
        output, _ = obfuscate(source)
        protected = run_luau(coroutine_probe(output))
        self.assertEqual(original[0], 0, original[2])
        self.assertEqual(protected[0], 0, protected[2])
        self.assertEqual(protected[1], original[1])

    def test_non_string_error_object_is_preserved(self):
        source = "error({code = 42}, 0)"
        original = run_luau(error_object_probe(source))
        output, _ = obfuscate(source)
        protected = run_luau(error_object_probe(output))
        self.assertEqual(original[0], 0, original[2])
        self.assertEqual(protected[0], 0, protected[2])
        self.assertEqual(protected[1], original[1])
        self.assertIn("false\ttable\t42", protected[1])

    def test_callable_table_and_colon_method(self):
        self.assert_chunk_equivalent(
            """
local callable = setmetatable({base = 4}, {
    __call = function(self, value) return self.base + value end
})
local object = {base = 7}
function object:add(value) return self.base + value end
assert(callable(6) == 10)
assert(object:add(5) == 12)
print('callable-method-ok')
"""
        )

    def test_table_higher_order_nested_and_recursive_calls(self):
        self.assert_chunk_equivalent(
            """
local functions = {}
functions.identity = function(value) return value end
local function factory()
    return functions.identity
end
local function fib(n)
    if n < 2 then return n end
    return fib(n - 1) + fib(n - 2)
end
assert(factory()('ok') == 'ok')
assert(fib(10) == 55)
assert(functions.identity(functions.identity(42)) == 42)
print('higher-order-ok')
"""
        )

    def test_native_calls_and_explicit_nil_count(self):
        self.assert_chunk_equivalent(
            """
local function none() end
local function one_nil() return nil end
local function count(...) return select('#', ...) end
assert(count(none()) == 0)
assert(count(one_nil()) == 1)
assert(count(string.byte('ABC', 1, 3)) == 3)
assert(math.max(1, 9, 3) == 9)
print('native-count-ok')
"""
        )

    def test_errors_do_not_corrupt_later_calls(self):
        self.assert_chunk_equivalent(
            """
local function recurse(n)
    if n == 0 then error('expected-error') end
    return recurse(n - 1)
end
local ok, message = pcall(recurse, 4)
assert(not ok and string.find(message, 'expected-error', 1, true))
local function after() return 8, nil, 9 end
local a, b, c = after()
assert(a == 8 and b == nil and c == 9)
print('error-recovery-ok')
"""
        )


class EnvironmentTests(DifferentialMixin, unittest.TestCase):
    def test_replay_guard_does_not_mutate_user_global(self):
        self.assert_chunk_equivalent(
            "print('inside', _RAN == nil); _RAN = 'payload'; return _RAN"
        )

    def test_dynamic_global_resolution_and_mutation(self):
        self.assert_chunk_equivalent(
            """
print('before', LEVIATHAN_DIFF_GLOBAL == nil)
LEVIATHAN_DIFF_GLOBAL = 41
local function read_global() return LEVIATHAN_DIFF_GLOBAL end
LEVIATHAN_DIFF_GLOBAL = LEVIATHAN_DIFF_GLOBAL + 1
assert(read_global() == 42)
print('after', LEVIATHAN_DIFF_GLOBAL)
LEVIATHAN_DIFF_GLOBAL = nil
"""
        )

    def test_global_libraries_remain_dynamic_in_payload(self):
        self.assert_chunk_equivalent(
            """
LEVIATHAN_TEST_LIB = {get = function() return 'original' end}
local original = LEVIATHAN_TEST_LIB.get
LEVIATHAN_TEST_LIB.get = function() return original() .. '-dynamic' end
assert(LEVIATHAN_TEST_LIB.get() == 'original-dynamic')
LEVIATHAN_TEST_LIB = nil
print('dynamic-library-ok')
"""
        )


class RobloxMockTests(DifferentialMixin, unittest.TestCase):
    def test_roblox_api_shapes_with_real_luau_calls(self):
        self.assert_chunk_equivalent(
            """
local Players = {LocalPlayer = {Name = 'PlayerOne'}}
function Players:GetService(name)
    assert(self == Players)
    if name == 'Players' then return self end
    return nil
end
game = {GetService = function(self, name)
    assert(self == game)
    return Players:GetService(name)
end}
workspace = {children = {}}
function workspace:FindFirstChild(name)
    return self.children[name]
end
Instance = {new = function(className)
    assert(className == 'Part')
    return {ClassName = className}
end}
local player = game:GetService('Players').LocalPlayer
local object = Instance.new('Part')
object.Name = 'Example'
object.Parent = workspace
workspace.children[object.Name] = object
assert(workspace:FindFirstChild('Example') == object)
local ok = pcall(function() error('missing-service') end)
assert(not ok)
print(player.Name, object.Name, object.Parent == workspace)
game, workspace, Instance = nil, nil, nil
"""
        )


class RuntimeStateTests(unittest.TestCase):
    def test_debug_monitor_does_not_self_trip_and_is_cleaned_up(self):
        source = "print('hook-payload')"
        original = run_luau(debug_environment_probe(source))
        output, _ = obfuscate(source)
        protected = run_luau(debug_environment_probe(output))
        self.assertEqual(original[0], 0, original[2])
        self.assertEqual(protected[0], 0, protected[2])
        self.assertEqual(protected[1], original[1])
        self.assertIn("__completion__\ttrue\tnil", protected[1])

    def test_debug_monitor_is_cleaned_up_after_error(self):
        output, _ = obfuscate("error('payload-error', 0)")
        protected = run_luau(debug_environment_probe(output))
        self.assertEqual(protected[0], 0, protected[2])
        self.assertIn("__completion__\tfalse\tnil", protected[1])
        self.assertIn("payload-error", protected[1])

    def test_payload_owned_hook_is_not_cleared(self):
        source = "debug.sethook(function() end, '', 10); print('payload-hook')"
        original = run_luau(debug_environment_probe(source))
        output, _ = obfuscate(source)
        protected = run_luau(debug_environment_probe(output))
        self.assertEqual(original[0], 0, original[2])
        self.assertEqual(protected[0], 0, protected[2])
        self.assertEqual(protected[1], original[1])
        self.assertIn("__completion__\ttrue\tfunction", protected[1])


class CompatibilityTests(DifferentialMixin, unittest.TestCase):
    def test_unused_os_and_utf8_are_not_required(self):
        source = "print('capability-ok')"
        output, _ = obfuscate(source)
        for capability in ("os", "utf8", "debug"):
            with self.subTest(capability=capability):
                result = run_luau(blocked_environment_probe(output, capability))
                self.assertEqual(result[0], 0, result[2])
                self.assertEqual(result[1], "capability-ok\n")

    def test_required_capabilities_fail_predictably(self):
        output, _ = obfuscate("print('unreachable')")
        for capability in ("string", "table", "math", "bit32", "loadstring", "pcall", "getfenv", "setfenv"):
            with self.subTest(capability=capability):
                result = run_luau(blocked_environment_probe(output, capability))
                self.assertNotEqual(result[0], 0)
                self.assertIn(
                    f"Leviathan String VM requires {capability}", result[2]
                )

    def test_decoder_round_trips_every_variant_and_unicode(self):
        plain = ("ASCII\x00héllo wörld — ünïcode ✓ 日本語" * 20).encode("utf-8")
        rng = leviathan.RNG(1234)
        for variant in range(3):
            for mult, add in zip(leviathan.MULTIPLIERS, leviathan.ADDENDS):
                with self.subTest(variant=variant, mult=mult, add=add):
                    secret = rng.randint(0, 255)
                    rot = rng.randint(0, 255)
                    encrypted = leviathan.encrypt_bytes(
                        plain, secret, variant, mult, add, rot
                    )
                    self.assertEqual(
                        leviathan.decrypt_bytes(
                            encrypted, secret, variant, mult, add, rot
                        ),
                        plain,
                    )

    def test_unicode_payload_is_byte_identical(self):
        self.assert_chunk_equivalent(
            "local s = 'héllo wörld — ünïcode ✓ 日本語'; print(#s, s)"
        )


class CompilerRegressionTests(DifferentialMixin, unittest.TestCase):
    def test_semicolon_source_with_transforms(self):
        source = "local x = 1; local y = 2; print(x + y);"
        for preset in PRESETS:
            with self.subTest(preset=preset):
                self.assert_chunk_equivalent(source, preset)

    def test_transform_name_factory_methods(self):
        factory = leviathan.NameFactory(leviathan.RNG(1))
        first = factory.new_var("state")
        second = factory.new_func("dispatch")
        self.assertRegex(first, r"^[A-Za-z_][A-Za-z0-9_]*$")
        self.assertRegex(second, r"^[A-Za-z_][A-Za-z0-9_]*$")
        self.assertNotEqual(first, second)

    def test_stats_describe_returned_build(self):
        _, stats = obfuscate("print('stats')")
        self.assertEqual(stats.preset, "maximum")
        self.assertEqual(stats.vm, "program-vm")
        self.assertGreater(stats.output_bytes, 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
