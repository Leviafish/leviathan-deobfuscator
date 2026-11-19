import os

files = ['leviathan.py', 'server.py', 'start.sh', 'Dockerfile', '.dockerignore', 'package.json']
print("=== Core Files ===")
for f in files:
    status = "OK" if os.path.exists(f) else "MISSING"
    print(f"  {f}: {status}")

print("\n=== Vendor Files ===")
vendor_files = [
    'vendor/luadeob/utility/luamin.js',
    'vendor/luraph/bin/luau.exe',
    'vendor/prometheus/src/index.js',
    'vendor/luaobfuscator/deobf.js',
]
for f in vendor_files:
    status = "OK" if os.path.exists(f) else "MISSING"
    print(f"  {f}: {status}")

print("\n=== Bot Files ===")
bot_files = ['bot/index.js', 'bot/ui.js', 'bot/mod.js', 'bot/fun.js', 'bot/store.js', 'bot/guard.js']
for f in bot_files:
    status = "OK" if os.path.exists(f) else "MISSING"
    print(f"  {f}: {status}")

print("\n=== Token Check ===")
env_path = '.env'
if os.path.exists(env_path):
    with open(env_path) as fh:
        for line in fh:
            if line.startswith('DISCORD_TOKEN='):
                tok = line.strip().split('=', 1)[1]
                print(f"  Token length: {len(tok)}")
                print(f"  Starts: {tok[:10]}")
                print(f"  Ends: {tok[-10:]}")
                break