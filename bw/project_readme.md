# Project README - Google Opal HTML Generator

## Current Status: ✅ ALL ISSUES RESOLVED

### Recent Fixes (v1.4.0)

#### HTML Preview Navigation Fix

- **Problem**: Clicking links inside the iframe caused the entire page to reload/navigate away from the app
- **Solution**:
  - Injected JavaScript into HTML content to detect iframe context and prevent navigation
  - Added event listeners to intercept link clicks, form submissions, and location changes
  - Updated iframe sandbox to allow scripts while maintaining security
- **Result**: Links in HTML preview no longer navigate away from the main application

#### JSON Extractor Hierarchical Structure

- **Problem**: Body content was dumped flat without hierarchical context
- **Solution**:
  - Added new `section` block type with nested content structure
  - Implemented hierarchical block building grouped by headings
  - Updated HTML sanitization to generate semantic `<section>` wrappers
- **Result**: JSON output now has proper hierarchical structure with content grouped under headings (24 sections created from the Hajj guide example)

#### Base64 Image Embedding

- **Problem**: Images in JSON were referenced by URLs, making the JSON dependent on external resources
- **Solution**:
  - Added `imageToBase64()` function to convert local images to base64 data URLs
  - Updated image processing in both gallery and blocks to embed images as base64
  - Made extraction process async to handle image conversion
- **Result**: JSON now contains embedded base64 images, making it completely self-contained and portable

### Previous Fixes (v1.2.0)

#### Download Issue Resolution

- **Problem**: Downloads were failing with "Download file not found" error
- **Root Cause**: CDP custom download path was breaking Chrome's native download flow and cookie inheritance
- **Solution**:
  - Removed custom `downloadPath` from CDP `Page.setDownloadBehavior`
  - Let Chrome use default Downloads folder to preserve authentication context
  - Added CDP event listeners (`Browser.downloadWillBegin`, `Browser.downloadProgress`)
  - Replaced fixed 5-second timeout with event-driven 60-second wait loop
  - Job completes when CDP confirms download finished

#### Debug Cleanup

- **Problem**: Debug screenshots were cluttering the output folder
- **Solution**: Removed debug screenshot calls during normal execution
- **Result**: Clean output folder, error screenshots still saved to `./downloads` when needed

#### Browser Toggle & Download Path (v1.2.0)

- **Problem**: Browser always opened visible, downloads went to Chrome's default folder, generic filenames
- **Solution**:
  - Added browser visibility toggle to JobForm component
  - Moved toggle from FileViewer to JobForm (where it belongs)
  - Configured CDP download behavior to use `./output` directory
  - Added Chrome `--download-directory` argument as fallback
  - Generate URL-friendly filenames from prompts (max 50 chars, slugified)
  - Made Puppeteer headless mode dynamic based on toggle setting
  - Added file existence fallback detection for download completion
  - Added automatic file renaming after download completion
  - Added timestamp to prevent filename collisions
- **Result**:
  - Toggle off = browser runs headless in background
  - Toggle on = browser visible for debugging
  - Files download directly to `./output` directory
  - Filenames match prompts with timestamps (e.g., "create-a-blog-post-1697301234567.html")
  - Robust download detection with multiple fallback mechanisms
  - No more file overwrites - each job gets a unique filename

#### Auto-rename & UX Improvements (v1.3.0)

- **Problem**: Default Opal filenames not renamed, re-extraction without JSON caused errors, iframe navigation issues
- **Solution**:
  - Added automatic detection and renaming of default Opal files ("Remix-saved.html")
  - Extract HTML `<title>` tag as fallback for filename generation
  - Extract JSON button works whether JSON exists or not (creates new JSON if needed)
  - Added iframe sandbox to prevent navigation and page reloads
  - Enhanced button labeling for clarity
- **Result**:
  - Default Opal files automatically renamed using HTML title (e.g., "AI vs. Humans..." → "ai-vs-humans-...")
  - Extract JSON button creates JSON files when they don't exist
  - Clicking links in iframe no longer reloads the entire page
  - Better user experience with clear button functionality

## API Endpoints

### POST /api/opal-job

**Purpose**: Start a new Opal HTML generation job

**Request Body**:

```json
{
  "prompt": "string - The prompt for Opal to generate HTML content",
  "showBrowser": "boolean - Whether to show browser window (optional, defaults to false)"
}
```

**Response**:

```json
{
  "jobId": "string - Unique job identifier",
  "status": "string - Current job status",
  "message": "string - Status message"
}
```

**Status Codes**:

- `200`: Job started successfully
- `400`: Invalid request (missing or empty prompt)
- `409`: Job already running
- `500`: Server error

### GET /api/opal-status/[jobId]

**Purpose**: Get current status of a running job

**Response**:

```json
{
  "id": "string - Job ID",
  "status": "string - Current status",
  "progress": "string - Progress description",
  "filename": "string - Downloaded filename (when completed)",
  "downloadUrl": "string - Download URL (when completed)",
  "error": "string - Error message (if failed)"
}
```

**Job Statuses**:

- `idle`: No job running
- `authenticating`: Logging into Google
- `waiting_for_start`: Waiting for start button
- `generating`: Opal is generating content
- `downloading`: Downloading generated HTML
- `completed`: Job finished successfully
- `failed`: Job failed with error

### GET /api/files

**Purpose**: List all generated HTML files with JSON extraction status

**Response**:

```json
{
  "files": [
    {
      "filename": "string - HTML filename",
      "htmlPath": "string - Full path to HTML file",
      "jsonPath": "string - Full path to JSON file (if exists)",
      "createdAt": "Date - File creation time",
      "size": "number - File size in bytes",
      "hasJson": "boolean - Whether JSON extraction exists"
    }
  ],
  "total": "number - Total files",
  "withJson": "number - Files with JSON extraction"
}
```

### GET /api/files/[filename]/html

**Purpose**: Download generated HTML file

**Response**: HTML file content

**Status Codes**:

- `200`: File found and served
- `404`: File not found
- `500`: Server error

### GET /api/files/[filename]/json

**Purpose**: Get extracted JSON content for an HTML file

**Response**: JSON content (format depends on extraction mode)

**Headers**:

- `X-Content-Format`: Either "payload-only" or "payload-with-debug"

**Status Codes**:

- `200`: JSON file found and served
- `404`: JSON file not found
- `500`: Server error

### POST /api/extract

**Purpose**: Manually re-extract JSON content from an HTML file

**Request Body**:

```json
{
  "filename": "string - HTML filename to extract from",
  "saveMode": "string - 'payload' or 'both' (optional, defaults to 'payload')"
}
```

**Response**:

```json
{
  "success": "boolean - Whether extraction succeeded",
  "message": "string - Success/error message",
  "jsonFilePath": "string - Path to generated JSON file",
  "saveMode": "string - Mode used for extraction"
}
```

**Status Codes**:

- `200`: Extraction completed successfully
- `400`: Invalid request (invalid filename or saveMode)
- `404`: HTML file not found
- `500`: Server error during extraction

### POST /api/rename-file

**Purpose**: Manually rename the most recent HTML file in the output directory

**Request Body**:

```json
{
  "newName": "string - New filename (must end with .html)"
}
```

**Response**:

```json
{
  "success": "boolean - Whether rename succeeded",
  "message": "string - Success message with old and new names",
  "oldName": "string - Original filename",
  "newName": "string - New filename"
}
```

**Status Codes**:

- `200`: File renamed successfully
- `400`: Invalid request (invalid filename format)
- `404`: No HTML files found in output directory
- `500`: Server error during rename

## HTML Extraction Schema

### PublishPayload Structure

The new HTML extractor outputs a rich, publish-ready payload with the following structure:

```typescript
interface PublishPayload {
  title: string; // Page title or og:title
  slug: string; // URL-friendly slug
  excerpt: string; // First meaningful paragraph (160 chars)
  canonicalUrl?: string; // Canonical URL if available
  tags: string[]; // From keywords, article:tag, JSON-LD
  categories: string[]; // From breadcrumb navigation
  author?: { name?: string; url?: string }; // From meta tags and JSON-LD
  publishedAt?: string; // ISO date from meta or time tags
  updatedAt?: string; // ISO date from meta or time tags
  coverImage?: ImageOut; // og:image or first large image
  images: ImageOut[]; // All images in content
  readingTimeMinutes: number; // Calculated reading time
  wordCount: number; // Total word count
  links: LinkOut[]; // All links with internal/external flag
  html: string; // Sanitized main content HTML
  blocks: Block[]; // Typed content blocks
}
```

### Content Extraction Features

- **Smart Content Targeting**: Prefers `<article>` → `<main>` → common containers → `<body>`
- **URL Normalization**: Resolves relative URLs using `<base href>` or canonical URL
- **Cover Image Heuristic**: Uses `og:image` or first large image in content
- **Excerpt Generation**: First meaningful paragraph, word-safe truncation at ~160 chars
- **Tag Extraction**: From `meta[name=keywords]`, `article:tag`, and JSON-LD
- **Category Detection**: From breadcrumb navigation elements
- **Author & Date Extraction**: From meta tags, `<time>` elements, and JSON-LD
- **HTML Sanitization**: Removes scripts, styles, and inline event handlers
- **Hierarchical Structure**: Content grouped under headings with semantic section wrappers
- **Structured Blocks**: Typed blocks for headings, paragraphs, images, lists, quotes, code, tables, sections

### Save Modes

- **Payload Only** (`saveMode: "payload"`): Saves only the PublishPayload object
- **With Debug** (`saveMode: "both"`): Saves `{ payload: PublishPayload, debug: ExtractedContentDebug }`

### Automatic Extraction

HTML files are automatically extracted to JSON when downloaded from Opal, using the default "payload only" mode.

## Current Implementation Details

### Download Process

1. **Click Download Button**: Triggers Chrome's native download
2. **CDP Event Monitoring**: Listens for `Browser.downloadWillBegin` and `Browser.downloadProgress`
3. **Event-Driven Wait**: Polls every second until `downloadCompleted = true`
4. **Job Completion**: Marks job complete when CDP confirms download finished
5. **File Location**: Files saved directly to `./output` directory
6. **Filename Generation**: URL-friendly slug generated from prompt (max 50 chars)
7. **Auto-Extraction**: JSON content automatically extracted using new publish-payload schema

### Error Handling

- **Download Timeout**: 60-second maximum wait time
- **CDP Event Errors**: Proper error messages for canceled/interrupted downloads
- **File Verification**: Uses CDP events instead of filesystem checks
- **Debug Screenshots**: Only captured on actual errors (saved to `./downloads`)

### Browser Configuration

- **Headless**: Dynamic based on `showBrowser` parameter (default: `true` for headless)
- **User Data**: Uses `./chrome-profile` for session persistence
- **Download Path**: `./output` directory (configured via CDP)
- **Timeout**: 30 minutes maximum for job execution

## UI Controls

### JobForm Component

- **Browser Toggle**: Choose between headless (background) and visible browser mode
- **Prompt Input**: Enter description of HTML content to generate
- **Form Validation**: Ensures prompt is provided before submission

### FileViewer Component

- **Save Mode Toggle**: Choose between "Publish Only" and "With Debug" extraction modes
- **Extract JSON Button**: Manually extract or re-extract JSON from HTML file with current save mode setting
- **Rename Controls**: Input field and button to rename the most recent HTML file
- **JSON Sub-tabs**: When viewing debug format, switch between "Publish Payload" and "Debug Info"
- **Content Summary**: Visual stats showing word count, reading time, images, links, blocks, tags, categories, and author
- **HTML Preview**: Always shows iframe preview of generated HTML (sandboxed to prevent navigation)

### Extraction Modes

- **Publish Only**: Clean, production-ready payload with sanitized HTML and typed blocks
- **With Debug**: Full extraction data including metadata, structured data, and debugging information

## Known Working Features

- ✅ Chrome auto-detection
- ✅ Google authentication flow
- ✅ Shadow DOM navigation
- ✅ Start button clicking
- ✅ Input field interaction
- ✅ Download button clicking
- ✅ **Download completion tracking**
- ✅ **File download to output directory**
- ✅ **Prompt-based filename generation**
- ✅ **HTML title-based filename fallback**
- ✅ **Browser visibility toggle**
- ✅ **Automatic JSON extraction with publish-payload schema**
- ✅ **Manual re-extraction with mode selection**
- ✅ **Enhanced JSON viewer with structured visualization**
- ✅ **Iframe sandbox to prevent navigation**
- ✅ **Extract JSON button for creating/updating JSON files**
- ✅ **Hierarchical JSON structure with content grouped under headings**
- ✅ **Semantic HTML with section wrappers for better content organization**
- ✅ **Base64 image embedding for self-contained JSON output**
- ✅ Error handling and recovery
- ✅ Real-time status updates

## Next Steps

- [ ] Input field selector verification
- [ ] End-to-end workflow testing
- [ ] Production deployment considerations

## Debug Information

- **Browser**: Dynamic based on user preference (default: headless for background operation)
- **Console Logging**: All browser console messages logged
- **Request Logging**: Opal-related network requests logged
- **Error Screenshots**: Saved to `./downloads` folder on errors
- **Debug Mode**: Real-time selector debugging available in UI

---

_Last Updated: Auto-rename with HTML title fallback, iframe sandbox, and smart re-extract validation added_
