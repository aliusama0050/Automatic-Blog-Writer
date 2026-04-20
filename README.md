# Blog Writer Automation Suite

A collection of Next.js applications for automating Google Opal content generation with browser automation, job management, and HTML extraction capabilities.

---

## 📁 Repository Structure

This repository contains two related implementations:

| Directory | Name | Description |
|-----------|------|-------------|
| `Blog_writer/` | **Opal Runner** | AI-powered Opal automation with job queue system, health monitoring, and AI element identification |
| `bw/` | **Google Opal HTML Generator** | Streamlined HTML generation with file management, JSON extraction, and Shadow DOM handling |

---

## 🚀 Implementation 1: Opal Runner (`Blog_writer/`)

A production-ready system for automating Google Opal interactions with comprehensive error handling, retry logic, and monitoring capabilities.

### Key Features

- **AI-Powered Browser Automation**: Uses GPT-OSS-120B via Ollama Cloud for intelligent element identification
- **Job Queue System**: Concurrent request handling with configurable limits
- **Browser Pooling**: Efficient page reuse via Puppeteer connecting to remote Chrome instance
- **Comprehensive Logging**: Structured logging with performance metrics and debugging
- **Error Recovery**: Automatic retry with exponential backoff and error categorization
- **Health Monitoring**: System health checks and automatic recovery

### Frontend Dashboard

- Real-time job status and system health monitoring
- Interactive job management with toast notifications
- Responsive glass morphism UI with Tailwind CSS
- Component-based React architecture with TypeScript

### Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Browser Automation**: Puppeteer Core
- **AI Integration**: Ollama Cloud API (GPT-OSS-120B)
- **Utilities**: nanoid, clsx, sanitize-html

---

## 🚀 Implementation 2: Google Opal HTML Generator (`bw/`)

A streamlined Next.js application for generating HTML content using Google Opal with robust file management and content extraction.

### Key Features

- **HTML Generation**: Automated content creation via Google Opal
- **File Management**: Automatic download handling with prompt-based naming
- **JSON Extraction**: Converts HTML to structured JSON with hierarchical content organization
- **Shadow DOM Support**: Handles Opal's Shadow DOM elements
- **Browser Visibility Toggle**: Choose between headless and visible browser modes
- **Chrome Auto-Detection**: Automatically finds Chrome installation

### Content Extraction

- **Structured Data**: Extracts headings, paragraphs, images, links, metadata
- **Hierarchical Organization**: Content grouped under section headings
- **Base64 Image Embedding**: Self-contained JSON output
- **Multiple Save Modes**: "Publish Only" or "With Debug" extraction

### Tech Stack

- **Framework**: Next.js 15 with Turbopack
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Browser Automation**: Puppeteer + Puppeteer Core
- **HTML Parsing**: Cheerio
- **State Management**: Zustand
- **Date Handling**: date-fns

---

## 🔐 Authentication

Both implementations require Google authentication for Opal access:

### Common Setup

1. **Launch Chrome with Remote Debugging**:
   ```bash
   # Windows
   launch-chrome.bat
   
   # Linux/Mac
   ./launch-chrome.sh
   ```

2. **Complete Google Login** in the browser window (first time only)

3. **Session Persistence**: Chrome profile maintains login state

### Environment Variables

Create `.env` files in each project directory:

```bash
# Opal Configuration
OPAL_URL=https://opal.withgoogle.com

# Chrome Configuration
CHROME_EXECUTABLE_PATH=/path/to/chrome
CHROME_USER_DATA_DIR=/path/to/chrome/profile
CHROME_DEBUGGING_PORT=9222

# For Opal Runner - Ollama AI
OLLAMA_API_KEY=your_ollama_api_key
OLLAMA_MODEL=gpt-oss-120b
OLLAMA_API_URL=https://api.ollama.cloud/v1
```

---

## 🛠️ Installation & Usage

### Opal Runner (`Blog_writer/`)

```bash
cd Blog_writer
npm install
npm run dev        # Start development server on port 3000
```

**Available Scripts:**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run auth` - Setup Google authentication
- `npm run health-check` - Check system health
- `npm run stats` - View system statistics

### Google Opal HTML Generator (`bw/`)

```bash
cd bw
npm install
npm run dev        # Start development server with Turbopack
```

**Available Scripts:**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run lint` - Run ESLint

---

## 📊 API Endpoints

### Opal Runner

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/run` | POST | Submit a new Opal execution job |
| `/api/jobs` | GET | List all jobs |
| `/api/job/:id` | GET | Get specific job status |
| `/api/health` | GET | System health check |
| `/api/stats` | GET | System statistics |

### Google Opal HTML Generator

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/opal-job` | POST | Start new HTML generation job |
| `/api/opal-status/:id` | GET | Check job status |
| `/api/download/:filename` | GET | Download generated file |
| `/api/extract` | POST | Extract JSON from HTML |
| `/api/files` | GET | List generated files |

---

## 🐳 Docker Support (Opal Runner)

```bash
cd Blog_writer
docker build -t opal-runner .
docker run -p 3000:3000 --env-file .env opal-runner
# Or use docker-compose
docker-compose up -d
```

---

## 📈 Comparison

| Feature | Opal Runner | Google Opal HTML Generator |
|---------|-------------|---------------------------|
| AI Element Detection | ✅ Ollama Cloud | ❌ Manual selectors |
| Job Queue | ✅ Advanced | ✅ Basic |
| Browser Pooling | ✅ Yes | ❌ Single instance |
| Health Monitoring | ✅ Comprehensive | ✅ Basic |
| JSON Extraction | ❌ No | ✅ Yes |
| Shadow DOM Handling | ⚠️ Limited | ✅ Full support |
| File Management | ✅ Downloads | ✅ Downloads + Extraction |
| UI Complexity | Higher | Lower |
| Next.js Version | 14 | 15 |

---

## 🔧 Troubleshooting

### Common Issues

**Authentication Errors**
- Re-run authentication script
- Verify Chrome is running with remote debugging
- Check Chrome profile path

**Download Failures**
- Ensure output/download directories exist
- Check file permissions
- Verify CDP download events are being received

**Browser Connection**
- Confirm Chrome debugging port (default: 9222)
- Check for conflicting Chrome instances
- Verify Chrome executable path

### Debug Mode

Enable detailed logging:
```bash
LOG_LEVEL=debug npm run dev
```

---

## 📝 License

MIT License - See individual project directories for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

---

*Built with Next.js, Puppeteer, and Google Opal*