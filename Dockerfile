FROM node:20-bookworm-slim
WORKDIR /metrics

# Keep system dependencies independent of the application and lockfile.
SHELL ["timeout", "-k", "15s", "10m", "/bin/bash", "-eo", "pipefail", "-c"]
RUN apt-get update \
  && apt-get install -y --no-install-recommends curl gnupg ca-certificates unzip \
    ruby-full git g++ cmake pkg-config libssl-dev python3 \
    libxml2-dev libxslt1-dev zlib1g-dev liblzma-dev patch xz-utils \
  && curl -fsSL https://dl.google.com/linux/linux_signing_key.pub | gpg --dearmor -o /usr/share/keyrings/google-chrome.gpg \
  && echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] https://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/google.list \
  && apt-get update \
  && apt-get install -y --no-install-recommends google-chrome-stable fonts-ipafont-gothic fonts-wqy-zenhei fonts-thai-tlwg fonts-kacst fonts-freefont-ttf libxss1 libx11-xcb1 libxtst6 lsb-release \
  && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL https://deno.land/x/install/install.sh | DENO_INSTALL=/usr/local sh
RUN apt-get update && apt-get install -y --no-install-recommends make && rm -rf /var/lib/apt/lists/*
RUN gem install --no-document nokogiri -- --use-system-libraries
RUN gem install --no-document licensed

# Puppeteer uses the system Chrome binary. Avoid downloading another browser.
ENV PUPPETEER_SKIP_DOWNLOAD=true PUPPETEER_BROWSER_PATH=google-chrome-stable
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund --foreground-scripts --fetch-retries=2 --fetch-timeout=60000

COPY . .
RUN chmod +x source/app/action/index.mjs && npm run build
ENTRYPOINT ["node", "/metrics/source/app/action/index.mjs"]
