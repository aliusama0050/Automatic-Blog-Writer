# AI-Powered Opal Runner - Setup & Usage Guide

## 🚀 Quick Start

This guide will help you set up and run the AI-powered Opal automation system that uses GPT-OSS-120B via Ollama Cloud to intelligently interact with web pages.

## 📋 Prerequisites

- **Node.js** (v18 or higher)
- **Google Chrome** browser installed
- **Ollama Cloud API Key** (get one at [ollama.cloud](https://ollama.cloud))
- **Google Account** (for Opal access)

## 🔧 Installation

1. **Clone and install dependencies:**

   ```bash
   git clone <your-repo>
   cd Blog_writer
   npm install
   ```

2. **Set up environment variables:**
   Create a `.env` file in the project root:

   ```bash
   # Required: Opal Configuration
   OPAL_URL=https://opal.google.com

   # Required: AI Configuration (Ollama Cloud)
   OLLAMA_API_KEY=your_ollama_api_key_here
   OLLAMA_MODEL=gpt-oss-120b
   OLLAMA_API_URL=https://api.ollama.cloud/v1

   # Required: Chrome Configuration
   CHROME_EXECUTABLE_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe
   CHROME_DEBUGGING_PORT=9222
   CHROME_USER_DATA_DIR=C:\Users\%USERNAME%\AppData\Local\Google\Chrome\User Data

   # Optional: Customize timeouts and settings
   AI_TIMEOUT=30000
   AI_MAX_RETRIES=3
   AI_TEMPERATURE=0.1
   AI_MAX_TOKENS=1000

   # Optional: Download and output directories
   DOWNLOAD_DIR=./src/downloads
   OUTPUT_DIR=./src/out

   # Optional: Logging configuration
   LOG_LEVEL=info
   ENABLE_SCREENSHOTS=true
   ENABLE_TRACES=false
   LOG_DIR=./logs
   ```

## 🚀 Running the Application

### Step 1: Launch Chrome with Remote Debugging

**Windows:**

```bash
# Run the provided batch script
.\launch-chrome.bat
```

**Linux/Mac:**

```bash
# Run the provided shell script
chmod +x launch-chrome.sh
./launch-chrome.sh
```

**Manual Chrome Launch:**

```bash
# Windows
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="%TEMP%\chrome-debug-profile"

# Linux/Mac
google-chrome --remote-debugging-port=9222 --user-data-dir="/tmp/chrome-debug-profile"
```

### Step 2: Authenticate with Google

```bash
npm run auth
```

This will:

- Open Opal in your Chrome browser
- Prompt you to sign in to your Google account
- Complete any 2FA requirements
- Save the session for future use

### Step 3: Start the Application

```bash
npm run dev
```

The application will start on `http://localhost:3000`

## 🎯 Using the Application

### Web Interface

1. **Open your browser** to `http://localhost:3000`
2. **Submit a job** using the form:
   - Enter your Opal query in the main text field
   - Optionally add topic or additional query details
   - Click "Submit Job"
3. **Monitor progress** in the jobs panel
4. **Download results** when processing is complete

### API Usage

**Submit a job:**

```bash
curl -X POST http://localhost:3000/api/run \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Write a blog post about AI automation",
    "topic": "Technology",
    "query": "Focus on practical applications"
  }'
```

**Check job status:**

```bash
curl http://localhost:3000/api/jobs
```

**Download results:**

```bash
curl http://localhost:3000/api/download/{jobId}
```

## 🔍 How It Works

### AI-Powered Automation

The system uses **GPT-OSS-120B** via Ollama Cloud to:

1. **Analyze page structure** - Captures DOM elements and their properties
2. **Identify elements** - Uses natural language instructions to find buttons, inputs, etc.
3. **Execute actions** - Clicks, fills inputs, and waits for elements intelligently
4. **Validate results** - Confirms actions were successful

### Example AI Instructions

Instead of brittle CSS selectors, the system uses natural language:

- `"click the start button to begin the process"`
- `"fill the main text input field with the user's query"`
- `"click the submit or run button to start processing"`
- `"wait for download button or link to appear"`

### Key Benefits

- **No more broken selectors** - AI adapts to UI changes automatically
- **Natural language** - Easy to understand and maintain
- **Intelligent interaction** - AI understands context and semantics
- **Confidence scoring** - Know how reliable each action is

## 🛠️ Troubleshooting

### Common Issues

**"Failed to submit job"**

- Check if Chrome is running with remote debugging
- Verify your Ollama API key is correct
- Ensure you're authenticated with Google

**"AI analysis failed"**

- Check your internet connection
- Verify Ollama API key and credits
- Try reducing the instruction complexity

**"Chrome connection failed"**

- Make sure Chrome is running with `--remote-debugging-port=9222`
- Check if another process is using port 9222
- Restart Chrome with the launch script

### Debug Mode

Enable detailed logging:

```bash
LOG_LEVEL=debug npm run dev
```

Check logs in the `./logs` directory for detailed error information.

### Health Checks

Monitor system health:

```bash
# Check overall health
curl http://localhost:3000/api/health

# Check specific components
curl http://localhost:3000/api/stats
```

## 📊 Monitoring & Logs

### Log Files

- **Main logs:** `./logs/opal-runner-YYYY-MM-DD.log`
- **Screenshots:** `./logs/*-error-*.png` (on failures)
- **Traces:** `./logs/trace.json` (if enabled)

### Health Monitoring

The system provides real-time health monitoring:

- Browser connectivity
- AI service status
- Authentication state
- System performance metrics

## 🔧 Configuration Options

### AI Settings

```bash
# Model configuration
OLLAMA_MODEL=gpt-oss-120b
AI_TEMPERATURE=0.1
AI_MAX_TOKENS=1000

# Retry and timeout settings
AI_TIMEOUT=30000
AI_MAX_RETRIES=3
```

### Browser Settings

```bash
# Chrome configuration
CHROME_DEBUGGING_PORT=9222
BROWSER_TIMEOUT=30000
BROWSER_SLOW_MO=100
```

### Performance Settings

```bash
# Timeout configuration
NAV_TIMEOUT=120000
ELEMENT_TIMEOUT=60000
DOWNLOAD_TIMEOUT=180000
PROCESSING_TIMEOUT=600000
TOTAL_TIMEOUT=900000
```

## 🚨 Important Notes

1. **Keep Chrome running** - The application connects to Chrome via remote debugging
2. **API costs** - Ollama Cloud charges per API call, monitor your usage
3. **Rate limits** - Be mindful of API rate limits for large-scale usage
4. **Session persistence** - Chrome profile maintains your Google authentication

## 📞 Support

If you encounter issues:

1. Check the logs in `./logs/` directory
2. Verify all environment variables are set correctly
3. Ensure Chrome is running with remote debugging enabled
4. Test your Ollama API key independently

## 🔄 Updates & Maintenance

### Updating Dependencies

```bash
npm update
```

### Clearing Logs

```bash
# Clear old log files
rm -rf ./logs/*.log
rm -rf ./logs/*.png
```

### Resetting Authentication

```bash
# Clear Chrome profile and re-authenticate
rm -rf "%TEMP%\chrome-debug-profile"
npm run auth
```

---

**Ready to automate Opal with AI? Start with `npm run dev` and submit your first job!** 🎉
