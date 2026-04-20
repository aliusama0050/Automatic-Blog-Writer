# Dockerfile
# Uses Node.js base image with Chrome installation
FROM node:18-jammy

# Install Chrome and dependencies
RUN apt-get update && apt-get install -y \
    wget \
    gnupg \
    && wget -q -O - https://dl.google.com/linux/linux_signing_key.pub | apt-key add - \
    && echo "deb [arch=amd64] http://dl.google.com/linux/chrome/deb/ stable main" >> /etc/apt/sources.list.d/google-chrome.list \
    && apt-get update \
    && apt-get install -y google-chrome-stable \
    && rm -rf /var/lib/apt/lists/*

# App directory
WORKDIR /app

# Copy package manifests first for better caching
COPY package.json package-lock.json* pnpm-lock.yaml* ./
# Choose your installer: npm or pnpm. I'll default to npm for portability.
RUN npm ci

# Copy source and config files
COPY tsconfig.json ./
COPY next.config.js ./
COPY tailwind.config.js ./
COPY postcss.config.js ./
COPY src ./src
COPY .env ./.env

# Create directories that will be mounted as volumes for persistence
RUN mkdir -p ./src/downloads ./src/out

# Create non-root user for security
RUN useradd -m -s /bin/bash appuser
USER appuser

# App port
EXPOSE 3000

# Start the Next.js application
CMD ["npm", "run", "start"]
