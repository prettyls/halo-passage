import { runSchedulingWithInterval } from './src/schedulingApi';

/**
 * Example: Poll for availability every 5 seconds, up to 20 times
 * Browser will open automatically when availability is found
 */
async function example() {
  await runSchedulingWithInterval({
    uid: 'your-uid-here',
    intervalMs: 5000,  // 5 seconds
    repeatCount: 20,   // 20 times (total: 100 seconds max)
    openBrowserOnAvailability: true,
    onData: (data, iteration) => {
      const count = Array.isArray(data.availableDates) ? data.availableDates.length : 0;
      if (count > 0) {
        console.log(`🎉 Found ${count} available dates!`);
      } else {
        console.log(`No availability yet (iteration ${iteration})`);
      }
    },
    onError: (error, iteration) => {
      console.error(`Error on iteration ${iteration}:`, error.message);
    }
  });
}

example();

