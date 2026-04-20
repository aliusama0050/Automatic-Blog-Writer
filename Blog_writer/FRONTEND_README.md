# Frontend Setup Instructions

## Quick Start

1. **Install Dependencies**

   ```bash
   npm install
   ```

2. **Start Development Servers**

   **Option 1: Use the development script (Windows)**

   ```bash
   dev.bat
   ```

   **Option 2: Start servers separately**

   ```bash
   # Terminal 1 - Backend API
   npm run dev

   # Terminal 2 - Frontend Dashboard
   npm run frontend:dev
   ```

3. **Access the Application**
   - Backend API: http://localhost:8080
   - Frontend Dashboard: http://localhost:3000

## Frontend Features

### 🎨 Modern UI Components

- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Glass Morphism**: Modern glassmorphism design with backdrop blur effects
- **Smooth Animations**: Hover effects, transitions, and loading states
- **Dark/Light Theme Ready**: Easy theme switching capability

### 📊 Dashboard Components

- **StatsGrid**: Real-time system statistics with animated counters
- **JobsPanel**: Job management with status tracking and progress bars
- **HealthPanel**: System health monitoring with tabbed interface
- **JobForm**: Intuitive job submission with validation
- **Toast Notifications**: User-friendly feedback system

### 🔄 Real-time Features

- **Auto-refresh**: Data updates every 5 seconds
- **Live Status**: Real-time job status updates
- **Progress Tracking**: Visual progress bars for running jobs
- **Health Monitoring**: Live system health indicators

### 📱 Responsive Breakpoints

- **Mobile**: < 768px - Single column layout
- **Tablet**: 768px - 1024px - Two column layout
- **Desktop**: > 1024px - Full dashboard layout

## Component Architecture

```
src/
├── app/
│   ├── globals.css          # Global styles and Tailwind utilities
│   ├── layout.tsx           # Root layout component
│   └── page.tsx             # Main dashboard page
├── components/
│   ├── Header.tsx           # Dashboard header with branding
│   ├── StatsGrid.tsx        # Statistics cards grid
│   ├── JobsPanel.tsx        # Job management panel
│   ├── HealthPanel.tsx      # Health monitoring panel
│   ├── JobForm.tsx          # Job submission form
│   ├── RefreshButton.tsx    # Manual refresh button
│   └── Toast.tsx            # Notification toast
├── hooks/
│   └── useApi.ts            # API integration hook
└── utils/
    └── formatters.ts        # Utility functions for formatting
```

## Styling System

### Tailwind CSS Configuration

- **Custom Colors**: Primary and secondary color palettes
- **Glass Effects**: Backdrop blur utilities
- **Animations**: Custom animation classes
- **Responsive**: Mobile-first responsive design

### Component Classes

- **glass-card**: Glass morphism effect with backdrop blur
- **gradient-text**: Gradient text effect
- **btn-primary**: Primary button styling
- **btn-secondary**: Secondary button styling
- **stat-card**: Statistics card styling
- **form-input**: Form input styling
- **status-badge**: Status indicator styling

## API Integration

### useApi Hook

The `useApi` hook provides:

- **Real-time Data**: Automatic data fetching and updates
- **Error Handling**: Comprehensive error management
- **Loading States**: Loading indicators and skeleton screens
- **Job Submission**: Form submission with validation

### API Endpoints

- `GET /api/jobs` - Fetch all jobs
- `GET /api/stats` - Fetch system statistics
- `GET /api/health` - Fetch health status
- `POST /api/run` - Submit new job

## Development Commands

```bash
# Frontend development
npm run frontend:dev          # Start Next.js dev server
npm run frontend:build        # Build for production
npm run frontend:start        # Start production server

# Backend development
npm run dev                   # Start Express server
npm run build                 # Build TypeScript
npm run start                 # Start production server

# Combined development
dev.bat                       # Start both servers (Windows)
```

## Environment Variables

```bash
# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8080

# Backend
PORT=8080
OPAL_URL=https://opal.google.com
# ... other backend variables
```

## Production Deployment

1. **Build Frontend**

   ```bash
   npm run frontend:build
   ```

2. **Build Backend**

   ```bash
   npm run build
   ```

3. **Start Production**
   ```bash
   npm run start
   ```

The production server will serve both the API and the built Next.js frontend.
