FROM node:24-trixie-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-minimal ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund

COPY . .

# The vendored linux luau binaries demand GLIBC 2.38 (newer than some images).
# The official luau release binaries are built on older ubuntu -> forward
# compatible. The zip contains luau, luau-analyze, luau-ast, luau-compile.
RUN set -ex \
 && curl -fsSL https://github.com/luau-lang/luau/releases/download/0.743/luau-ubuntu.zip -o /tmp/luau-ubuntu.zip \
 && python3 -c "import zipfile; zipfile.ZipFile('/tmp/luau-ubuntu.zip').extractall('/tmp/luau_rel')" \
 && install -m 755 /tmp/luau_rel/luau vendor/luraph/bin/luau \
 && install -m 755 /tmp/luau_rel/luau vendor/luraph_v150/bin/luau \
 && install -m 755 /tmp/luau_rel/luau-ast vendor/luraph/bin/luau-ast \
 && install -m 755 /tmp/luau_rel/luau-ast vendor/luraph_v150/bin/luau-ast \
 && echo "print('canary ok primary')" > /tmp/canary.lua \
 && vendor/luraph/bin/luau /tmp/canary.lua \
 && vendor/luraph_v150/bin/luau /tmp/canary.lua

ENV NODE_ENV=production
ENV PORT=10000
EXPOSE 10000

CMD ["node", "bot/index.js"]
