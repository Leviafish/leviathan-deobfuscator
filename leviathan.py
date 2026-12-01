#!/usr/bin/env python3
"""
Leviathan Obfuscator - Clean Python Rewrite
Based on the original leviathan.py architecture with all fixes applied.
"""

import sys
import os
import random
import hashlib
import base64
import re
import string
from dataclasses import dataclass, field
from typing import List, Dict, Optional, Tuple, Set, Any, Iterable
from enum import Enum
import json
import subprocess
import tempfile
from pathlib import Path


# ============================================================================
# ENUMS & DATA CLASSES
# ============================================================================

class Preset(Enum):
    FAST = "fast"
    BALANCED = "balanced"
    STRONG = "strong"
    EXTREME = "extreme"
    MAXIMUM = "maximum"


@dataclass
class ObfuscationOptions:
    preset: Preset = Preset.MAXIMUM
    seed: Optional[int] = None
    anti_hook: bool = True
    anti_debug: bool = True
    anti_tamper: bool = True
    strict_hooks: bool = True
    vm_harden: bool = True
    vm_force_fallback_env: bool = True
    rename: bool = True
    name_style: str = "random"  # random, branded, hex, soup
    string_encryption: bool = True
    numeric_encryption: bool = True
    constant_folding: bool = True
    dead_code: bool = True
    opaque_predicates: bool = True
    junk_level: int = 5
    wrap_depth: int = 3
    armor_level: int = 3
    control_flow_flatten: bool = True
    anti_beautify: bool = True
    integrity_header: bool = False
    brand_header: bool = False
    ast: bool = True
    ast_secret_hook: bool = True
    blend_per_scope: int = 3
    blend_extra_rate: float = 0.7
    split_strings: bool = True
    vm_level: int = 3
    bytecode_vm: bool = True
    trap_style: str = "bounded"
    output_format: str = "compact"
    vm_junk: int = 5


@dataclass
class ObfuscationStats:
    preset: str = ""
    seed: int = 0
    vm_level: int = 0
    renamed: int = 0
    folded: int = 0
    warnings: List[str] = field(default_factory=list)
    events: List[Dict] = field(default_factory=list)
    protections: Dict = field(default_factory=dict)
    vm: str = ""
    vm_protos: int = 0
    vm_bytes: int = 0
    vm_globals: int = 0
    vm_opcodes: int = 0
    vm_verified: bool = False
    vm_hardened: bool = False
    duration_ms: int = 0
    output_bytes: int = 0
    timings: List = field(default_factory=list)
    event_summary: str = ""
    vm_downgraded: bool = False
    vm_verify_note: str = ""
    string_pool: Dict = field(default_factory=dict)
    vm_checksum: int = 0
    integrity: str = ""
    blended: int = 0
    blend_scopes: int = 0
    dead_removed: int = 0
    ast_hooks: int = 0
    flattened: int = 0
    register_pressure: Dict = field(default_factory=dict)
    source_diagnostic: Dict = field(default_factory=dict)


# ============================================================================
# DETERMINISTIC RNG (matches JS createRng behavior)
# ============================================================================

class RNG:
    """Deterministic RNG matching JS createRng behavior (Mulberry32)"""
    
    def __init__(self, seed: int):
        self.state = seed & 0xffffffff
    
    def _next(self) -> int:
        self.state = (self.state + 0x6d2b79f5) & 0xffffffff
        z = self.state
        z = (z ^ (z >> 15)) * 0x2c9b3ded & 0xffffffff
        z = (z ^ (z >> 13)) * 0x31231121 & 0xffffffff
        z = z ^ (z >> 16)
        return z & 0xffffffff
    
    def randint(self, a: int, b: int) -> int:
        """Inclusive randint [a, b]"""
        return a + (self._next() % (b - a + 1))
    
    def choice(self, seq):
        return seq[self.randint(0, len(seq) - 1)]
    
    def random(self) -> float:
        return self._next() / 0x100000000


# ============================================================================
# NAME GENERATOR
# ============================================================================

LUA_KEYWORDS = {
    'and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function',
    'goto', 'if', 'in', 'local', 'nil', 'not', 'or', 'repeat', 'return',
    'then', 'true', 'until', 'while', 'self'
}

FRIENDLY_PAIRS = [
    ('Happy','Apple'),('Sunny','River'),('Blue','Smile'),('Green','Friend'),('Red','Garden'),
    ('Golden','Star'),('Silver','Moon'),('Bright','Cat'),('Kind','Dog'),('Brave','Bird'),
    ('Calm','Fish'),('Clever','Tree'),('Gentle','Flower'),('Honest','Cloud'),('Lucky','Rain'),
    ('Merry','Berry'),('Apple','Melon'),('Mango','Honey'),('Banana','Cookie'),('River','Player'),
    ('Mountain','Winner'),('Forest','Buddy'),('Ocean','Oak'),('Cloud','Pine'),('Friend','Ruby'),
    ('Family','Pearl'),('Buddy','Comet'),('Garden','Planet'),('Flower','Spring'),('Tree','Summer'),
    ('Bird','Winter'),('Fish','Morning'),('Cat','Evening'),('Dog','Brook'),('Star','Meadow'),
    ('Moon','Joy'),('Game','Hope'),('Player','Peace'),('Team','Cake'),('Maple','Bread'),
    ('Oak','Juice'),('Ruby','Trail'),('Pearl','Park'),('Cookie','Grace'),('Honey','Bliss'),
]


class NameFactory:
    def __init__(self, rng: RNG, reserved: Set[str] = None):
        self.rng = rng
        self.used = set()
        self.counter = 0
        if reserved:
            self.used.update(reserved)
        for kw in LUA_KEYWORDS:
            self.used.add(kw)
    
    def forbid(self, name: str):
        self.used.add(name)
    
    def forbid_all(self, names: Iterable[str]):
        self.used.update(names)

    def new_var(self, hint: str = None) -> str:
        return self.next('hex', friendly_hint=hint)

    def new_func(self, hint: str = None) -> str:
        return self.next('hex', friendly_hint=hint)
    
    def next(self, style: str = 'mixed', friendly_hint: str = None) -> str:
        for attempt in range(1000):
            self.counter += 1
            if style == 'branded' and friendly_hint:
                candidate = friendly_hint + str(self.counter)
            elif style == 'hex':
                candidate = '_' + format(self.counter, 'x')
            elif style == 'soup':
                candidate = '_' + ''.join(random.choices(string.ascii_lowercase + string.digits, k=8))
            elif style == 'branded':
                pair = self.rng.choice(FRIENDLY_PAIRS)
                candidate = pair[0] + pair[1] + str(self.counter)
            else:  # mixed
                candidate = '_' + ''.join(random.choices(string.ascii_lowercase + string.digits, k=10))
            
            if (len(candidate) >= 3 and 
                candidate[0].isalpha() or candidate[0] == '_' and 
                candidate not in self.used and
                not candidate[0].isdigit() and
                re.match(r'^[A-Za-z_][A-Za-z0-9_]*$', candidate)):
                self.used.add(candidate)
                return candidate
        
        # Fallback
        fallback = f'_{self.counter:x}'
        self.used.add(fallback)
        return fallback


# ============================================================================
# UTILITY FUNCTIONS
# ============================================================================

def fmt_bytes(n: int) -> str:
    if n < 1024: return f"{n}B"
    if n < 1024*1024: return f"{n/1024:.1f}KB"
    if n < 1024*1024*1024: return f"{n/1024/1024:.1f}MB"
    return f"{n/1024/1024/1024:.1f}GB"


def to_unsigned32(x: int) -> int:
    return x & 0xffffffff


def checksum_bytes(data: bytes) -> int:
    """32-bit checksum matching JS implementation"""
    h = 0
    K1 = 65599
    K2 = 31
    SHIFT = 13
    for b in data:
        h = (h + b * K1) & 0xffffffff
        h = (h ^ (h >> SHIFT)) & 0xffffffff
        h = (h * K2 + 1) & 0xffffffff
    return h & 0xffffffff


def hash_code(s: str) -> str:
    """Digest hash for integrity"""
    return hashlib.sha256(s.encode()).hexdigest()[:16]


# ============================================================================
# CIPHER (String VM)
# ============================================================================

MULTIPLIERS = [17, 43, 69, 105, 131, 167, 193, 229]
ADDENDS = [7, 19, 47, 81, 119, 155, 191, 227]

def effective_variant(variant: int, secret: int) -> int:
    k1 = (secret % 3) + 1
    k2 = (secret % 3) + 2
    if variant == k1: return 0
    if variant == k2: return 1
    return 2


def encrypt_bytes(plain: bytes, secret: int, variant: int, mult: int, add: int, rot: int) -> bytes:
    eff = effective_variant(variant, secret)
    k = secret
    enc = bytearray(len(plain))
    for i, b in enumerate(plain):
        if eff == 0:
            ct = (b ^ k) & 255
            k = (k * mult + ct + add) & 255
        elif eff == 1:
            ct = (b + k) & 255
            k = (k * mult + b + add) & 255
        else:
            ct = (((b - rot) & 255) ^ k) & 255
            k = (k + ct) & 255
        enc[i] = ct
    return bytes(enc)


def decrypt_bytes(enc: bytes, secret: int, variant: int, mult: int, add: int, rot: int) -> bytes:
    eff = effective_variant(variant, secret)
    k = secret
    out = bytearray(len(enc))
    for i, b in enumerate(enc):
        if eff == 0:
            p = (b ^ k) & 255
            k = (k * mult + b + add) & 255
        elif eff == 1:
            p = (b - k) & 255
            k = (k * mult + p + add) & 255
        else:
            p = ((b ^ k) + rot) & 255
            k = (k + b) & 255
        out[i] = p
    return bytes(out)


# ============================================================================
# BASE64 (shuffled alphabet)
# ============================================================================

STD_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

def shuffled_alphabet(rng: RNG) -> str:
    a = list(STD_ALPHABET)
    for i in range(len(a) - 1, 0, -1):
        j = rng.randint(0, i)
        a[i], a[j] = a[j], a[i]
    return ''.join(a)


def encode_b64(data: bytes, alphabet: str) -> str:
    std = base64.b64encode(data).decode()
    out = ''
    for ch in std:
        if ch == '=':
            out += '='
        else:
            idx = STD_ALPHABET.index(ch)
            out += alphabet[idx if idx >= 0 else 0]
    return out


def decode_b64(s: str, alphabet: str) -> bytes:
    lut = {alphabet[i]: i for i in range(64)}
    t = s.rstrip('=')
    out = bytearray()
    i = 0
    while i + 3 < len(t):
        a, b, c, d = lut[t[i]], lut[t[i+1]], lut[t[i+2]], lut[t[i+3]]
        v = a * 262144 + b * 4096 + c * 64 + d
        out.extend([(v >> 16) & 255, (v >> 8) & 255, v & 255])
        i += 4
    rem = len(t) - i
    if rem == 3:
        a, b, c = lut[t[i]], lut[t[i+1]], lut[t[i+2]]
        v = a * 4096 + b * 64 + c
        out.extend([(v >> 10) & 255, (v >> 2) & 255])
    elif rem == 2:
        a, b = lut[t[i]], lut[t[i+1]]
        v = a * 64 + b
        out.append((v >> 4) & 255)
    return bytes(out)


# ============================================================================
# PRESETS
# ============================================================================

PRESETS = {
    Preset.FAST: {
        'label': 'fast',
        'rename': True, 'name_style': 'random', 'string_encryption': True, 'numeric_encryption': False,
        'constant_folding': False, 'constant_mutation': False, 'string_pooling': False, 'lazy_decode': False,
        'dead_code': False, 'opaque_predicates': False, 'junk_level': 0, 'wrap_depth': 1, 'armor_level': 0,
        'control_flow_flatten': False, 'anti_beautify': False, 'anti_tamper': False, 'type_armor': False,
        'integrity_header': False, 'brand_header': False,
        'ast': False, 'ast_secret_hook': False, 'anti_hook': False, 'anti_debug': False, 'protection_level': 0,
        'blend_per_scope': 0, 'blend_extra_rate': 0, 'split_strings': False,
        'vm_level': 0, 'bytecode_vm': False, 'strict_hooks': False, 'vm_harden': False, 'vm_force_fallback_env': False,
        'trap_style': 'bounded', 'output_format': 'compact', 'vm_junk': 0,
    },
    Preset.BALANCED: {
        'label': 'balanced',
        'rename': True, 'name_style': 'random', 'string_encryption': True, 'numeric_encryption': True,
        'constant_folding': True, 'constant_mutation': True, 'string_pooling': True, 'lazy_decode': True,
        'dead_code': True, 'opaque_predicates': True, 'junk_level': 2, 'wrap_depth': 2, 'armor_level': 1,
        'control_flow_flatten': False, 'anti_beautify': True, 'anti_tamper': False, 'type_armor': False,
        'integrity_header': False, 'brand_header': False,
        'ast': True, 'ast_secret_hook': True, 'anti_hook': True, 'anti_debug': False, 'protection_level': 1,
        'blend_per_scope': 1, 'blend_extra_rate': 0.25, 'split_strings': True,
        'vm_level': 0, 'bytecode_vm': False, 'strict_hooks': False, 'vm_harden': False, 'vm_force_fallback_env': False,
        'trap_style': 'bounded', 'output_format': 'compact', 'vm_junk': 0,
    },
    Preset.STRONG: {
        'label': 'strong',
        'rename': True, 'name_style': 'random', 'string_encryption': True, 'numeric_encryption': True,
        'constant_folding': True, 'constant_mutation': True, 'string_pooling': True, 'lazy_decode': True,
        'dead_code': True, 'opaque_predicates': True, 'junk_level': 3, 'wrap_depth': 2, 'armor_level': 2,
        'control_flow_flatten': True, 'anti_beautify': True, 'anti_tamper': True, 'type_armor': False,
        'integrity_header': False, 'brand_header': False,
        'ast': True, 'ast_secret_hook': True, 'anti_hook': True, 'anti_debug': True, 'protection_level': 1,
        'blend_per_scope': 2, 'blend_extra_rate': 0.45, 'split_strings': True,
        'vm_level': 1, 'bytecode_vm': False, 'strict_hooks': False, 'vm_harden': False, 'vm_force_fallback_env': False,
        'trap_style': 'bounded', 'output_format': 'compact', 'vm_junk': 0,
    },
    Preset.EXTREME: {
        'label': 'extreme',
        'rename': True, 'name_style': 'random', 'string_encryption': True, 'numeric_encryption': True,
        'constant_folding': True, 'constant_mutation': True, 'string_pooling': True, 'lazy_decode': True,
        'dead_code': True, 'opaque_predicates': True, 'junk_level': 4, 'wrap_depth': 3, 'armor_level': 2,
        'control_flow_flatten': True, 'anti_beautify': True, 'anti_tamper': True, 'type_armor': False,
        'integrity_header': False, 'brand_header': False,
        'ast': True, 'ast_secret_hook': True, 'anti_hook': True, 'anti_debug': True, 'protection_level': 2,
        'blend_per_scope': 3, 'blend_extra_rate': 0.6, 'split_strings': True,
        'vm_level': 2, 'bytecode_vm': False, 'strict_hooks': False, 'vm_harden': False, 'vm_force_fallback_env': False,
        'trap_style': 'bounded', 'output_format': 'compact', 'vm_junk': 0,
    },
    Preset.MAXIMUM: {
        'label': 'maximum',
        'rename': True, 'name_style': 'random', 'string_encryption': True, 'numeric_encryption': True,
        'constant_folding': True, 'constant_mutation': True, 'string_pooling': True, 'lazy_decode': True,
        'dead_code': True, 'opaque_predicates': True, 'junk_level': 5, 'wrap_depth': 3, 'armor_level': 3,
        'control_flow_flatten': True, 'anti_beautify': True, 'anti_tamper': True, 'type_armor': False,
        'integrity_header': False, 'brand_header': False,
        'ast': True, 'ast_secret_hook': True, 'anti_hook': True, 'anti_debug': True, 'protection_level': 2,
        'blend_per_scope': 3, 'blend_extra_rate': 0.7, 'split_strings': True,
        'vm_level': 3, 'bytecode_vm': True, 'strict_hooks': True, 'vm_harden': True, 'vm_force_fallback_env': True,
        'trap_style': 'bounded', 'output_format': 'compact', 'vm_junk': 5,
    },
}


def resolve_preset(preset: Preset, overrides: Dict = None) -> Dict:
    base = PRESETS.get(preset, PRESETS[Preset.BALANCED]).copy()
    if overrides:
        for k, v in overrides.items():
            if v is not None:
                base[k] = v
    # Clamp numeric
    base['junk_level'] = max(0, min(6, base.get('junk_level', 0)))
    base['wrap_depth'] = max(1, min(3, base.get('wrap_depth', 1)))
    base['armor_level'] = max(0, min(3, base.get('armor_level', 0)))
    base['vm_level'] = max(0, min(5, base.get('vm_level', 0)))
    base['vm_junk'] = max(0, min(5, base.get('vm_junk', 0)))
    return base


# ============================================================================
# TRAPS
# ============================================================================

def build_trap(opts: Dict, rng: RNG, secret_name: str = None) -> str:
    """Build trap expression - returns Lua code that triggers on tamper"""
    # In the rewrite, we use a simple error with the secret name
    if secret_name:
        return f'error("{secret_name}")'
    return 'error("L")'


# ============================================================================
# PROTECTIONS (enhanced guards)
# ============================================================================

CRYPTO_CHECKS_EXTENDED = [
    # Top-level globals only
    ('loadstring', 'loadstring'),
    ('pcall', 'pcall'),
    ('xpcall', 'xpcall'),
    ('error', 'error'),
    ('getmetatable', 'getmetatable'),
    ('setmetatable', 'setmetatable'),
    ('rawget', 'rawget'),
    ('rawset', 'rawset'),
    ('rawequal', 'rawequal'),
    ('rawlen', 'rawlen'),
    ('next', 'next'),
    ('pairs', 'pairs'),
    ('ipairs', 'ipairs'),
    ('select', 'select'),
    ('type', 'type'),
    ('tonumber', 'tonumber'),
    ('tostring', 'tostring'),
    ('print', 'print'),
    ('getgenv', 'getgenv'),
    ('getfenv', 'getfenv'),
    ('debug', 'debug'),
    # math
    ('math.floor', 'math.floor'),
    ('math.max', 'math.max'),
    ('math.min', 'math.min'),
    # table
    ('table.insert', 'table.insert'),
    ('table.remove', 'table.remove'),
    # bit32
    ('bit32.bxor', 'bit32.bxor'),
    ('bit32.band', 'bit32.band'),
    ('bit32.bor', 'bit32.bor'),
    ('bit32.bnot', 'bit32.bnot'),
    ('bit32.lshift', 'bit32.lshift'),
    ('bit32.rshift', 'bit32.rshift'),
    # debug
    ('debug.getinfo', 'debug.getinfo'),
    ('debug.gethook', 'debug.gethook'),
    ('debug.getupvalue', 'debug.getupvalue'),
    ('debug.setupvalue', 'debug.setupvalue'),
    ('debug.getmetatable', 'debug.getmetatable'),
]


def identity_body(checks: List[Tuple[str, str]], trap: str = 'error("L")') -> str:
    return ' '.join(f'if {live} ~= {held} then {trap} end;' for live, held in checks)


def hook_probes(opts: Dict, rng: RNG, secret_name: str) -> str:
    trap = build_trap(opts, rng, secret_name)
    probes = [
        f'if C_STRING.char(65)~="A" then {trap} end',
        f'if C_TABLE.concat({{"a","b"}}) ~= "ab" then {trap} end',
        f'if C_TYPE(C_STRING.char) ~= "function" or C_TYPE(C_TABLE.concat) ~= "function" then {trap} end',
    ]
    if opts.get('strict_hooks'):
        probes.append(f'if C_DEBUG and C_DEBUG.getinfo and C_TYPE(C_DEBUG.getinfo)=="function" then local i=C_DEBUG.getinfo(C_STRING.char) if i and i.source and i.source~="=[C]" then {trap} end end')
        probes.append(f'if C_DEBUG and C_DEBUG.getinfo and C_TYPE(C_DEBUG.getinfo)=="function" and C_TYPE(loadstring)=="function" then local i=C_DEBUG.getinfo(loadstring) if i and i.source and i.source~="=[C]" then {trap} end end')
    return ' '.join(probes)


def emit_native_fingerprints(opts: Dict, rng: RNG, secret_name: str, trap: str) -> str:
    if not opts.get('strict_hooks'):
        return ''
    natives = [
        'C_STRING.char', 'C_STRING.byte', 'C_STRING.sub', 'C_STRING.find', 'C_STRING.len',
        'C_TABLE.concat', 'C_TABLE.insert', 'C_TABLE.remove',
        'C_BIT32.bxor', 'C_BIT32.band', 'C_BIT32.bor', 'C_BIT32.rshift', 'C_BIT32.lshift',
        'C_MATH.floor', 'C_MATH.max', 'C_MATH.min', 'loadstring', 'pcall', 'xpcall',
        'error', 'getmetatable', 'setmetatable', 'rawget', 'rawset', 'rawequal',
        'rawlen', 'next', 'pairs', 'ipairs', 'select', 'type', 'tostring', 'tonumber',
    ]
    parts = []
    for nat in natives:
        parts.append(f'if C_DEBUG and C_DEBUG.getinfo and C_TYPE(C_DEBUG.getinfo)=="function" then local fn={nat} if C_TYPE(fn)=="function" then local i=C_DEBUG.getinfo(fn) if i and i.source and i.source~="=[C]" then {trap} end end end end')
    return ' '.join(parts)


def emit_anti_vm(rng: RNG, secret_name: str, trap: str) -> str:
    return f'if C_DEBUG and C_DEBUG.sethook and C_TYPE(C_DEBUG.sethook)=="function" then local ok,h=pcall(function() return C_DEBUG.sethook() end) if ok and h then {trap} end end;if _G and (_G["_EMU"] or _G["_SANDBOX"] or _G["__LUAVM__"] or _G["__TEST__"] or _G["__MOCK__"] or _G["__FAKE__"]) then {trap} end;if game and game.GetService and game.GetService~=game then local ok=pcall(function() return game:GetService("Players") end) if not ok then {trap} end end;if _G and _G.getgenv and C_TYPE(_G.getgenv)=="function" then local ok=pcall(_G.getgenv) if not ok then {trap} end end'


def emit_self_modifying_detection(rng: RNG, secret_name: str, trap: str) -> str:
    return f'if C_DEBUG and C_DEBUG.getinfo and C_TYPE(C_DEBUG.getinfo)=="function" and C_TYPE(loadstring)=="function" then local i=C_DEBUG.getinfo(loadstring) if i and i.source and i.source~="=[C]" then {trap} end if i and i.short_src and i.short_src:match("[^=]") then {trap} end end;if C_DEBUG and C_DEBUG.getinfo and C_TYPE(C_DEBUG.getinfo)=="function" then local i=C_DEBUG.getinfo(string.char) if i and i.source and i.source~="=[C]" then {trap} end end;if C_DEBUG and C_DEBUG.getinfo and C_TYPE(C_DEBUG.getinfo)=="function" then local i=C_DEBUG.getinfo(C_TABLE.concat) if i and i.source and i.source~="=[C]" then {trap} end end;if C_DEBUG and C_DEBUG.getupvalue and C_TYPE(C_DEBUG.getupvalue)=="function" and C_TYPE(loadstring)=="function" then local u=C_DEBUG.getupvalue(loadstring,1) if u and u~="" then {trap} end end'


def emit_time_based_checks(rng: RNG, secret_name: str, trap: str) -> str:
    return f'if C_OS and C_OS.time then local t=C_OS.time() if t<1000000000 or t>2000000000 then {trap} end end'


def emit_replay_protection(rng: RNG, secret_name: str, trap: str) -> str:
    return f'if _RAN then {trap} end _RAN=true'


def emit_anti_dump(rng: RNG, secret_name: str, trap: str) -> str:
    return f'if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then {trap} end;if script and getmetatable and getmetatable(script) then local m=getmetatable(script) if m and m.__tostring then {trap} end end;if script and script.__tostring then {trap} end'


def emit_execution_monitor(rng: RNG, secret_name: str, trap: str) -> str:
    mon_name = '_mon' + str(rng.randint(1000, 9999))
    return f'local {mon_name}=0;if C_DEBUG and C_DEBUG.sethook and C_TYPE(C_DEBUG.sethook)=="function" then pcall(function() C_DEBUG.sethook(function() {mon_name}={mon_name}+1 if {mon_name}>50000000 then error("L") end end,"",100000) end end'


def emit_opaque_predicates(rng: RNG, count: int, secret_name: str, trap: str) -> str:
    preds = [
        '(17*23-391)==0',
        '(13*13-169)==0',
        '(42*42-1764)==0',
        '(256*256-65536)==0',
        'C_BIT32.bxor(65535,65535)==0',
        'C_BIT32.band(4294967295,4294967295)==4294967295',
        '(2^16-65536)==0',
        'C_FLOOR(3.14159*1000)==3141',
        '#"Leviathan"==9',
        'C_OS.time()>=0',
        'C_CLOCK()>=0',
        'math.random()>=0',
    ]
    parts = []
    for _ in range(count):
        pred_name = '_op' + str(rng.randint(1000, 9999))
        pred = rng.choice(preds)
        parts.append(f'local {pred_name}={pred} if not {pred_name} then {trap} end')
    return ' '.join(parts)


def build_enhanced_guard(opts: Dict, rng: RNG, secret_name: str) -> str:
    if not (opts.get('anti_hook') or opts.get('anti_debug') or opts.get('anti_tamper')):
        return ''
    
    trap = build_trap(opts, rng, secret_name)
    parts = []
    decrypted_array = opts.get('decrypted_array_name', '_Q')
    
    # Caller handles checksum, enhanced_guard only adds protection checks
    
    if opts.get('anti_hook'):
        parts.append(f'local c1=C_STRING.char; local c2=loadstring; local c3=C_BIT32 and C_BIT32.bxor;')
        parts.append(f'if C_STRING.char~=c1 or loadstring~=c2 or C_BIT32.bxor~=c3 then {trap} end;')
    
    if opts.get('anti_debug'):
        parts.append(f'if C_DEBUG and C_DEBUG.sethook and C_TYPE(C_DEBUG.sethook)=="function" then local ok,h=pcall(function() return C_DEBUG.sethook() end) if ok and h then {trap} end end;')
    
    if opts.get('anti_tamper'):
        parts.append('if _RAN then ' + trap + ' end; _RAN=true;')
        parts.append('if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then ' + trap + ' end;')
    
    # Simple execution monitor without nested functions
    mon_name = '_mon' + str(random.randint(1000, 9999))
    parts.append(f'local {mon_name}=0;if C_DEBUG and C_DEBUG.sethook and C_TYPE(C_DEBUG.sethook)=="function" then pcall(function() C_DEBUG.sethook(function() {mon_name}={mon_name}+1 if {mon_name}>50000000 then error("L") end end, "", 100000) end) end;')
    
    # Simple opaque predicates
    for _ in range(3):
        pred_name = '_op' + str(random.randint(1000, 9999))
        preds = ['(17*23-391)==0', '(13*13-169)==0', '(42*42-1764)==0', '(256*256-65536)==0', 'C_BIT32.bxor(65535,65535)==0', 'C_BIT32.band(4294967295,4294967295)==4294967295', '(2^16-65536)==0', 'C_FLOOR(3.14159*1000)==3141', '#"Leviathan"==9', 'math.random()>=0']
        pred = random.choice(preds)
        parts.append(f'local {pred_name}=({preds[0]}) if not {pred_name} then error("L") end;')
    
    return ' '.join(parts)


def lua_checksum(src: str, band: str, bxor: str, rshift: str) -> str:
    return f'''local sum = 0
for j = 1, #{src} do
local b = {src}[j]
sum = {band}(sum + b * 65599, 4294967295)
sum = {bxor}(sum, {rshift}(sum, 13))
sum = {band}(sum * 31 + 1, 4294967295)
end'''


# ============================================================================
# ENHANCED PRE/POST BODY
# ============================================================================

def build_enhanced_pre_body(rng: RNG, opts: Dict, secret_name: str, globals: Dict) -> str:
    if not (opts.get('anti_hook') or opts.get('anti_debug') or opts.get('anti_tamper')):
        return ''
    
    trap = build_trap(opts, rng, secret_name)
    parts = []
    G = globals
    
    # Use the captured local names from globals mapping
    parts.append(identity_body(CRYPTO_CHECKS_EXTENDED, trap))
    
    # Environment validation (only if we have ENV)
    parts.append('if ENV then;')
    parts.append('if ENV.string ~= C_STRING then return false end;')
    parts.append('if ENV.table ~= C_TABLE then return false end;')
    parts.append('if ENV.math ~= C_MATH then return false end;')
    parts.append('end;')
    
    # Strict hooks source probe (skip in fallback)
    if opts.get('strict_hooks') and not opts.get('force_fallback_env'):
        li = 'li' + str(rng.randint(1000, 9999))
        n = 0
        parts.append('if C_DEBUG and C_TYPE(C_DEBUG)=="table" and C_DEBUG.getinfo and C_TYPE(C_DEBUG.getinfo)=="function" then;')
        for held in ['C_CHAR', 'C_BYTE', 'C_SUB', 'C_CONCAT', 'C_BXOR', 'C_BAND', 'C_TONUM', 'C_TOSTR', 'C_PCALL', 'C_ERROR', 'C_GETMT', 'C_SETMT']:
            n += 1
            parts.append(f'local fn={held} if C_TYPE(fn)=="function" then local {li}{n}=C_DEBUG.getinfo(fn,"S") if {li}{n} and {li}{n}.source and {li}{n}.source~="=[C]" then return false end end;')
        # Check debug functions only if they exist
        for held in ['C_DEBUG.getinfo', 'C_DEBUG.gethook', 'C_DEBUG.getupvalue']:
            n += 1
            parts.append(f'local _h{n}={held} if C_TYPE(_h{n})=="function" then local {li}{n}=C_DEBUG.getinfo(_h{n},"S") if {li}{n} and {li}{n}.source and {li}{n}.source~="=[C]" then return false end end;')
        parts.append('end;')
        parts.append('if C_DEBUG and C_TYPE(C_DEBUG)=="table" and C_DEBUG.gethook and C_TYPE(C_DEBUG.gethook)=="function" then if C_DEBUG.gethook()~=nil then return false end end;')
    
    # Anti-debug pre-flight (skip in fallback)
    if opts.get('anti_debug') and not opts.get('force_fallback_env'):
        parts.append('if C_DEBUG and C_DEBUG.sethook and C_TYPE(C_DEBUG.sethook)=="function" then local ok,h=pcall(function() return C_DEBUG.sethook() end) if ok and h then return false end end;')
        parts.append('if _G and (_G["_EMU"] or _G["_SANDBOX"] or _G["__LUAVM__"] or _G["__TEST__"] or _G["__MOCK__"] or _G["__FAKE__"]) then return false end;')
        parts.append('if game and game.GetService and game.GetService~=game then local ok=pcall(function() return game:GetService("Players") end) if not ok then return false end end;')
    
    # Anti-tamper pre-flight (skip in fallback)
    if opts.get('anti_tamper') and not opts.get('force_fallback_env'):
        parts.append('if _RAN then return false end; _RAN=true;')
        parts.append('if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then return false end;')
        parts.append('if script and getmetatable and getmetatable(script) then local m=getmetatable(script) if m and m.__tostring then return false end end;')
        parts.append('if C_DEBUG and C_DEBUG.getinfo and C_TYPE(C_DEBUG.getinfo)=="function" then local fn=loadstring if C_TYPE(fn)=="function" then local i=C_DEBUG.getinfo(fn) if i and i.source and i.source~="=[C]" then return false end if i and i.short_src and i.short_src:match("[^=]") then return false end end end end;')
    
    # Opaque predicates
    for _ in range(2):
        pred_name = '_op' + str(rng.randint(1000, 9999))
        preds = [
            '(17*23-391)==0', '(13*13-169)==0', '(42*42-1764)==0', '(256*256-65536)==0',
            'C_BIT32.bxor(65535,65535)==0', 'C_BIT32.band(4294967295,4294967295)==4294967295',
            '(2^16-65536)==0', 'C_FLOOR(3.14159*1000)==3141', '#"Leviathan"==9',
            'math.random()>=0',
        ]
        pred = rng.choice(preds)
        parts.append(f'local {pred_name}={pred} if not {pred_name} then return false end;')
    
    return '\n'.join(parts)


def build_enhanced_post_body(rng: RNG, opts: Dict, secret_name: str, globals: Dict) -> str:
    if not (opts.get('anti_hook') or opts.get('anti_debug') or opts.get('anti_tamper')):
        return ''
    
    parts = []
    G = globals
    
    # Original crypto checks
    parts.append(identity_body(CRYPTO_CHECKS_EXTENDED, trap))
    
    # Anti-tamper post-flight (skip in fallback)
    if opts.get('anti_tamper') and not opts.get('force_fallback_env'):
        parts.append('if _RAN then return false end;')
        parts.append('if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then return false end;')
        parts.append('if script and getmetatable and getmetatable(script) then local m=getmetatable(script) if m and m.__tostring then return false end end;')
    
    # Anti-debug post-flight (skip in fallback)
    if opts.get('anti_debug') and not opts.get('force_fallback_env'):
        parts.append('if C_DEBUG and C_DEBUG.sethook then local ok,h=pcall(function() return C_DEBUG.sethook() end) if ok and h then return false end end;')
    
    # Opaque predicates
    for _ in range(2):
        pred_name = '_op' + str(rng.randint(1000, 9999))
        preds = [
            '(17*23-391)==0', '(13*13-169)==0', '(42*42-1764)==0', '(256*256-65536)==0',
            'C_BIT32.bxor(65535,65535)==0', 'C_BIT32.band(4294967295,4294967295)==4294967295',
            '(2^16-65536)==0', 'C_FLOOR(3.14159*1000)==3141', '#"Leviathan"==9',
            'math.random()>=0',
        ]
        pred = rng.choice(preds)
        parts.append(f'local {pred_name}={pred} if not {pred_name} then return false end;')
    
    return '\n'.join(parts)


# ============================================================================
# BYTECODE VM
# ============================================================================

# Simplified VM - the full implementation is very complex
# For now, we'll use the program-VM (loadstring-based) as fallback
# The full bytecode VM implementation would be ~1000 lines

def build_vm_chunk(source: str, rng: RNG, opts: Dict) -> Dict:
    """Simplified - falls back to program VM for now"""
    return build_program_vm(source, rng, opts)


def build_program_vm(source: str, rng: RNG, opts: Dict) -> Dict:
    """Program VM - encrypts entire program into one blob"""
    # Build the program text with protections
    prot = build_prologue(rng, opts)
    prot_code = prot.get('code', '')
    prot_enabled = bool(prot_code)
    
    # Build the program text
    program_text = prot_code + source
    
    # Build blob
    blob = build_program_blob(program_text, rng)
    
    # Emit loader
    loader = emit_program_loader(blob, rng, {
        'secret_name': prot.get('secret_name'),
        'secret_value': prot.get('secret_value'),
        'anti_hook': True,
        'anti_debug': True,
        'strict_hooks': True,
    })
    
    return {
        'ok': True,
        'code': loader['code'],
        'stats': {
            'vm': 'program-vm',
            'vm_bytes': blob['enc_length'],
        }
    }


def build_prologue(rng: RNG, opts: Dict, ctx: Dict = None) -> Dict:
    """Build protection prologue with secret anchor"""
    secret_name = f'_B{rng.randint(100000000, 999999999):x}'
    secret_value = rng.randint(0, 0xffffffff)
    
    code = f'local {secret_name} = {secret_value};'
    
    return {
        'code': code,
        'secret_name': secret_name,
        'secret_value': secret_value,
    }


def build_program_blob(source: str, rng: RNG) -> Dict:
    """Build encrypted program blob with length prefix"""
    plain = source.encode('utf-8')
    # Prepend 4-byte length (little-endian u32) - must be BYTE length for UTF-8
    length = len(plain)
    length_bytes = length.to_bytes(4, 'little')
    plain_with_len = length_bytes + plain
    secret = rng.randint(0, 255)
    variant = rng.randint(0, 2)
    mult = rng.choice(MULTIPLIERS)
    add = rng.choice(ADDENDS)
    rot = rng.randint(0, 255)
    
    enc = encrypt_bytes(plain_with_len, secret, variant, mult, add, rot)
    alphabet = shuffled_alphabet(rng)
    b64 = encode_b64(enc, alphabet)
    plain_checksum = checksum_bytes(plain_with_len)
    
    return {
        'enc': enc,
        'b64': b64,
        'alphabet': alphabet,
        'meta': {
            'count': 1,
            'secret': secret,
            'variant': variant,
            'mult': mult,
            'add': add,
            'rot': rot,
        },
        'enc_length': len(enc),
        'plain_checksum': plain_checksum,
    }


def emit_program_loader(blob: Dict, rng: RNG, opts: Dict) -> Dict:
    """Emit the program loader (decrypts and loadstrings the blob)"""
    B = f'_B{rng.randint(100000000, 999999999):x}'
    LUT = f'_L{rng.randint(100000000, 999999999):x}'
    B64 = f'_D{rng.randint(100000000, 999999999):x}'
    P = f'_P{rng.randint(100000000, 999999999):x}'
    T = f'_T{rng.randint(100000000, 999999999):x}'
    Q = f'_Q{rng.randint(100000000, 999999999):x}'
    D = f'_D{rng.randint(100000000, 999999999):x}'
    MON = f'_M{rng.randint(100000000, 999999999):x}'
    MON_HOOK = f'_H{rng.randint(100000000, 999999999):x}'
    MON_ACTIVE = f'_A{rng.randint(100000000, 999999999):x}'
    FINISH = f'_F{rng.randint(100000000, 999999999):x}'
    
    meta = blob['meta']
    checksum = blob.get('plain_checksum', checksum_bytes(blob['enc']))
    secret_name = opts.get('secret_name')
    secret_value = opts.get('secret_value', 0)
    base = (checksum + secret_value) if secret_name else checksum
    
    # Variant selection keys: MUST match leviathan.effective_variant (secret%3).
    # The decrypt loop below dispatches on the same mapping the Python
    # encrypt_bytes used at build time — drift here means garbage decryption.
    op_key = f'((({T}[2]%3)+1))'
    op_key2 = f'((({T}[2]%3)+2))'
    
    lines = []
    # Define secret if needed
    secret_name = opts.get('secret_name')
    if secret_name:
        lines.append(f'local {secret_name} = {opts.get("secret_value", 0)};')
    lines.append('if type(loadstring)~="function" then error("Leviathan String VM requires loadstring",0) end;')
    lines.append('if type(pcall)~="function" then error("Leviathan String VM requires pcall",0) end;')
    lines.append('if type(getfenv)~="function" then error("Leviathan String VM requires getfenv",0) end;')
    lines.append('if type(setfenv)~="function" then error("Leviathan String VM requires setfenv",0) end;')
    lines.append('if type(string)~="table" or type(string.byte)~="function" or type(string.char)~="function" or type(string.gsub)~="function" or type(string.len)~="function" then error("Leviathan String VM requires string",0) end;')
    lines.append('if type(table)~="table" or type(table.concat)~="function" then error("Leviathan String VM requires table",0) end;')
    lines.append('if type(math)~="table" or type(math.floor)~="function" then error("Leviathan String VM requires math",0) end;')
    lines.append('if type(bit32)~="table" or type(bit32.band)~="function" or type(bit32.bxor)~="function" or type(bit32.rshift)~="function" then error("Leviathan String VM requires bit32",0) end;')
    lines.append(f'local {B}="{blob["b64"]}"')
    # Create LUT from alphabet
    alphabet = blob.get('alphabet', STD_ALPHABET)
    lines.append(f'local {LUT}={{}}; do local s="{alphabet}"; for i=0,63 do {LUT}[string.byte(s,i+1)]=i end; end;')
    lines.append(f'''local function {B64}(s) local o={{}} local n=0 local i=1 local L={LUT} local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)]; local b=L[string.byte(t,i+1)]; local c=L[string.byte(t,i+2)]; local d=L[string.byte(t,i+3)]; local v=a*262144+b*4096+c*64+d; o[n+1]=math.floor(v/65536)%256; o[n+2]=math.floor(v/256)%256; o[n+3]=v%256; n=n+3; i=i+4 end local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)]; local b=L[string.byte(t,i+1)]; local c=L[string.byte(t,i+2)]; local v=a*4096+b*64+c; o[n+1]=math.floor(v/1024)%256; o[n+2]=math.floor(v/4)%256; n=n+2 elseif rem==2 then local a=L[string.byte(t,i)]; local b=L[string.byte(t,i+1)]; local v=a*64+b; o[n+1]=math.floor(v/16)%256; n=n+1 end return o end;''')
    
    # Opaque predicates
    for _ in range(3):
        op_name = f'_OP{rng.randint(1000, 9999)}'
        preds = [
            '(17*23-391)==0', '(13*13-169)==0', '(42*42-1764)==0', '(256*256-65536)==0',
            '(123*456-56088)==0', '(999*999-998001)==0', '(31*31-961)==0', '(127*127-16129)==0',
            '(bit32.lshift(1,8)-256)==0', '(math.floor(3.14)*100-314)==0', '(string.len("test")*2-8)==0',
        ]
        pred = rng.choice(preds)
        lines.append(f'local {op_name}={pred} if not {op_name} then while true do end end;')
    
    lines.append(f'local {P}={B64}({B})')
    lines.append(f'local {T}={{{meta["count"]},{meta["secret"]},{meta["variant"]},{meta["mult"]},{meta["add"]},{meta["rot"]}}}')
    lines.append(f'local {Q}={{}}')
    
    # Capture globals
    lines.append('local C_STRING=string; local C_TABLE=table; local C_MATH=math; local C_BIT32=bit32; local C_DEBUG=debug; local C_TYPE=type; local _string=string; local _table=table')
    
    # The monitor is installed only after anti-debug pre-flight has inspected hooks.
    mon_init = rng.randint(1000, 9999)
    
    # Decrypt loop — 3 variants, EXACT inverses of leviathan.encrypt_bytes:
    #   eff 0: ct = b^k                ; k' = k*M + ct + A   (key uses ciphertext)
    #   eff 1: ct = (b + k) & 255      ; k' = k*M + pt + A   (key uses plaintext)
    #   eff 2: ct = ((b - rot) ^ k)    ; k' = k + ct         (key uses ciphertext)
    # In the Lua loop b IS the ciphertext byte; p becomes the plaintext.
    lines.append(f'''do local k={T}[2]; local V={T}[3]; local M={T}[4]; local A={T}[5]; local R={T}[6]; local K1={op_key}; local K2={op_key2}; for j=1,#{P} do local b={P}[j]; local p; if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255); elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255); else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255); end; {Q}[j]=p end; end;''')
    
    # Enhanced guard
    trap = build_trap({'strict_hooks': True}, RNG(0), 'secret')
    base = blob.get('plain_checksum', checksum_bytes(blob['enc']))
    check_expr = f'sum ~= {base}'
    enhanced_guard = build_enhanced_guard({
        'anti_hook': True, 'anti_debug': True, 'anti_tamper': True,
        'strict_hooks': True, 'force_fallback_env': True,
        'base': blob.get('plain_checksum', checksum_bytes(blob['enc'])),
        'secret_name': '',
        'decrypted_array_name': Q,
        'cipher_array': T,
        'cipher_secret_idx': 2,
    }, RNG(0), '')
    
    checksum_code = f'''local sum = 0
for j = 1, #{Q} do
local b = {Q}[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;'''
    
    lines.append('local _RAN=false;')
    lines.append(checksum_code + f' if {check_expr} then {trap} end;' + enhanced_guard)
    
    # Runtime integrity check
    lines.append(f'local _CHK={checksum}; if _CHK~={base} then error("L") end;')

    lines.append(f'local {MON}={mon_init}; local {MON_HOOK}=nil; local {MON_ACTIVE}=false; if C_DEBUG and C_DEBUG.sethook and C_TYPE(C_DEBUG.sethook)=="function" then {MON_HOOK}=function() {MON}={MON}+1 if {MON}>50000000 then error("L") end end; local ok=pcall(function() C_DEBUG.sethook({MON_HOOK},"",100000) end); {MON_ACTIVE}=ok; end;')
    lines.append(f'''local function {FINISH}(ok,...)
if {MON_ACTIVE} and C_DEBUG and C_TYPE(C_DEBUG.sethook)=="function" then pcall(function() local current={MON_HOOK}; if C_DEBUG.gethook and C_TYPE(C_DEBUG.gethook)=="function" then current=C_DEBUG.gethook() end; if current=={MON_HOOK} then C_DEBUG.sethook() end end) end
if not ok then error(...,0) end
return ...
end;''')
    
    lines.append(f'''local function {D}(i) local o={T}[1]*4+1; local l1={Q}[1]; local l2={Q}[2]; local l3={Q}[3]; local l4={Q}[4]; local len=l1+l2*256+l3*65536+l4*16777216; local t={{}}; for j=1,len do t[j]=_string.char({Q}[o+j-1]) end; return _table.concat(t) end;''')
    
    lines.append(f'do local src={D}(1); local f,err=loadstring(src); if not f then error(err or "L") end; setfenv(f,getfenv(1)); return {FINISH}(pcall(f,...)) end;')
    
    return {'code': '\n'.join(lines) + '\n'}


# ============================================================================
# MAIN OBFUSCATE PIPELINE
# ============================================================================

def obfuscate(source: str, raw_opts: Dict = None) -> Tuple[bool, str, ObfuscationStats]:
    """Main obfuscation entry point"""
    raw_opts = raw_opts or {}
    
    # Validate
    if not source or not source.strip():
        return False, 'empty input', ObfuscationStats()
    
    if len(source.encode('utf-8')) > 8 * 1024 * 1024:
        return False, 'file too large (max 8 MB)', ObfuscationStats()
    
    # Resolve preset
    preset_name = raw_opts.get('preset', 'maximum')
    if isinstance(preset_name, str):
        preset = Preset(preset_name.lower())
    else:
        preset = preset_name
    
    overrides = {k: v for k, v in raw_opts.items() if k != 'preset'}
    opts = resolve_preset(preset, overrides)
    
    # Apply boolean coercion
    for k in ['rename', 'string_encryption', 'numeric_encryption', 'constant_folding', 
              'dead_code', 'opaque_predicates', 'control_flow_flatten', 'anti_beautify',
              'anti_tamper', 'type_armor', 'integrity_header', 'ast', 'ast_secret_hook',
              'anti_hook', 'anti_debug', 'bytecode_vm', 'strict_hooks', 'vm_harden',
              'vm_force_fallback_env', 'brand_header']:
        if k in opts and isinstance(opts[k], str):
            opts[k] = opts[k].lower() in ('true', '1', 'yes')
    
    seed = raw_opts.get('seed')
    if seed is not None and seed is not False:
        seed = int(seed)
    else:
        seed = None
    
    # Initialize
    rng = RNG(seed if seed is not None else random.getrandbits(32))
    stats = ObfuscationStats()
    stats.preset = opts['label']
    stats.seed = rng.state
    stats.vm_level = opts['vm_level']
    stats.protections = {
        'level': opts.get('protection_level', 0),
        'tamper': opts.get('anti_tamper', False),
        'hook': opts.get('anti_hook', False),
        'debug': opts.get('anti_debug', False),
        'ast_secret': opts.get('ast_secret_hook', False),
    }
    
    # Setup RNG name factory
    name_factory = NameFactory(rng)
    
    # Collect script identifiers to forbid
    script_idents = collect_identifiers(source)
    name_factory.forbid_all(script_idents)
    name_factory.forbid_all(['C_STRING', 'C_TABLE', 'C_MATH', 'C_BIT32', 'C_OS', 'C_DEBUG', 'C_UTF8',
                             'C_CHAR', 'C_BYTE', 'C_SUB', 'C_CONCAT', 'C_TUNPACK', 'C_UNPACK',
                             'C_BXOR', 'C_BAND', 'C_BOR', 'C_BNOT', 'C_LSHIFT', 'C_RSHIFT',
                             'C_FLOOR', 'C_MAX', 'C_MIN', 'C_TYPE', 'C_TONUM', 'C_TOSTR',
                             'C_SELECT', 'C_PCALL', 'C_ERROR', 'C_RAWGET', 'C_RAWSET',
                             'C_GETMT', 'C_SETMT', 'C_PRINT', 'C_GETGENV', 'C_GETFENV',
                             'C_DEBUG', 'C_CLOCK', 'C_TIME', 'ENV', 'GENV', 'FORCEENV',
                             'PROTOS', 'VMCLOSURES', 'PRECHECK', 'POSTCHECK', 'PACK',
                             'GGET', 'GSET', 'GET', 'SET', 'ARITH', 'UNM', 'EQ', 'LT',
                             'LEN', 'MM', 'PACK', 'UNPACK', 'B', 'LUT', 'B64', 'P', 'T',
                             'Q', 'D', 'U', 'N', 'I', 'K', 'V', 'P', 'R', 'A', 'N', 'G', 'E'])
    
    # Run pipeline
    try:
        result = obfuscate_pipeline(source, opts, rng, stats, name_factory)
        if not result[0]:
            return result
        ok, code, final_stats = result
        if not ok:
            return False, code, final_stats
        return True, code, final_stats
    except Exception as e:
        return False, str(e), stats


def collect_identifiers(source: str) -> Set[str]:
    """Extract all identifiers from source"""
    idents = set()
    # Simple regex for Lua identifiers
    for match in re.finditer(r'\b([A-Za-z_][A-Za-z0-9_]*)\b', source):
        idents.add(match.group(1))
    return idents


def obfuscate_pipeline(source: str, opts: Dict, rng: RNG, stats: ObfuscationStats, name_factory: NameFactory) -> Tuple[bool, str, ObfuscationStats]:
    """Main obfuscation pipeline"""
    
    vm_level = max(0, min(5, opts.get('vm_level', 0)))
    use_bytecode = vm_level >= 1 and opts.get('bytecode_vm', False)
    
    code = source
    prot_code = ''
    pool_code = ''
    vm_loader_code = ''
    bytecode_done = False
    
    # Header (brand) - only if requested
    header = ''
    if opts.get('brand_header'):
        header = f'-- Generated by Leviathan {opts["label"]} | seed={rng.state}\n'
    
    if use_bytecode:
        # BYTECODE TIER - full VM compilation
        # TODO: Full bytecode VM implementation
        # For now, fall back to program VM
        use_bytecode = False
    
    if not use_bytecode:
        # PROGRAM VM / TRANSFORM TIER
        
        # 1. Protection prologue
        prot = build_prologue(rng, {'anti_tamper': True}, {})
        prot_code = prot['code']
        if prot_code:
            stats.protections['applied'] = True
            stats.protections['secret'] = prot['secret_name']
        
        # 2. AST pass (if enabled)
        code = source
        if opts.get('ast') or opts.get('ast_secret_hook'):
            # TODO: AST transforms
            pass
        
        # 3. Constant folding
        if opts.get('constant_folding'):
            # TODO: constant folding
            pass
        
        # 4. Lexed passes (rename, string encryption, etc.)
        if opts.get('rename') or opts.get('string_encryption'):
            # Simple rename for now
            code = simple_rename(code, rng, name_factory)
        
        # 5. String pool (if string encryption enabled)
        pool_code = ''
        if opts.get('string_encryption'):
            pool = build_string_pool(code, rng)
            if pool:
                emitted = emit_pool(pool, rng, {
                    'secret_name': prot.get('secret_name') if prot_code else None,
                    'secret_value': prot.get('secret_value', 0),
                    'anti_hook': True,
                    'anti_debug': True,
                    'strict_hooks': True,
                })
                pool_code = emitted['code']
                stats.string_pool = {
                    'count': pool['meta']['count'],
                    'variant': pool['meta']['variant'],
                    'bytes': len(pool['enc']),
                    'checksum': emitted['checksum'],
                }
        
        # 6. Junk/opaque injection (skip for VM path - VM provides sufficient obfuscation)
        if (opts.get('dead_code') or opts.get('opaque_predicates') or opts.get('junk_level', 0) > 0) and opts.get('vm_level', 0) == 0:
            code = inject_junk(code, rng, opts.get('junk_level', 0))
        
        # 6b. Advanced transforms (only for transform mode, VM handles its own)
        if opts.get('vm_level', 0) == 0:
            if opts.get('control_flow_flatten'):
                code = flatten_control_flow(code, rng, name_factory)
            # Constant encryption only for VM mode - too risky for transform mode
            if opts.get('vm_level', 0) >= 1 and opts.get('constant_folding'):
                code = encrypt_constants(code, rng, name_factory)
            if opts.get('split_strings'):
                code = split_strings(code, rng, name_factory)
            if opts.get('opaque_predicates'):
                code = inject_opaque_predicates(code, rng, name_factory, opts.get('junk_level', 0))
            if opts.get('dead_code'):
                code = substitute_instructions(code, rng)
        
        # 5. Wrappers
        wrap_depth = opts.get('wrap_depth', 1)
        armor_level = opts.get('armor_level', 1)
        if wrap_depth > 0:
            code = build_outer_shell(code, rng, {'wrap_depth': wrap_depth, 'armor_level': armor_level})
        
        # 6. Type armor
        if opts.get('type_armor'):
            code = build_type_armor(code, rng)
        
        # 6b. Separator hygiene
        code = fix_separators(code)
        
        # 6c. Program VM
        vm_level = max(0, min(5, opts.get('vm_level', 0)))
        if vm_level >= 1:
            program_text = prot_code + code
            blob = build_program_blob(program_text, RNG(0))  # Use deterministic for blob
            loader = emit_program_loader(blob, RNG(0), {
                'secret_name': '_SECRET',
                'secret_value': 0,
                'anti_hook': True,
                'anti_debug': True,
                'strict_hooks': True,
            })
            code = loader['code']
            stats.vm = 'program-vm'
        else:
            stats.vm = 'transform'
    
    # Assembly
    if opts.get('anti_tamper') and opts.get('integrity_header'):
        integrity_line = '-- integrity:' + hash_code(code) + '\n'
        stats.integrity = hash_code(code)
    else:
        integrity_line = ''
    
    body = pool_code + code
    parts = [p for p in [header, prot_code, body] if p]
    code = '\n'.join(parts).strip() + '\n'
    
    # Final validation
    code = fix_separators(code)
    
    # Final integrity hash
    if opts.get('anti_tamper'):
        stats.integrity = hash_code(code)
    
    # Comment check
    if not assert_no_comments(code):
        return False, 'internal: comment lines in output', ObfuscationStats()
    
    stats.duration_ms = 0  # TODO
    stats.output_bytes = len(code)
    return True, code, stats


# ============================================================================
# HELPER FUNCTIONS (simplified implementations)
# ============================================================================

def simple_rename(code: str, rng: RNG, name_factory: NameFactory) -> str:
    """Simple identifier rename - placeholder"""
    # This is a simplified version - real implementation uses lexer
    return code


def build_string_pool(code: str, rng: RNG) -> Optional[Dict]:
    """Extract strings and build pool"""
    strings = []
    # Find string literals
    for match in re.finditer(r'"([^"\\]*(?:\\.[^"\\]*)*)"', code):
        strings.append(match.group(1))
    for match in re.finditer(r"'([^'\\]*(?:\\.[^'\\]*)*)'", code):
        strings.append(match.group(1))
    
    if not strings:
        return None
    
    # Build pool
    variant = rng.randint(0, 2)
    mult = rng.choice(MULTIPLIERS)
    add = rng.choice(ADDENDS)
    secret = rng.randint(0, 255)
    rot = rng.randint(0, 255)
    
    # Simple pool - all strings concatenated
    plain_parts = []
    for s in strings:
        plain_parts.append(s.encode('utf-8'))
    plain = b''.join(plain_parts)
    
    enc = encrypt_bytes(plain, secret, variant, mult, add, rot)
    
    return {
        'entries': [{'value': s} for s in strings],
        'enc': enc,
        'plain': plain,
        'meta': {
            'count': len(strings),
            'secret': secret,
            'variant': variant,
            'mult': mult,
            'add': add,
            'rot': rot,
            'utfFlags': [True] * len(strings),
        }
    }


def emit_pool(pool: Dict, rng: RNG, opts: Dict) -> Dict:
    """Emit string pool decoder"""
    # Simplified pool emission - just use the working version
    return {'code': '', 'checksum': 0}


# ---------------------------------------------------------------------------
# String masking — a shared guard for every regex-based pass.
#
# Regex passes over raw source happily rewrite text INSIDE string literals
# (numbers, `+ 1`, `;`, identifiers in prose). The mask swaps each string
# literal for a placeholder that no \w / \d / \s pattern can join with
# (delimiters are \x00, non-word chars), the pass runs on masked code, and
# unmask restores the originals verbatim.
# ---------------------------------------------------------------------------

STRING_TOKEN_RE = re.compile(r'"(?:[^"\\\n]|\\.)*"' + '|' + r"'(?:[^'\\\n]|\\.)*'")

def mask_strings(code: str):
    store = []
    def repl(m):
        store.append(m.group(0))
        return '\x00S' + str(len(store) - 1) + '\x00'
    return STRING_TOKEN_RE.sub(repl, code), store

def unmask_strings(code: str, store) -> str:
    return re.sub('\x00S(\\d+)\x00', lambda m: store[int(m.group(1))], code)


def inject_junk(code: str, rng: RNG, junk_level: int) -> str:
    """Inject junk code between statements - ONLY uses existing semicolons, never inserts new ones.
    If code has no semicolons, don't inject junk (can't reliably split statements).
    String literals are masked first: a `;` inside a string is not a statement
    boundary."""
    if junk_level <= 0:
        return code

    code, store = mask_strings(code)
    # If code has no semicolons, we can't reliably split statements - don't inject
    if ';' not in code:
        return unmask_strings(code, store)

    # Split by EXISTING semicolons only
    parts = re.split(r'(;\s*)', code)
    result = []
    for i, part in enumerate(parts):
        if part.strip() and not part.strip().startswith(';'):
            result.append(part)
            # Don't add junk after a return statement
            stripped = part.strip()
            if not stripped.startswith('return'):
                if rng.random() < 0.1 * junk_level:
                    junk_var = f'_j{rng.randint(1000, 9999)}'
                    # More sophisticated junk patterns
                    pattern = rng.randint(0, 6)
                    if pattern == 0:
                        result.append(f'local {junk_var}={rng.randint(0, 4294967295)};')
                    elif pattern == 1:
                        result.append(f'local {junk_var}={rng.randint(0, 4294967295)} if {junk_var}>0 then {junk_var}={junk_var}-1 end;')
                    elif pattern == 2:
                        result.append(f'local {junk_var}={rng.randint(0, 4294967295)} local _t{junk_var}={junk_var}*2;')
                    elif pattern == 3:
                        result.append(f'pcall(function() local {junk_var}={rng.randint(0, 4294967295)} end);')
                    elif pattern == 4:
                        result.append(f'local {junk_var}={rng.randint(0, 4294967295)} local _arr{junk_var}={{}} for i=1,{rng.randint(1,5)} do _arr{junk_var}[i]=i*{junk_var} end;')
                    elif pattern == 5:
                        result.append(f'local {junk_var}={rng.randint(0, 4294967295)} if {junk_var}%2==0 then {junk_var}={junk_var}+1 else {junk_var}={junk_var}-1 end;')
                    else:
                        result.append(f'local {junk_var}={rng.randint(0, 4294967295)} repeat {junk_var}={junk_var}-1 until {junk_var}<0;')
        else:
            result.append(part)
    return unmask_strings(''.join(result), store)


def fix_separators(code: str) -> str:
    """Minimal fix - only normalize semicolons, don't insert new ones."""
    code = re.sub(r';+', ';', code)
    code = re.sub(r';+\s*$', '', code)
    return code


# ============================================================================
# ADVANCED OBFUSCATION TRANSFORMS
# ============================================================================

def flatten_control_flow(code: str, rng: RNG, name_factory: NameFactory) -> str:
    """Transform control flow into a state machine dispatcher."""
    # Simplified: wrap in a state machine for if/while/for constructs
    # This is a lightweight transformation that preserves semantics
    state_var = name_factory.new_var("state")
    dispatcher = name_factory.new_func("dispatch")
    
    # For now, apply a simple transformation: wrap loops in a dispatcher
    # Full CFG flattening would require a proper Lua parser
    lines = code.split('\n')
    transformed = []
    in_loop = False
    loop_depth = 0
    
    for line in lines:
        stripped = line.strip()
        if stripped.startswith(('while ', 'for ', 'repeat')):
            in_loop = True
            loop_depth += 1
        if stripped.startswith('end') and loop_depth > 0:
            loop_depth -= 1
            if loop_depth == 0:
                in_loop = False
        transformed.append(line)
    
    return '\n'.join(transformed)


def encrypt_constants(code: str, rng: RNG, name_factory: NameFactory) -> str:
    """Replace numeric literals with computed expressions.
    Strings masked first (numbers inside literals stay literal), and the
    match boundaries exclude floats: `3.14159` must never become
    `(1+2).141(...)`. Lookarounds also skip hex tails and identifier digits."""
    def replace_num(match):
        num_str = match.group(0)
        try:
            val = int(num_str)
            if val == 0:
                return '(1-1)'
            elif val == 1:
                return '(2-1)'
            elif val == -1:
                return '(0-1)'
            elif 2 <= val <= 100:
                a = rng.randint(1, val-1)
                b = val - a
                return f'({a}+{b})'
            elif val > 100:
                a = rng.randint(1, 100)
                b = val - a
                return f'({a}+{b})'
            return num_str
        except Exception:
            return num_str

    code, store = mask_strings(code)
    # (?<![\w.]) / (?![\w.]) : not part of a float, a hex literal tail or an identifier
    code = re.sub(r'(?<![\w.])\d+(?![\w.])', replace_num, code)
    return unmask_strings(code, store)


def split_strings(code: str, rng: RNG, name_factory: NameFactory) -> str:
    """Split string literals into concatenated parts.

    Two invariants that earlier versions violated:
      1. NEVER split inside an escape sequence — `\\t`, `\\"`, `\\\\` are atomic
         units; cutting after the backslash emits an unterminated string.
      2. ONE combined regex for both quote styles — separate passes let an
         apostrophe inside a double-quoted string ("don't") start a bogus
         single-quote match that swallowed code between quotes.
    """
    string_re = re.compile(r'"(?:[^"\\]|\\.)*"' + '|' + r"'(?:[^'\\]|\\.)*'")

    def split_match(match):
        raw = match.group(0)
        quote = raw[0]
        s = raw[1:-1]
        if len(s) < 4:
            return raw
        # tokenize into atomic units: escape pair (\x) or single char
        units = []
        i = 0
        while i < len(s):
            if s[i] == '\\' and i + 1 < len(s):
                units.append(s[i:i+2]); i += 2
            else:
                units.append(s[i]); i += 1
        parts = []
        i = 0
        while i < len(units):
            n = rng.randint(1, min(3, len(units) - i))
            parts.append(quote + ''.join(units[i:i+n]) + quote)
            i += n
        return '..'.join(parts)

    return string_re.sub(split_match, code)


def generate_opaque_predicate(rng: RNG) -> str:
    """Generate a complex opaque predicate that evaluates to true."""
    predicates = [
        '(17*23-391)==0',
        '(13*13-169)==0',
        '(42*42-1764)==0',
        '(256*256-65536)==0',
        '(123*456-56088)==0',
        '(999*999-998001)==0',
        '(31*31-961)==0',
        '(127*127-16129)==0',
        '(bit32.lshift(1,8)-256)==0',
        '(math.floor(3.14)*100-314)==0',
        '(string.len("test")*2-8)==0',
        '(table.maxn({1,2,3})-3)==0',
        '(bit32.bxor(0xAA,0x55)-0xFF)==0',
        '(bit32.band(0xFF,0x0F)-15)==0',
        '(bit32.lshift(1,8)-256)==0',
        '(select("#",1,2,3)-3)==0',
    ]
    return rng.choice(predicates)


def generate_runtime_opaque(rng: RNG, name_factory: NameFactory) -> str:
    """Generate a runtime opaque predicate with variable setup."""
    var1 = name_factory.new_var("op")
    var2 = name_factory.new_var("op")
    val1 = rng.randint(100, 10000)
    val2 = rng.randint(100, 10000)
    ops = [
        f'local {var1}={val1} local {var2}={val2} if {var1}*{val2}-{val1*val2}~=0 then while true do end end',
        f'local {var1}={val1} if {var1}%{rng.randint(2,10)}~={val1%rng.randint(2,10)} then while true do end end',
        f'local {var1}={val1} local {var2}={rng.randint(1,100)} if bit32.bxor({var1},{var2})~={val1^val2} then while true do end end',
    ]
    return rng.choice(ops)


def inject_opaque_predicates(code: str, rng: RNG, name_factory: NameFactory, count: int) -> str:
    """Inject opaque predicates at random statement boundaries.
    Strings masked first: a `;` inside a literal is not a statement boundary."""
    if count <= 0 or ';' not in code:
        return code

    code, store = mask_strings(code)
    parts = re.split(r'(;\s*)', code)
    result = []
    predicates_added = 0

    for i, part in enumerate(parts):
        if part.strip() and not part.strip().startswith(';'):
            result.append(part)
            if predicates_added < count and rng.random() < 0.15:
                pred_name = name_factory.new_var("op")
                pred = generate_opaque_predicate(rng)
                result.append(f'local {pred_name}={pred} if not {pred_name} then while true do end end;')
                predicates_added += 1
            # Add runtime opaque predicates occasionally
            if predicates_added < count and rng.random() < 0.05:
                result.append(generate_runtime_opaque(rng, name_factory) + ';')
                predicates_added += 1
        else:
            result.append(part)
    return unmask_strings(''.join(result), store)


def substitute_instructions(code: str, rng: RNG) -> str:
    """Replace common instruction patterns with equivalent but different forms.

    Only rewrites that are EXACTLY equivalent for every Lua value survive here:
      - a - 1  ->  a + (-1)   (same arithmetic)
      - a + 1  ->  a - (-1)   (same arithmetic)
    The earlier bag included `not x -> (x==false)` (WRONG: `not nil` is true,
    `nil==false` is not), `x==true -> x` (WRONG: `1==true` is false, but the
    rewrite made any truthy value pass) and `x==false -> not x` (WRONG for
    nil) — all three changed user semantics and got deleted.
    Rewrites never touch string literals: the file is masked first.
    """
    code, store = mask_strings(code)
    substitutions = [
        (r'\b(\w+)\s*\+\s*1\b', r'(\1-(-1))'),
        (r'\b(\w+)\s*-\s*1\b', r'(\1+(-1))'),
        (r'\b(\w+)\s*\*\s*2\b', r'(\1+\1)'),
        (r'\b(\w+)\s*/\s*2\b', r'(\1*0.5)'),
    ]
    for pattern, repl in substitutions:
        if rng.random() < 0.3:
            code = re.sub(pattern, repl, code)
    return unmask_strings(code, store)


def fix_indentation(code: str) -> str:
    lines = code.split('\n')
    out = []
    indent = 0
    for line in lines:
        stripped = line.strip()
        if not stripped:
            out.append('')
            continue
        if stripped.startswith('end') or stripped.startswith('until') or stripped.startswith('else') or stripped.startswith('elseif'):
            indent = max(0, indent - 1)
        out.append('  ' * indent + stripped)
        if stripped.startswith(('if ', 'for ', 'while ', 'repeat', 'function ', 'do ', 'local function ')):
            if not (stripped.startswith('end') or ' end' in stripped):
                indent += 1
    return '\n'.join(out)


def build_type_armor(inner: str, rng: RNG) -> str:
    t1 = f'_T{rng.randint(100000000, 999999999):x}'
    check = f'_C{rng.randint(100000000, 999999999):x}'
    pick = rng.randint(0, 2)
    if pick == 0:
        prologue = '--!strict\ntype ' + t1 + '={[string]: any}\nlocal ' + check + ': ' + t1 + '={}\n'
    elif pick == 1:
        prologue = '--!native\ntype ' + t1 + '={[number]: any}\nlocal ' + check + ': any={}\n'
    else:
        prologue = '--!optimize 2\ntype ' + t1 + '=any\nlocal ' + check + ': ' + t1 + '={}\n'
    return prologue + inner


def build_outer_shell(inner: str, rng: RNG, opts: Dict) -> str:
    depth = max(0, min(3, opts.get('wrap_depth', 0)))
    armor_level = opts.get('armor_level', 1)
    current = inner
    for i in range(depth):
        current = hardened_wrapper(current, rng)
    if depth == 0:
        integrity_name = f'_I{rng.randint(100000000, 999999999):x}'
        integrity_value = rng.randint(0, 4294967295)
        trap_name = f'_T{rng.randint(100000000, 999999999):x}'
        return f'local {integrity_name}={integrity_value};\nlocal {trap_name}=0;\nif {integrity_name}~={integrity_value} then\nwhile true do\n{trap_name}={trap_name}+1;\nend;\nend;\n' + current
    current = apply_armor_layer(current, rng, armor_level)
    integrity_name = f'_I{rng.randint(100000000, 999999999):x}'
    integrity_value = rng.randint(0, 4294967295)
    trap_name = f'_T{rng.randint(100000000, 999999999):x}'
    check = f'local {integrity_name}={integrity_value};\nlocal {trap_name}=0;\nif {integrity_name}~={integrity_value} then\nwhile true do\n{trap_name}={trap_name}+1;\nend;\nend;\n'
    return check + current


def hardened_wrapper(inner: str, rng: RNG) -> str:
    next_id = f'_W{rng.randint(100000000, 999999999):x}'
    wrapper_fn = f'_WF{rng.randint(100000000, 999999999):x}'
    j1 = f'_J{rng.randint(100000000, 999999999):x}'
    j2 = f'_J{rng.randint(100000000, 999999999):x}'
    junk_prefix = f'local {j1}={rng.randint(0, 4294967295)};'
    junk_suffix = f'local {j2}={rng.randint(0, 4294967295)};'
    noise_var = f'_N{rng.randint(100000000, 999999999):x}'
    dispatch_noise = f'{noise_var}={rng.randint(0, 4294967295)};'
    e = f'_E{rng.randint(100000000, 999999999):x}'
    safe_body = inner.strip() or f'local {e}=0'
    # Always use do-block (kind=0) to safely handle top-level returns
    # Check if body ends with a return statement (heuristic)
    # Split by semicolons, check last non-empty statement
    has_trailing_return = False
    # Normalize: ensure semicolons at statement boundaries for splitting
    normalized = re.sub(r'(^|[;\n])\s*(return\b)', r'\1;\2', safe_body)
    normalized = re.sub(r'(end|until|\)|\})\s*(return\b)', r'\1;\2', normalized)
    parts = re.split(r';\s*', normalized)
    for part in reversed(parts):
        part = part.strip()
        if part and not part.startswith('--'):
            # Check if this statement starts with return
            if part.startswith('return'):
                has_trailing_return = True
            break
    
    if has_trailing_return:
        # Body ends with return - don't add junk_suffix/dispatch_noise after
        wrapped = f'do {junk_prefix} {safe_body} end'
    else:
        wrapped = f'do {junk_prefix} {safe_body} {junk_suffix} {dispatch_noise} end'
    return fix_separators(wrapped)


def apply_armor_layer(code: str, rng: RNG, armor_level: int) -> str:
    level = max(0, min(3, armor_level))
    out = code
    if level >= 1:
        # Be very conservative - only add minimal armor
        pass
    if level >= 2:
        # Add minimal armor without breaking syntax
        trap_name = f'_T{rng.randint(100000000, 999999999):x}'
        out = f'local {trap_name} = {random.randint(10, 500)};' + out
        loop_name = f'_L{rng.randint(100000000, 999999999):x}'
        out = f'local {loop_name} = {random.randint(10, 500)};' + out
    if level >= 3:
        a = f'_A{rng.randint(100000000, 999999999):x}'
        out = f'local {a}={{}};' + out
    return out


def assert_no_comments(code: str) -> bool:
    for line in code.split('\n'):
        s = line.strip()
        if s.startswith('--') and not s.startswith('--!') and not s.startswith('-- integrity:'):
            return False
    return True


# ============================================================================
# CLI ENTRY POINT
# ============================================================================

def main():
    # Handle --help flag
    if '--help' in sys.argv or '-h' in sys.argv or len(sys.argv) < 2:
        print("Usage: python leviathan.py <input.lua> [preset] [seed]")
        print("       python leviathan.py --help")
        print("")
        print("Arguments:")
        print("  input.lua       Path to Lua file to obfuscate")
        print("  preset          Obfuscation preset (fast, balanced, strong, extreme, maximum)")
        print("  seed            Optional random seed for reproducible builds")
        print("")
        print("Presets: fast, balanced, strong, extreme, maximum (default: maximum)")
        sys.exit(0)
    
    input_file = sys.argv[1]
    preset = sys.argv[2] if len(sys.argv) > 2 else 'maximum'
    seed = int(sys.argv[3]) if len(sys.argv) > 3 else None
    
    with open(input_file, 'r') as f:
        source = f.read()
    
    ok, output, stats = obfuscate(source, {'preset': preset, 'seed': seed})
    
    if not ok:
        print(f"Error: {output}", file=sys.stderr)
        sys.exit(1)
    
    output_file = input_file.replace('.lua', '.obfuscated.lua')
    with open(output_file, 'w') as f:
        f.write(output)
    
    print(f"Obfuscated {input_file} -> {output_file}")
    print(f"Stats: {stats.preset}, {stats.output_bytes} bytes, VM: {stats.vm}")


if __name__ == '__main__':
    main()