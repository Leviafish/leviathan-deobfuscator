FROM node:24-trixie-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-minimal python3-pip ca-certificates curl default-jre-headless \
 && rm -rf /var/lib/apt/lists/* \
 && (pip3 install --break-system-packages 'luaparser>=4.0.0' 2>/dev/null || echo '[docker] luaparser not installed — ironbrew2 python lane disabled') \
 && (curl -fsSL https://dot.net/v1/dotnet-install.sh -o /tmp/dotnet-install.sh \
 && bash /tmp/dotnet-install.sh --channel 9.0 --runtime dotnet --install-dir /usr/share/dotnet --no-path \
 && ln -sf /usr/share/dotnet/dotnet /usr/local/bin/dotnet \
 || echo '[docker] dotnet runtime not installed — moonsec linux devirt disabled')

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund

COPY . .

RUN set -ex \
 && mkdir -p vendor/luraph/bin vendor/luraph_v150/bin \
 && if [ -f deploy/vendor-extras.tar ]; then tar -xf deploy/vendor-extras.tar -C /app && echo '[docker] vendor extras extracted'; else echo '[docker] vendor-extras.tar not found — using repo vendor files as-is'; fi \
 && (chmod 755 vendor/luraph15/bin/luau vendor/luraph15/bin/luau-ast 2>/dev/null || true) \
 && (chmod 755 vendor/moonsec/bin/lua5.1 2>/dev/null || true) \
 && (chmod 755 vendor/moonsec/dotnet/runtimes/linux-x64/native/liblua54.so 2>/dev/null || true) \
 && curl -fsSL https://github.com/luau-lang/luau/releases/download/0.743/luau-ubuntu.zip -o /tmp/luau-ubuntu.zip \
 && python3 -c "import zipfile; zipfile.ZipFile('/tmp/luau-ubuntu.zip').extractall('/tmp/luau_rel')" \
 && install -m 755 /tmp/luau_rel/luau vendor/luraph/bin/luau \
 && install -m 755 /tmp/luau_rel/luau vendor/luraph_v150/bin/luau \
 && install -m 755 /tmp/luau_rel/luau-ast vendor/luraph/bin/luau-ast \
 && install -m 755 /tmp/luau_rel/luau-ast vendor/luraph_v150/bin/luau-ast \
 && echo "print('canary ok primary')" > /tmp/canary.lua \
 && vendor/luraph/bin/luau /tmp/canary.lua \
 && vendor/luraph_v150/bin/luau /tmp/canary.lua \
 && vendor/luraph15/bin/luau /tmp/canary.lua

ENV NODE_ENV=production
ENV PORT=10000
EXPOSE 10000

CMD ["node", "bot/index.js"]
