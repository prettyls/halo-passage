import { getSchedulingAvailability, runSchedulingWithInterval } from './schedulingApi';

/**
 * Example usage of the scheduling API tool
 */
async function main() {
  // Get arguments from command line
  const uid = process.argv[2];
  const intervalSeconds = process.argv[3] ? parseFloat(process.argv[3]) : null;
  const repeatCount = process.argv[4] ? parseInt(process.argv[4], 10) : null;

  if (!uid) {
    console.error('Usage: npm run dev <uid> [interval_seconds] [repeat_count]');
    console.error('');
    console.error('Examples:');
    console.error('  npm run dev user123                    # Single fetch');
    console.error('  npm run dev user123 5 10               # Fetch 10 times, every 5 seconds');
    console.error('  npm run dev user123 0.5 20             # Fetch 20 times, every 0.5 seconds');
    process.exit(1);
  }

  try {
    // If interval and repeat count are provided, run with interval
    if (intervalSeconds !== null && repeatCount !== null) {
      const intervalMs = intervalSeconds * 1000;

      if (intervalMs < 0 || repeatCount < 1) {
        console.error('Error: interval must be >= 0 and repeat count must be >= 1');
        process.exit(1);
      }

      await runSchedulingWithInterval({
        uid,
        intervalMs,
        repeatCount,
        openBrowserOnAvailability: true,
        onData: (data, iteration) => {
          const hasAvailable = Array.isArray(data.availableDates) && data.availableDates.length > 0;
          const count = hasAvailable && data.availableDates ? data.availableDates.length : 0;
          console.log(`✓ Success - Iteration ${iteration} - Available dates: ${count}`);
          if (!hasAvailable) {
            console.log('Data:', JSON.stringify(data, null, 2));
          }
        },
        onError: (error, iteration) => {
          console.error(`✗ Failed - Iteration ${iteration}:`, error.message);
        }
      });
    } else {
      // Single fetch
      console.log(`Authenticating with UID: ${uid}...`);
      const availability = await getSchedulingAvailability(uid, true);

      console.log('\n7-Day Availability Data:');
      console.log(JSON.stringify(availability, null, 2));
    }
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

// Run the main function if this file is executed directly
if (require.main === module) {
  main();
}

