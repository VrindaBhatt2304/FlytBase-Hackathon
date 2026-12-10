

import { test, expect } from '@playwright/test';

const SIMULATOR_URL =
  process.env.SIMULATOR_URL ?? 'http://127.0.0.1:4100';

test.describe('Drone telemetry freshness', () => {
  test('stale telemetry must not appear Live', async ({
    page,
    request,
  }) => {
    const control = async (action: 'start' | 'stop') => {
      const response = await request.post(
        `${SIMULATOR_URL}/control`,
        {
          data: { action },
        }
      );

      expect(
        response.ok(),
        `Simulator ${action} request failed: ${response.status()}`
      ).toBeTruthy();
    };

    // Ensure the simulator is running before testing.
    await control('start');

    try {
      await page.goto('/');

      const freshness = page.getByTestId(
        'telemetry-freshness'
      );

      await expect(freshness).toBeVisible();

      // Confirm telemetry is initially arriving.
      await expect(freshness).toHaveAttribute(
        'data-state',
        'live',
        { timeout: 15000 }
      );

      // Stop telemetry generation.
      await control('stop');

      // The displayed telemetry must eventually become stale.
      await expect(freshness).toHaveAttribute(
        'data-state',
        'stale',
        { timeout: 12000 }
      );
    } finally {
      // Always restore the simulator.
      await control('start');
    }
  });
});
