# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: telemetry-disconnection.spec.ts >> F6 - Telemetry connection loss >> telemetry must report Disconnected when Socket.IO disconnects
- Location: e2e/telemetry-disconnection.spec.ts:15:3

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator:  getByTestId('telemetry-freshness')
Expected: "disconnected"
Received: "delayed"
Timeout:  5000ms

Call log:
  - Expect "toHaveAttribute" getByTestId('telemetry-freshness') with timeout 5000ms
  - waiting for getByTestId('telemetry-freshness')
    11 × locator resolved to <div data-state="live" aria-live="polite" data-f6-fault-enabled="true" data-testid="telemetry-freshness" data-socket-status="disconnected">…</div>
       - unexpected value "live"
    2 × locator resolved to <div aria-live="polite" data-state="delayed" data-f6-fault-enabled="true" data-testid="telemetry-freshness" data-socket-status="disconnected">…</div>
      - unexpected value "delayed"

```

```yaml
- text: "Telemetry:"
- strong: Delayed
```

# Test source

```ts
  1   | 
  2   | import { test, expect } from '@playwright/test';
  3   | 
  4   | type TestSocketClient = {
  5   |   status: string;
  6   |   disconnect: () => void;
  7   |   connect: (url: string, orgId: string) => void;
  8   | };
  9   | 
  10  | type TestWindow = Window & {
  11  |   __testSocketClient?: TestSocketClient;
  12  | };
  13  | 
  14  | test.describe('F6 - Telemetry connection loss', () => {
  15  |   test('telemetry must report Disconnected when Socket.IO disconnects', async ({
  16  |     page,
  17  |   }) => {
  18  |     await page.goto('/');
  19  | 
  20  |     const freshness = page.getByTestId(
  21  |       'telemetry-freshness'
  22  |     );
  23  | 
  24  |     // Wait for live telemetry.
  25  |     await expect(freshness).toHaveAttribute(
  26  |       'data-state',
  27  |       'live',
  28  |       { timeout: 15000 }
  29  |     );
  30  | 
  31  |     // Confirm the test hook is available.
  32  |     const hookAvailable = await page.evaluate(() => {
  33  |       return Boolean(
  34  |         (window as TestWindow).__testSocketClient
  35  |       );
  36  |     });
  37  | 
  38  |     expect(
  39  |       hookAvailable,
  40  |       'Test socket hook is unavailable. Enable VITE_ENABLE_TEST_HOOKS=true in Vite development mode.'
  41  |     ).toBe(true);
  42  | 
  43  |     // Read the F6 flag from the rendered application.
  44  |     const faultEnabled = await freshness.getAttribute(
  45  |       'data-f6-fault-enabled'
  46  |     );
  47  | 
  48  |     console.log('F6 fault enabled:', faultEnabled);
  49  | 
  50  |     expect(
  51  |       faultEnabled,
  52  |       'Missing F6 configuration attribute'
  53  |     ).not.toBeNull();
  54  | 
  55  |     // Verify that the dashboard was connected.
  56  |     await expect(freshness).toHaveAttribute(
  57  |       'data-socket-status',
  58  |       'connected'
  59  |     );
  60  | 
  61  |     try {
  62  |       // Disconnect the real Socket.IO client.
  63  |       await page.evaluate(() => {
  64  |         const client = (
  65  |           window as TestWindow
  66  |         ).__testSocketClient;
  67  | 
  68  |         if (!client) {
  69  |           throw new Error('Test socket client unavailable');
  70  |         }
  71  | 
  72  |         client.disconnect();
  73  |       });
  74  | 
  75  |       // Verify the actual client disconnected.
  76  |       const clientStatus = await page.evaluate(() => {
  77  |         return (
  78  |           window as TestWindow
  79  |         ).__testSocketClient?.status;
  80  |       });
  81  | 
  82  |       expect(clientStatus).toBe('disconnected');
  83  | 
  84  |       // Verify the component received the change.
  85  |       await expect(freshness).toHaveAttribute(
  86  |         'data-socket-status',
  87  |         'disconnected',
  88  |         { timeout: 5000 }
  89  |       );
  90  | 
  91  |       const uiStatus = await freshness.getAttribute(
  92  |         'data-state'
  93  |       );
  94  | 
  95  |       console.log('Socket status:', clientStatus);
  96  |       console.log('Telemetry UI status:', uiStatus);
  97  | 
  98  |       // This must pass when F6 is OFF.
  99  |       // It must fail when F6 is ON.
> 100 |       await expect(freshness).toHaveAttribute(
      |                               ^ Error: expect(locator).toHaveAttribute(expected) failed
  101 |         'data-state',
  102 |         'disconnected',
  103 |         { timeout: 5000 }
  104 |       );
  105 |     } finally {
  106 |       // Reload to let the normal dashboard lifecycle
  107 |       // establish its Socket.IO connection again.
  108 |       await page.reload();
  109 |     }
  110 |   });
  111 | });
  112 | 
```