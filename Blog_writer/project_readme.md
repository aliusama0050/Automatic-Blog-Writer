# Opal Runner - Enhanced Browser Automation System

A robust, production-ready system for automating Google Opal app interactions with comprehensive error handling, retry logic, and monitoring capabilities. Built as a single Next.js application with integrated API routes and modern React frontend.

## 🚀 Features

### Core Capabilities

- **Browser Automation**: AI-powered interaction with Google Opal web interface using GPT-OSS-120B via Ollama Cloud for intelligent element identification
- **Job Queue System**: Concurrent request handling with configurable limits
- **Comprehensive Logging**: Structured logging with performance metrics and debugging
- **Error Recovery**: Automatic retry with exponential backoff and error categorization
- **Health Monitoring**: System health checks and automatic recovery
- **Browser Pooling**: Efficient page reuse via Puppeteer connecting to remote Chrome instance

### Frontend Dashboard (Next.js Integrated)

- **Single Next.js Application**: Fully integrated Next.js application with API routes and frontend in one app
- **Real-time Updates**: Live job status and system health monitoring with auto-refresh
- **Interactive Job Management**: Submit, monitor, and download job results
- **Responsive Design**: Mobile-first design with Tailwind CSS and glass morphism effects
- **Toast Notifications**: User-friendly feedback system with smooth animations
- **Component-based Architecture**: Modular, reusable React components with TypeScript
- **Modern UI/UX**: Glass morphism design with smooth transitions and hover effects

### Reliability Features

- **AI Element Identification**: GPT-OSS-120B analyzes page DOM structure to intelligently identify elements using natural language instructions
- **Session Management**: Chrome profile-based authentication with persistent sessions
- **Resource Optimization**: Configurable resource blocking for faster page loads
- **Graceful Degradation**: System continues operating even with partial failures

## 🔐 Authentication Setup

### First-Time Setup

1. **Set up environment variables** in `.env`:

   ```bash
   OPAL_URL=https://opal.google.com
   OLLAMA_API_KEY=your_ollama_api_key_here
   OLLAMA_MODEL=gpt-oss-120b
   OLLAMA_API_URL=https://api.ollama.cloud/v1
   CHROME_DEBUGGING_PORT=9222
   CHROME_EXECUTABLE_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe
   CHROME_USER_DATA_DIR=C:\Users\%USERNAME%\AppData\Local\Google\Chrome\User Data
   ```

2. **Launch Chrome with Remote Debugging**:

   **Windows:**

   ```bash
   launch-chrome.bat
   ```

   **Linux/Mac:**

   ```bash
   ./launch-chrome.sh
   ```

3. **Authenticate with Google Opal**:

   ```bash
   npm run auth
   ```

   This will connect to the running Chrome instance and open Opal for authentication.

4. **Verify authentication**:
   ```bash
   npm run health-check
   ```
   Session should show as "Healthy" after successful authentication.

### Session Management

- **Chrome Profile**: Authentication is managed by Chrome user profile
- **Persistent Sessions**: Chrome maintains login state automatically
- **Remote Connection**: Puppeteer connects to Chrome via debugging port
- **Browser Pool**: Reuses pages from connected Chrome instance

### Job Management

#### `POST /api/run`

Submit a new Opal execution job.

**Request Body:**

```json
{
  "text": "string (optional)",
  "topic": "string (optional)",
  "query": "string (optional)"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "job-id",
    "status": "pending|running|completed|failed",
    "payload": { "text": "...", "topic": "...", "query": "..." },
    "result": {
      "success": true,
      "id": "job-id",
      "viewUrl": "/view/job-id",
      "downloadUrl": "/download/job-id"
    },
    "createdAt": 1234567890,
    "startedAt": 1234567890,
    "completedAt": 1234567890,
    "error": "string (if failed)"
  },
  "duration": 150,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### `GET /api/job/:id`

Get status of a specific job.

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "job-id",
    "status": "completed",
    "payload": { "text": "...", "topic": "...", "query": "..." },
    "result": { "success": true, "viewUrl": "/view/job-id" },
    "createdAt": 1234567890,
    "completedAt": 1234567890
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### `GET /api/jobs`

List all jobs in the system.

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "job-id-1",
      "status": "completed",
      "payload": { "text": "...", "topic": "...", "query": "..." },
      "result": { "success": true, "viewUrl": "/view/job-id-1" },
      "createdAt": 1234567890,
      "completedAt": 1234567890
    }
  ],
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### System Monitoring

#### `GET /api/health`

Comprehensive system health check.

**Response:**

```json
{
  "success": true,
  "data": {
    "status": "healthy|degraded|unhealthy",
    "checks": {
      "opal": true,
      "browser": true,
      "session": true,
      "storage": true,
      "browserPool": true
    },
    "lastCheck": 1234567890,
    "uptime": 3600000,
    "version": "1.0.0"
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### `GET /api/stats`

System statistics and metrics.

**Response:**

```json
{
  "success": true,
  "data": {
    "jobs": {
      "total": 10,
      "active": 2,
      "pending": 1,
      "completed": 6,
      "failed": 1
    },
    "browserPool": {
      "totalContexts": 3,
      "activeContexts": 2,
      "idleContexts": 1,
      "maxContexts": 3,
      "averageAge": 120000,
      "averageIdleTime": 30000
    },
    "health": {
      "consecutiveFailures": 0,
      "timeSinceLastCheck": 5000
    },
    "uptime": 3600000,
    "memory": {
      "rss": 50000000,
      "heapTotal": 20000000,
      "heapUsed": 15000000,
      "external": 1000000
    }
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Content Access

#### `GET /view/:id`

View generated HTML report in browser.

#### `GET /download/:id`

Download generated HTML report.

#### `GET /healthz`

Simple health check for Docker/Kubernetes.

## ⚙️ Configuration

### Environment Variables

#### Core Settings

- `OPAL_URL`: Google Opal app URL (required)
- `PORT`: Server port (default: 3000)
- `HEADLESS`: Browser headless mode (default: true)

#### Performance Settings

- `MAX_CONCURRENT_JOBS`: Maximum concurrent job processing (default: 3)
- `BROWSER_TIMEOUT`: Browser operation timeout in ms (default: 30000)
- `NAV_TIMEOUT`: Navigation timeout in ms (default: 120000)
- `ELEMENT_TIMEOUT`: Element interaction timeout in ms (default: 60000)
- `DOWNLOAD_TIMEOUT`: Download timeout in ms (default: 180000)
- `PROCESSING_TIMEOUT`: Processing wait timeout in ms (default: 300000)

#### Retry Settings

- `MAX_RETRIES`: Maximum retry attempts (default: 3)
- `RETRY_BASE_DELAY`: Base retry delay in ms (default: 1000)
- `RETRY_MAX_DELAY`: Maximum retry delay in ms (default: 10000)

#### Logging Settings

- `LOG_LEVEL`: Logging level (debug|info|warn|error, default: info)
- `ENABLE_SCREENSHOTS`: Enable screenshot capture on errors (default: true)
- `ENABLE_TRACES`: Enable browser traces (default: false)
- `LOG_DIR`: Log directory path (default: ./logs)

#### Storage Settings

- `STORAGE_STATE`: Path to browser storage state file
- `DOWNLOAD_DIR`: Directory for downloaded files
- `OUTPUT_DIR`: Directory for processed output files

### Configuration Files

#### `src/config/selectors.ts`

Defines element selectors with fallback strategies for resilient UI interaction.

#### `src/config/opalConfig.ts`

Centralized configuration management with environment overrides.

## 🏗️ Architecture

### Frontend (Next.js Integrated)

#### Components Structure

- **Dashboard**: Main application page with real-time data and auto-refresh
- **StatsGrid**: System statistics display with responsive cards and icons
- **JobsPanel**: Job management with status tracking, progress bars, and actions
- **HealthPanel**: System health monitoring with tabbed interface and analytics
- **JobForm**: Job submission form with validation and loading states
- **Toast**: Notification system for user feedback with smooth animations
- **RefreshButton**: Floating refresh button with loading animation
- **Header**: Branded header with gradient text and icons

#### Key Features

- **Next.js Integration**: Fully integrated with API routes, single application
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Real-time Updates**: Auto-refresh every 5 seconds with manual refresh option
- **Component-based**: Modular, reusable React components with TypeScript
- **Type Safety**: Full TypeScript support with proper interfaces
- **Modern UI**: Glass morphism design with smooth transitions and hover effects
- **State Management**: Custom hooks for API integration and data management

### Backend (Next.js API Routes)

#### Core Components

#### Browser Automation (`src/opalRunner.ts`)

- Main execution engine using Puppeteer with real Chrome browser
- Connects to remote Chrome instance via debugging port
- Resource blocking for performance optimization
- Comprehensive error handling and retry logic
- Integration with logging and monitoring systems

#### Page Interactions (`src/utils/pageInteractions.ts`)

- Reusable interaction utilities
- Smart waiting strategies
- Automatic retry with exponential backoff
- Screenshot capture on failures

#### Error Handling (`src/utils/errorHandler.ts`)

- Error categorization and classification
- Retry strategy determination
- Comprehensive error reporting with suggestions
- Session refresh for authentication errors

#### Browser Pool (`src/utils/browserPool.ts`)

- Page reuse for performance via Puppeteer
- Connects to remote Chrome instance via debugging port
- Automatic cleanup of idle pages
- Pool statistics and monitoring
- Graceful shutdown handling

#### Health Monitoring (`src/utils/healthCheck.ts`)

- Periodic system health checks
- Opal service availability monitoring
- Session validity verification
- Storage access validation

#### Logging System (`src/utils/logger.ts`)

- Structured logging with multiple levels
- Performance metrics tracking
- Screenshot and trace attachment
- File-based log persistence

### Data Flow

1. **Job Submission**: Client submits job via `POST /api/run`
2. **Queue Management**: Job added to queue, processed when capacity available
3. **Browser Automation**: Puppeteer connects to Chrome, navigates to Opal, fills forms, triggers processing
4. **Error Handling**: Automatic retries with exponential backoff on failures
5. **Content Processing**: Downloaded content sanitized and stored
6. **Response**: Client receives job status and access URLs

## 🛠️ Development

### Prerequisites

- Node.js 18+
- npm or pnpm
- Google Chrome browser installed
- Google account with Opal access

### Setup

1. **Install Dependencies**

   ```bash
   npm install
   ```

2. **Environment Configuration**

   ```bash
   cp .env.example .env
   # Edit .env with your Opal URL and settings
   ```

3. **Launch Chrome with Remote Debugging**

   **Windows:**

   ```bash
   launch-chrome.bat
   ```

   **Linux/Mac:**

   ```bash
   ./launch-chrome.sh
   ```

4. **Authentication Setup**

   ```bash
   npm run auth
   # Complete Google authentication in browser
   ```

5. **Development Server**

   **Single Next.js Application:**

   ```bash
   npm run dev
   ```

   **Using Development Scripts:**

   ```bash
   # Linux/Mac:
   ./dev.sh

   # Windows:
   dev.bat
   ```

### Scripts

- `npm run dev`: Start Next.js development server (port 3000)
- `npm run build`: Build Next.js application for production
- `npm run start`: Start production Next.js server
- `npm run auth`: Setup Google authentication with remote Chrome connection
- `npm run test-selectors`: Test and validate selectors
- `npm run health-check`: Check system health
- `npm run stats`: View system statistics

### Testing Selectors

Use the selector discovery tool to test and validate selectors:

```bash
npx tsx src/tools/selectorDiscovery.ts
```

## 🐳 Docker Deployment

### Docker Compose

```yaml
version: "3.9"
services:
  opal-runner:
    build: .
    container_name: opal-runner
    env_file:
      - .env
    ports:
      - "3000:3000"
    volumes:
      - ./volumes/storageState.json:/app/src/storageState.json
      - ./volumes/downloads:/app/src/downloads
      - ./volumes/out:/app/src/out
    shm_size: "1gb"
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:3000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
```

### Docker Commands

```bash
# Build image
docker build -t opal-runner .

# Run container
docker run -p 3000:3000 --env-file .env opal-runner

# Docker Compose
docker-compose up -d
```

## 📊 Monitoring & Observability

### Health Checks

- **Opal Availability**: Verifies Opal service is accessible
- **Browser Health**: Tests browser launch and basic operations
- **Session Validity**: Validates authentication state
- **Storage Access**: Confirms file system permissions

### Metrics

- Job processing statistics
- Browser pool utilization
- Error rates and types
- Performance metrics (execution times, retry counts)

### Logging

- Structured JSON logs with timestamps
- Performance metrics per operation
- Screenshots on failures for debugging
- Browser traces for complex issues

## 🔧 Troubleshooting

### Common Issues

#### Authentication Errors

- **Symptom**: "Authentication error" or session expired
- **Solution**: Re-run `npm run login` to refresh session
- **Prevention**: Enable automatic session refresh in config

#### Selector Failures

- **Symptom**: "Element not found" or "Selector error"
- **Solution**: Use selector discovery tool to find new selectors
- **Prevention**: Multiple fallback selectors configured

#### Timeout Issues

- **Symptom**: "Timeout" errors during processing
- **Solution**: Increase timeout values in configuration
- **Prevention**: Monitor Opal service responsiveness

#### Performance Issues

- **Symptom**: Slow job processing
- **Solution**: Enable resource blocking, increase browser pool size
- **Prevention**: Monitor browser pool statistics

### Debug Mode

Enable debug logging for detailed troubleshooting:

```bash
LOG_LEVEL=debug npm run dev
```

### Error Recovery

The system automatically handles:

- Network timeouts with retry
- Authentication failures with session refresh
- Selector changes with fallback strategies
- Browser crashes with context recreation

## 📈 Performance Optimization

### Browser Pooling

- Reuse browser contexts for multiple jobs
- Automatic cleanup of idle contexts
- Configurable pool size based on load

### Resource Blocking

- Block images, fonts, and analytics for faster loading
- Configurable resource blocking per type
- Maintains functionality while improving speed

### Concurrent Processing

- Configurable maximum concurrent jobs
- Queue management with priority handling
- Load balancing across browser contexts

## 🔒 Security

### Content Sanitization

- HTML sanitization using sanitize-html
- Removal of scripts and dangerous content
- CSP headers for additional protection

### Session Management

- Secure storage of authentication state
- Automatic session refresh
- No exposure of credentials in logs

### Resource Isolation

- Sandboxed browser contexts
- Limited file system access
- Network request filtering

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For issues and questions:

1. Check the troubleshooting section
2. Review logs for error details
3. Use health check endpoints for system status
4. Open an issue with detailed information
