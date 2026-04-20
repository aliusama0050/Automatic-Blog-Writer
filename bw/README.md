# Google Opal HTML Generator

A Next.js application that automates Google Opal HTML generation using Puppeteer to control an installed Chrome browser. The app handles long-running generation tasks (up to 30 minutes) with robust polling and Shadow DOM interaction.

## 🚀 Current Status

### ✅ Implemented

- [x] Next.js 14+ with TypeScript and App Router
- [x] Chrome auto-detection for Windows paths
- [x] Generic polling service with 60s intervals and 30min timeout
- [x] Shadow DOM utilities with **ACTUAL OPAL SELECTORS** ✅
- [x] Job state management with single-job tracking
- [x] API routes for job execution and status polling
- [x] Frontend UI with real-time status updates
- [x] Comprehensive error handling and logging
- [x] **File download handling with CDP event tracking** ✅
- [x] **Start button Shadow DOM navigation** ✅
- [x] **Browser visibility and debugging features** ✅
- [x] **Comprehensive selector debugging system** ✅
- [x] **Real-time debug information display** ✅
- [x] **Removed false progress bar** ✅
- [x] **Fixed download functionality with CDP event tracking** ✅
- [x] **Removed debug screenshots from output folder** ✅

### 🔄 In Progress

- [ ] Input field and download button selector verification
- [ ] End-to-end workflow testing

### ⏳ Pending

- [ ] Production deployment considerations
- [ ] Performance optimizations
- [ ] Additional error recovery scenarios

## 🏗️ Architecture

### Project Structure

```
/src
  /app
    /api
      /opal-job/route.ts          # Job execution API
      /opal-status/[jobId]/route.ts # Job status polling
      /download/[filename]/route.ts  # File download
    /components
      - JobForm.tsx                # User input form
      - JobStatus.tsx              # Real-time status display
    page.tsx                       # Main UI
  /lib
    - puppeteer-service.ts         # Browser connection & navigation
    - shadow-dom-utils.ts          # Shadow DOM piercing utilities
    - polling-service.ts           # Element polling with timeouts
    - chrome-detector.ts           # Auto-detect Chrome paths
    - job-manager.ts               # Job state management
  /types
    - job.ts                       # TypeScript types
/output                            # Generated HTML files
```

### Key Components

#### 1. Chrome Detection (`/lib/chrome-detector.ts`)

- Auto-detects Chrome installation on Windows
- Common paths: Program Files, Program Files (x86), AppData
- Fallback to manual configuration
- Validates Chrome executable path

#### 2. Polling Service (`/lib/polling-service.ts`)

- Generic element polling with configurable intervals
- 60-second intervals (not more frequent to avoid rate limiting)
- 30-minute maximum timeout
- Progress callbacks for UI updates
- Screenshot capture on errors

#### 3. Shadow DOM Utilities (`/lib/shadow-dom-utils.ts`)

- **CRITICAL**: Placeholder selectors that need manual verification
- Functions for piercing multiple Shadow DOM levels
- Wait for Shadow DOM elements with polling
- Debug utilities for DOM structure inspection

#### 4. Puppeteer Service (`/lib/puppeteer-service.ts`)

- Browser initialization and connection
- Authentication flow with Google
- Main Opal job execution orchestration
- Error handling and cleanup

#### 5. Job Manager (`/lib/job-manager.ts`)

- Single-job-at-a-time state management
- Job states: idle, authenticating, waiting_for_start, generating, downloading, completed, failed
- Progress tracking and time estimation
- Event listeners for real-time updates

#### 6. Download System

- **CDP Event Tracking**: Uses Chrome DevTools Protocol to monitor download progress
- **Default Download Folder**: Files download to Chrome's default Downloads folder
- **Event-Driven Completion**: Waits for `Browser.downloadProgress` events instead of fixed timeouts
- **60-Second Timeout**: Maximum wait time for download completion
- **Clean Output Folder**: No debug images saved to output folder during normal operation

## 🔍 Shadow DOM Structure - CRITICAL

### Current Status: UPDATED WITH ACTUAL SELECTORS ✅

The Shadow DOM utilities have been updated with actual selectors discovered through manual inspection of the Opal site.

### Shadow DOM Structure Discovered:

1. **Main App**: `bb-main` element contains the primary shadow root
2. **Canvas Controller**: `bb-canvas-controller` (status="stopped") contains secondary shadow root
3. **Splitter**: `bb-splitter` contains tertiary shadow root with the actual UI elements
4. **Start Button**: `button#run` located deep within the shadow DOM hierarchy

### Actual Shadow DOM Path:

```
bb-main (host)
└── #shadow-root (open)
    └── #content > bb-app-controller
        └── #shadow-root (open)
            └── #content > app-basic
                └── #shadow-root (open)
                    ├── button#run (Start button) ✅
                    ├── #text-input (Input field)
                    └── #export-output-button (Download button) ✅
```

### Updated Selectors:

```typescript
const OPAL_SELECTORS = {
  hosts: {
    mainApp: "bb-main",
    canvasController: "bb-canvas-controller",
    splitter: "bb-splitter",
  },
  shadow: {
    startButton: "button#run", // ✅ VERIFIED
    inputField: "input[type='text']", // Need verification
    downloadButton: "#export-output-button", // ✅ VERIFIED
  },
};
```

### How to Update Selectors:

1. Use Chrome DevTools to inspect actual Shadow DOM structure
2. Update selectors in `/lib/shadow-dom-utils.ts`
3. Test each selector individually
4. Document findings in this README

## 🚨 Known Issues and Workarounds

### 1. Shadow DOM Selectors

- **Issue**: Current selectors are placeholders
- **Workaround**: Manual inspection required before first use
- **Priority**: CRITICAL

### 2. Chrome Path Detection

- **Issue**: May not detect Chrome in all installation scenarios
- **Workaround**: Manual configuration option in UI (planned)
- **Priority**: Medium

### 3. Long Polling Times

- **Issue**: 30-minute waits can feel unresponsive
- **Workaround**: Real-time progress updates and status messages
- **Priority**: Low

### 4. File Cleanup

- **Issue**: Downloaded files persist in downloads folder
- **Workaround**: Automatic cleanup after 5 minutes
- **Priority**: Low

## 🔍 Debugging System

### Real-time Selector Debugging

The application now includes a comprehensive debugging system that displays what selectors are being found and which ones are currently visible. This helps identify issues with element detection and visibility.

#### Debug Features:

1. **Debug Information Panel**: Toggle-able UI component that shows:

   - Current selector status (found/not found, visible/hidden)
   - Element count and properties
   - Real-time updates every 3 seconds
   - Detailed element information (tag, id, class, text, attributes)

2. **Enhanced Logging**: All selector operations now include detailed debugging:

   - Initial debug check before polling
   - Periodic debug updates during polling
   - Final debug check on timeout
   - Comprehensive Shadow DOM analysis

3. **Alternative Selector Discovery**: Automatically searches for alternative selectors when current ones fail:
   - Searches for elements matching common patterns
   - Provides suggestions for better selectors
   - Shows all visible elements matching search criteria

#### How to Use Debug Mode:

1. Start a job as normal
2. Click "Enable Debug Mode" button in the UI
3. Watch real-time selector information update
4. Use the information to identify and fix selector issues

#### Debug API Endpoint:

```
GET /api/debug-info/[jobId]
```

Returns comprehensive debug information including:

- Regular selector status
- Shadow DOM element status
- Alternative selector suggestions
- Element details and properties

## 🧪 Testing Strategy

### Manual Testing Checklist:

- [ ] Chrome auto-detection works
- [ ] Browser launches successfully
- [ ] Google authentication flow
- [ ] Shadow DOM selectors work (after inspection)
- [ ] Start button detection and clicking
- [ ] Input field detection and text entry
- [ ] Download button detection and clicking
- [ ] File download and cleanup
- [ ] Error handling and recovery
- [ ] 30-minute timeout scenarios

### Test Scenarios:

1. **First-time setup**: Complete authentication flow
2. **Normal operation**: Submit prompt and wait for completion
3. **Error scenarios**: Network issues, timeouts, browser crashes
4. **Edge cases**: Empty prompts, very long prompts, special characters

## 🔧 Configuration

### Environment Variables:

```bash
OPAL_URL=https://opal.withgoogle.com/?flow=drive:/1YTZXQeqDRMTuZ_3HrKus9z63xVMIgj4C&shared&mode=app
CHROME_USER_DATA_DIR=./chrome-profile
OUTPUT_DIR=./output
MAX_WAIT_TIME=1800000
POLL_INTERVAL=60000
```

### Next.js Configuration:

- API route timeout: 30 minutes
- Server external packages: puppeteer, puppeteer-core
- Dynamic rendering for all routes

## 🚀 Getting Started

### Prerequisites:

- Node.js 18+
- Google Chrome installed
- Windows OS (Chrome detection optimized for Windows)

### Installation:

```bash
npm install
```

### Development:

```bash
npm run dev
```

### Production:

```bash
npm run build
npm start
```

## 📝 Recent Changes

### v1.1.0 - Download Fix & Cleanup

- **Fixed download functionality** with CDP event tracking
- **Removed debug screenshots** from output folder during normal operation
- **Improved download reliability** by using Chrome's default download folder
- **Added download progress monitoring** with 60-second timeout
- **Enhanced error handling** for download failures

### v1.0.0 - Initial Implementation

- Complete project structure setup
- All core services implemented
- Frontend UI with real-time updates
- Comprehensive error handling
- **CRITICAL**: Shadow DOM selectors need manual verification

## 🔮 Next Steps

### Immediate (High Priority):

1. **Manual Opal site inspection** - Update Shadow DOM selectors
2. **End-to-end testing** - Verify complete workflow
3. **Selector validation** - Test each selector individually

### Short Term (Medium Priority):

1. Add manual Chrome path configuration
2. Implement retry logic for failed jobs
3. Add job history and persistence
4. Improve error messages and user guidance

### Long Term (Low Priority):

1. Support for multiple concurrent jobs
2. Docker containerization
3. Cloud deployment considerations
4. Performance monitoring and analytics

## 🛠️ Troubleshooting

### Common Issues:

#### Chrome Not Found

- **Error**: "Chrome not found in common locations"
- **Solution**: Install Google Chrome or configure path manually
- **Debug**: Check Chrome installation paths

#### Authentication Timeout

- **Error**: "Authentication timeout - please try again"
- **Solution**: Complete Google login within 5 minutes
- **Debug**: Check browser window is open and accessible

#### Job Timeout

- **Error**: "Start button not found after 30 minutes"
- **Solution**: Check Opal site is accessible, verify selectors
- **Debug**: Use Shadow DOM debug utilities

#### Download Failed

- **Error**: "Download timeout - file did not complete within 60 seconds"
- **Solution**: Check network connection and Opal site availability
- **Debug**: Check Chrome's default Downloads folder for the file

### Debug Commands:

```typescript
// Debug Shadow DOM structure
await ShadowDOMUtils.debugShadowDOMStructure(page, "host-selector");

// Check browser status
PuppeteerService.getStatus();

// Get job statistics
JobManager.getJobStats();

// Take debug screenshot
await PuppeteerService.takeDebugScreenshot("debug-context");
```

### Debugging Features:

- **Visible Browser**: Browser always runs in visible mode (`headless: false`)
- **Console Logging**: All browser console messages are logged to terminal
- **Request Logging**: Opal-related network requests are logged
- **Error Screenshots**: Automatic screenshots on errors (saved to ./downloads folder)
- **Page Error Logging**: JavaScript errors are captured and logged
- **Maximized Window**: Browser starts maximized for better visibility
- **Real-time Selector Debugging**: Live display of what selectors are found and visible
- **Comprehensive Debug Information**: Detailed element information including:
  - Element visibility status
  - Element count and properties
  - Shadow DOM structure analysis
  - Alternative selector suggestions
- **Debug UI Component**: Toggle-able debug panel showing:
  - Current selector status
  - Found vs visible elements
  - Element details (tag, id, class, text, attributes)
  - Real-time updates every 3 seconds

## 🔒 Security Considerations

- Never log or store user credentials
- Use Chrome's built-in session management
- Validate and sanitize user inputs
- Secure file download paths
- Clean up downloaded files after delivery
- Validate filename parameters to prevent directory traversal

## 📊 Performance Notes

- Polling interval: 60 seconds (optimized for rate limiting)
- Maximum wait time: 30 minutes (Opal generation limit)
- Browser timeout: 5 minutes for navigation
- File cleanup: 5 minutes after download
- Memory usage: Single browser instance, single job at a time

## 🤝 Contributing

1. Read this README thoroughly
2. Update Shadow DOM selectors after manual inspection
3. Test all changes with actual Opal site
4. Update README.md with any findings
5. Follow existing code patterns and error handling

## 📄 License

MIT License - See LICENSE file for details

---

**CRITICAL REMINDER**: This application requires manual inspection of the Google Opal site's Shadow DOM structure before it can function properly. The current selectors are placeholders and must be updated with actual values discovered through Chrome DevTools inspection.
