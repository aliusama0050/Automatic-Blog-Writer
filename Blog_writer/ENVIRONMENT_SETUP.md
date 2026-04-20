# AI-Powered Opal Runner Environment Configuration

## Required Environment Variables

### Opal Configuration

```bash
OPAL_URL=https://opal.google.com
```

### Chrome Configuration

```bash
CHROME_EXECUTABLE_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe
CHROME_DEBUGGING_PORT=9222
CHROME_USER_DATA_DIR=C:\Users\%USERNAME%\AppData\Local\Google\Chrome\User Data
```

### AI/LLM Configuration (Ollama Cloud)

```bash
OLLAMA_API_KEY=your_ollama_api_key_here
OLLAMA_MODEL=gpt-oss-120b
OLLAMA_API_URL=https://api.ollama.cloud/v1
```

### Alternative AI Configuration (if using different provider)

```bash
AI_PROVIDER=ollama
AI_MODEL=gpt-oss-120b
AI_API_KEY=your_api_key_here
AI_API_URL=https://api.ollama.cloud/v1
AI_TIMEOUT=30000
AI_MAX_RETRIES=3
AI_TEMPERATURE=0.1
AI_MAX_TOKENS=1000
```

### Browser Configuration

```bash
BROWSER_TIMEOUT=30000
BROWSER_SLOW_MO=100
```

### Timeout Configuration

```bash
NAV_TIMEOUT=120000
ELEMENT_TIMEOUT=60000
DOWNLOAD_TIMEOUT=180000
PROCESSING_TIMEOUT=600000
TOTAL_TIMEOUT=900000
```

### Retry Configuration

```bash
MAX_RETRIES=3
RETRY_BASE_DELAY=1000
RETRY_MAX_DELAY=10000
```

### Logging Configuration

```bash
LOG_LEVEL=info
ENABLE_SCREENSHOTS=true
ENABLE_TRACES=false
LOG_DIR=./logs
```

### Download Configuration

```bash
DOWNLOAD_DIR=./src/downloads
OUTPUT_DIR=./src/out
```

### Health Check Configuration

```bash
HEALTH_CHECK_INTERVAL=300000
HEALTH_CHECK_TIMEOUT=30000
HEALTH_CHECK_MAX_FAILURES=3
```

## Setup Instructions

1. Copy this file to `.env` in your project root
2. Replace `your_ollama_api_key_here` with your actual Ollama Cloud API key
3. Adjust paths and settings as needed for your environment
4. Ensure Chrome is installed and accessible at the specified path
5. Run `launch-chrome.bat` (Windows) or `launch-chrome.sh` (Linux/Mac) to start Chrome with remote debugging
6. Run `npm run auth` to authenticate with Google
7. Run `npm run dev` to start the application
