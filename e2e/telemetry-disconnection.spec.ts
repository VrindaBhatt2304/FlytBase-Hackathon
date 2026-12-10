
import { test, expect } from '@playwright/test';

type TestSocketClient = {
  status: string;
  disconnect: () => void;
  connect: (url: string, orgId: string) => void;
};

type TestWindow = Window & {
  __testSocketClient?: TestSocketClient;
};

test.describe('F6 - Telemetry connection loss', () => {
  test('telemetry must report Disconnected when Socket.IO disconnects', async ({
    page,
  }) => {
    await page.goto('/');

    const freshness = page.getByTestId(
      'telemetry-freshness'
    );

    // Wait for live telemetry.
    await expect(freshness).toHaveAttribute(
      'data-state',
      'live',
      { timeout: 15000 }
    );

    // Confirm the test hook is available.
    const hookAvailable = await page.evaluate(() => {
      return Boolean(
        (window as TestWindow).__testSocketClient
      );
    });

    expect(
      hookAvailable,
      'Test socket hook is unavailable. Enable VITE_ENABLE_TEST_HOOKS=true in Vite development mode.'
    ).toBe(true);

    // Read the F6 flag from the rendered application.
    const faultEnabled = await freshness.getAttribute(
      'data-f6-fault-enabled'
    );

    console.log('F6 fault enabled:', faultEnabled);

    expect(
      faultEnabled,
      'Missing F6 configuration attribute'
    ).not.toBeNull();

    // Verify that the dashboard was connected.
    await expect(freshness).toHaveAttribute(
      'data-socket-status',
      'connected'
    );

    try {
      // Disconnect the real Socket.IO client.
      await page.evaluate(() => {
        const client = (
          window as TestWindow
        ).__testSocketClient;

        if (!client) {
          throw new Error('Test socket client unavailable');
        }

        client.disconnect();
      });

      // Verify the actual client disconnected.
      const clientStatus = await page.evaluate(() => {
        return (
          window as TestWindow
        ).__testSocketClient?.status;
      });

      expect(clientStatus).toBe('disconnected');

      // Verify the component received the change.
      await expect(freshness).toHaveAttribute(
        'data-socket-status',
        'disconnected',
        { timeout: 5000 }
      );

      const uiStatus = await freshness.getAttribute(
        'data-state'
      );

      console.log('Socket status:', clientStatus);
      console.log('Telemetry UI status:', uiStatus);

      // This must pass when F6 is OFF.
      // It must fail when F6 is ON.
      await expect(freshness).toHaveAttribute(
        'data-state',
        'disconnected',
        { timeout: 5000 }
      );
    } finally {
      // Reload to let the normal dashboard lifecycle
      // establish its Socket.IO connection again.
      await page.reload();
    }
  });
});
