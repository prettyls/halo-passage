# Scheduling API Tool

A TypeScript tool for interacting with the GTS Premium scheduling API.

## Features

- Authenticate with the scheduling API using a UID
- Fetch 7-day availability data
- Automatic browser opening when availability is found
- Repeated polling with configurable interval and count
- Type-safe TypeScript implementation
- Error handling and validation

## Installation

```bash
npm install
```

## Usage

### As a CLI tool

#### Single fetch
```bash
npm run dev <uid>
```

Example:
```bash
npm run dev user123
```

#### Repeated fetch with interval
```bash
npm run dev <uid> <interval_seconds> <repeat_count>
```

The tool will automatically:
- Poll the API at the specified interval
- Check if `availableDates` has at least one element
- **Open the default browser to https://scheduling-api.gtspremium.com** when availability is found
- Stop polling after opening the browser

Examples:
```bash
# Fetch 10 times, every 5 seconds
# Opens browser automatically if availability is found
npm run dev user123 5 10

# Fetch 20 times, every 0.5 seconds (500ms)
npm run dev user123 0.5 20

# Fetch 100 times, every 30 seconds
npm run dev user123 30 100
```

### As a module

```typescript
import {
  getSchedulingAvailability,
  authenticate,
  getAvailability7Days,
  runSchedulingWithInterval
} from './schedulingApi';

// Single fetch - full workflow (authenticate + fetch availability)
const availability = await getSchedulingAvailability('your-uid');

// Or use individual functions
const token = await authenticate('your-uid');
const availability = await getAvailability7Days(token);

// Repeated fetch with interval
// Browser will open automatically when availableDates has elements
await runSchedulingWithInterval({
  uid: 'your-uid',
  intervalMs: 5000,           // 5 seconds
  repeatCount: 10,            // 10 times
  openBrowserOnAvailability: true,  // Default: true
  onData: (data, iteration) => {
    console.log(`Iteration ${iteration}:`, data);
  },
  onError: (error, iteration) => {
    console.error(`Error on iteration ${iteration}:`, error.message);
  }
});
```

## Build

```bash
npm run build
```

## Run compiled version

```bash
npm start <uid>
```

## API

### `getSchedulingAvailability(uid: string)`

Main function that handles authentication and fetches 7-day availability.

- **Parameters**: `uid` - User ID for authentication
- **Returns**: Promise with availability data

### `runSchedulingWithInterval(options: SchedulingOptions)`

Runs the scheduling API fetch repeatedly at a given interval. Automatically opens the browser when availability is found.

- **Parameters**:
  - `options.uid` - User ID for authentication
  - `options.intervalMs` - Interval in milliseconds between each fetch
  - `options.repeatCount` - Number of times to repeat the fetch
  - `options.openBrowserOnAvailability` (optional, default: true) - Whether to open browser when availableDates has elements
  - `options.onData` (optional) - Callback function called with data on successful fetch
  - `options.onError` (optional) - Callback function called when an error occurs
- **Returns**: Promise that resolves when all iterations are complete or when availability is found
- **Behavior**: Stops polling and opens browser to https://scheduling-api.gtspremium.com when `availableDates` array has at least one element

### `authenticate(uid: string)`

Authenticates with the API and returns a token.

- **Parameters**: `uid` - User ID for authentication
- **Returns**: Promise with authentication token

### `getAvailability7Days(token: string)`

Fetches 7-day availability data.

- **Parameters**: `token` - Authentication token
- **Returns**: Promise with availability data

