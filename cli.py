#!/usr/bin/env python3
"""
Leviathan Obfuscator - CLI Interface
Usage: python cli.py [options] input.lua [output.lua]
"""

import sys
import os
import argparse

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import leviathan


def main():
    parser = argparse.ArgumentParser(
        description='Leviathan Lua Obfuscator - Python Edition',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python cli.py script.lua                          # Obfuscate to script_obf.lua
  python cli.py script.lua -o obfuscated.lua        # Custom output
  python cli.py script.lua -p maximum -s 42         # Maximum preset, seed 42
  python cli.py -i input_dir -o output_dir          # Batch process directory
        """
    )
    
    parser.add_argument('input', nargs='?', help='Input Lua file or directory')
    parser.add_argument('output', nargs='?', help='Output file or directory')
    parser.add_argument('-p', '--preset', choices=['fast', 'balanced', 'strong', 'extreme', 'maximum'],
                        default='maximum', help='Obfuscation preset (default: maximum)')
    parser.add_argument('-s', '--seed', type=int, default=None, help='Random seed (default: random)')
    parser.add_argument('-i', '--input-dir', help='Input directory (batch mode)')
    parser.add_argument('-o', '--output-dir', help='Output directory (batch mode)')
    parser.add_argument('--no-vm', action='store_true', help='Disable VM (transform only)')
    parser.add_argument('--no-rename', action='store_true', help='Disable identifier renaming')
    parser.add_argument('--no-strings', action='store_true', help='Disable string encryption')
    parser.add_argument('--quiet', action='store_true', help='Suppress output')
    parser.add_argument('--version', action='version', version='Leviathan 2.0.0 (Python)')
    
    args = parser.parse_args()
    
    # Build options dict
    opts = {'preset': args.preset}
    if args.seed is not None:
        opts['seed'] = args.seed
    if args.no_vm:
        opts['vm_level'] = 0
        opts['bytecode_vm'] = False
    if args.no_rename:
        opts['rename'] = False
    if args.no_strings:
        opts['string_encryption'] = False
    
    # Batch mode
    if args.input_dir or args.output_dir:
        input_dir = args.input_dir or args.input
        output_dir = args.output_dir or args.output
        
        if not input_dir or not output_dir:
            parser.error("Batch mode requires both --input-dir and --output-dir")
        
        if not os.path.isdir(input_dir):
            parser.error(f"Input directory not found: {input_dir}")
        
        os.makedirs(output_dir, exist_ok=True)
        
        lua_files = [f for f in os.listdir(input_dir) if f.endswith('.lua')]
        if not lua_files:
            print(f"No .lua files found in {input_dir}")
            return 1
        
        print(f"Processing {len(lua_files)} files from {input_dir} -> {output_dir}")
        
        for fname in lua_files:
            fpath = os.path.join(input_dir, fname)
            with open(fpath, 'r', encoding='utf-8') as f:
                source = f.read()
            
            if not args.quiet:
                print(f"  Processing {fname}...", end=' ')
            
            ok, code, stats = leviathan.obfuscate(source, opts)
            
            if ok:
                out_fname = fname.replace('.lua', '_obf.lua')
                out_path = os.path.join(output_dir, out_fname)
                with open(out_path, 'w', encoding='utf-8') as f:
                    f.write(code)
                if not args.quiet:
                    print(f"OK ({len(code)} bytes, VM: {stats.vm})")
            else:
                if not args.quiet:
                    print(f"FAILED: {code}")
        
        print(f"\nDone. Output in {output_dir}")
        return 0
    
    # Single file mode
    if not args.input:
        parser.error("Input file required (or use --input-dir for batch mode)")
    
    if not os.path.isfile(args.input):
        parser.error(f"Input file not found: {args.input}")
    
    # Determine output path
    if args.output:
        out_path = args.output
    else:
        base, ext = os.path.splitext(args.input)
        out_path = f"{base}_obf{ext}"
    
    # Read input
    with open(args.input, 'r', encoding='utf-8') as f:
        source = f.read()
    
    if not args.quiet:
        print(f"Obfuscating {args.input} -> {out_path}")
        print(f"Preset: {args.preset}" + (f", Seed: {args.seed}" if args.seed else ""))
    
    # Obfuscate
    ok, code, stats = leviathan.obfuscate(source, opts)
    
    if not ok:
        print(f"ERROR: {code}", file=sys.stderr)
        return 1
    
    # Write output
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(code)
    
    if not args.quiet:
        print(f"SUCCESS: {out_path}")
        print(f"  Size: {len(code)} bytes")
        print(f"  VM: {stats.vm}")
        print(f"  Renamed: {stats.renamed} identifiers")
        if stats.string_pool:
            print(f"  String pool: {stats.string_pool['count']} strings")
    
    return 0


if __name__ == '__main__':
    sys.exit(main())