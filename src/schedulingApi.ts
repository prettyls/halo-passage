import fetch from 'node-fetch';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const BASE_URL = 'https://scheduling-api.gtspremium.com';

interface AuthResponse {
  token: string;
  [key: string]: any;
}

interface AvailabilityResponse {
  availableDates?: any[];
  [key: string]: any;
}

interface SchedulingOptions {
  uid: string;
  intervalMs: number;
  repeatCount: number;
  onData?: (data: AvailabilityResponse, iteration: number) => void;
  onError?: (error: Error, iteration: number) => void;
  openBrowserOnAvailability?: boolean;
}

/**
 * Authenticates with the scheduling API and returns the token
 * @param uid - User ID for authentication
 * @returns Authentication token
 */
async function authenticate(uid: string): Promise<string> {
  const url = `${BASE_URL}/authenticate`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ uid }),
    });

    if (!response.ok) {
      throw new Error(`Authentication failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json() as AuthResponse;

    if (!data.token) {
      throw new Error('No token found in authentication response');
    }

    return data.token;
  } catch (error) {
    throw new Error(`Authentication error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Fetches 7-day availability data using the provided token
 * @param token - Authentication token
 * @returns Availability data
 */
async function getAvailability7Days(token: string): Promise<AvailabilityResponse> {
  const url = `${BASE_URL}/availability7days/`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': token,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch availability: ${response.status} ${response.statusText}`);
    }

    const data = await response.json() as AvailabilityResponse;
    return data;
  } catch (error) {
    throw new Error(`Availability fetch error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Opens the default browser to the specified URL
 * @param url - URL to open
 */
async function openBrowser(url: string): Promise<void> {
  const platform = process.platform;
  let command: string;

  switch (platform) {
    case 'darwin': // macOS
      command = `open "${url}"`;
      break;
    case 'win32': // Windows
      command = `start "" "${url}"`;
      break;
    default: // Linux and others
      command = `xdg-open "${url}"`;
      break;
  }

  try {
    await execAsync(command);
    console.log(`✓ Opened browser to: ${url}`);
  } catch (error) {
    console.error(`Failed to open browser: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Checks if availability response has available dates
 * @param data - Availability response data
 * @returns True if there are available dates
 */
function hasAvailableDates(data: AvailabilityResponse): boolean {
  return Array.isArray(data.availableDates) && data.availableDates.length > 0;
}

/**
 * Main function that authenticates and fetches 7-day availability
 * @param uid - User ID for authentication
 * @param openBrowserOnAvailability - Whether to open browser if dates are available
 * @returns Availability data
 */
export async function getSchedulingAvailability(
  uid: string,
  openBrowserOnAvailability: boolean = false
): Promise<AvailabilityResponse> {
  // Step 1: Authenticate and get token
  const token = await authenticate(uid);

  // Step 2: Fetch availability using the token
  const availability = await getAvailability7Days(token);

  // Step 3: Check if we should open browser
  if (openBrowserOnAvailability && hasAvailableDates(availability)) {
    console.log(`\n🎉 Found ${availability.availableDates!.length} available date(s)!`);
    await openBrowser(BASE_URL);
  }

  return availability;
}

/**
 * Runs the scheduling API fetch repeatedly at a given interval
 * @param options - Configuration options for repeated execution
 * @returns Promise that resolves when all iterations are complete
 */
export async function runSchedulingWithInterval(options: SchedulingOptions): Promise<void> {
  const { uid, intervalMs, repeatCount, onData, onError, openBrowserOnAvailability = true } = options;

  console.log(`Starting scheduled fetch: ${repeatCount} times, every ${intervalMs}ms`);
  if (openBrowserOnAvailability) {
    console.log('Browser will open automatically if available dates are found');
  }

  let foundAvailability = false;

  for (let i = 1; i <= repeatCount; i++) {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] Iteration ${i}/${repeatCount}`);

    try {
      const data = await getSchedulingAvailability(uid, openBrowserOnAvailability && !foundAvailability);

      // Check if we found availability for the first time
      if (openBrowserOnAvailability && !foundAvailability && hasAvailableDates(data)) {
        foundAvailability = true;
        console.log('🎯 Stopping further checks - availability found and browser opened');
      }

      if (onData) {
        onData(data, i);
      } else {
        console.log('Availability data received:', JSON.stringify(data, null, 2));
      }

      // If we found availability and opened browser, we can stop
      if (foundAvailability) {
        console.log(`\n✓ Successfully found availability on iteration ${i}/${repeatCount}`);
        break;
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));

      if (onError) {
        onError(err, i);
      } else {
        console.error(`Error on iteration ${i}:`, err.message);
      }
    }

    // Wait for the interval before next iteration (except on the last one)
    if (i < repeatCount) {
      console.log(`Waiting ${intervalMs}ms until next fetch...`);
      await sleep(intervalMs);
    }
  }

  if (!foundAvailability) {
    console.log(`\n✗ Completed all ${repeatCount} iterations - no availability found`);
  }
}

/**
 * Helper function to sleep for a given number of milliseconds
 * @param ms - Milliseconds to sleep
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export { authenticate, getAvailability7Days, SchedulingOptions };

