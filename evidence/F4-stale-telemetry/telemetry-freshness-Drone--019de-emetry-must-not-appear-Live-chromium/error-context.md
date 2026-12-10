# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: telemetry-freshness.spec.ts >> Drone telemetry freshness >> stale telemetry must not appear Live
- Location: e2e/telemetry-freshness.spec.ts:9:3

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator:  getByTestId('telemetry-freshness')
Expected: "stale"
Received: "live"
Timeout:  12000ms

Call log:
  - Expect "toHaveAttribute" getByTestId('telemetry-freshness') with timeout 12000ms
  - waiting for getByTestId('telemetry-freshness')
    11 × locator resolved to <div data-state="live" aria-live="polite" data-testid="telemetry-freshness">…</div>
       - unexpected value "live"
    3 × locator resolved to <div aria-live="polite" data-state="delayed" data-testid="telemetry-freshness">…</div>
      - unexpected value "delayed"
    12 × locator resolved to <div data-state="live" aria-live="polite" data-testid="telemetry-freshness">…</div>
       - unexpected value "live"

```

```yaml
- text: "Telemetry:"
- strong: Live
```

# Test source

```ts
  1  | 
  2  | 
  3  | import { test, expect } from '@playwright/test';
  4  | 
  5  | const SIMULATOR_URL =
  6  |   process.env.SIMULATOR_URL ?? 'http://127.0.0.1:4100';
  7  | 
  8  | test.describe('Drone telemetry freshness', () => {
  9  |   test('stale telemetry must not appear Live', async ({
  10 |     page,
  11 |     request,
  12 |   }) => {
  13 |     const control = async (action: 'start' | 'stop') => {
  14 |       const response = await request.post(
  15 |         `${SIMULATOR_URL}/control`,
  16 |         {
  17 |           data: { action },
  18 |         }
  19 |       );
  20 | 
  21 |       expect(
  22 |         response.ok(),
  23 |         `Simulator ${action} request failed: ${response.status()}`
  24 |       ).toBeTruthy();
  25 |     };
  26 | 
  27 |     // Ensure the simulator is running before testing.
  28 |     await control('start');
  29 | 
  30 |     try {
  31 |       await page.goto('/');
  32 | 
  33 |       const freshness = page.getByTestId(
  34 |         'telemetry-freshness'
  35 |       );
  36 | 
  37 |       await expect(freshness).toBeVisible();
  38 | 
  39 |       // Confirm telemetry is initially arriving.
  40 |       await expect(freshness).toHaveAttribute(
  41 |         'data-state',
  42 |         'live',
  43 |         { timeout: 15000 }
  44 |       );
  45 | 
  46 |       // Stop telemetry generation.
  47 |       await control('stop');
  48 | 
  49 |       // The displayed telemetry must eventually become stale.
> 50 |       await expect(freshness).toHaveAttribute(
     |                               ^ Error: expect(locator).toHaveAttribute(expected) failed
  51 |         'data-state',
  52 |         'stale',
  53 |         { timeout: 12000 }
  54 |       );
  55 |     } finally {
  56 |       // Always restore the simulator.
  57 |       await control('start');
  58 |     }
  59 |   });
  60 | });
  61 | 
```