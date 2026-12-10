# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: reconnection.spec.ts >> missed annotations recover after reconnect
- Location: e2e/reconnection.spec.ts:4:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Offline Marker 1796921069773')
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Offline Marker 1796921069773') with timeout 10000ms
  - waiting for getByText('Offline Marker 1796921069773')

```

```yaml
- banner:
  - link "← Back to Cockpit":
    - /url: /
  - heading "Reconnect Test 1796921067458" [level=1]
  - paragraph: Testing missed annotation recovery
  - paragraph: "Status: active | Live connection: Connected"
- heading "Live Drone Operations" [level=2]
- paragraph: Monitor drone positions, telemetry and live video during this incident.
- button "+ Add Marker"
- complementary:
  - heading "Devices" [level=2]
  - list:
    - listitem: Drone 1 Dock 1 dock closed standby
    - listitem: Drone 2 Dock 2 dock closed standby
    - listitem: Drone 3 Dock 3 dock closed standby
    - listitem: Drone 4 Dock 4 dock closed standby
  - heading "Drone Telemetry · Drone 1 standby" [level=2]
  - term: Battery
  - definition: 100 %
  - term: Altitude RLT
  - definition: 0.0 m
  - term: Altitude AGL
  - definition: 0.0 m
  - term: Altitude ASL
  - definition: 560.0 m
  - term: H-Speed
  - definition: 0.0 m/s
  - term: V-Speed
  - definition: 0.0 m/s
  - term: Heading
  - definition: 47 °
  - term: Wind
  - definition: SE 5.7 m/s
  - term: Dist. from home
  - definition: 0 m
- main:
  - group "Map view":
    - button "2D"
    - button "3D" [pressed]
  - text: FPV · Drone 1 live
- heading "Shared Annotations (0)" [level=3]
- paragraph: No annotations added yet.
- complementary:
  - heading "Incident Team" [level=2]
  - link "+ Join this incident":
    - /url: /incidents/d1ce1781-531b-4320-bc12-154bd9d00aa8/join
  - heading "Responders (0)" [level=2]
  - paragraph: No responders have joined yet.
```

# Test source

```ts
  1   | 
  2   | import { test, expect } from '@playwright/test';
  3   | 
  4   | test('missed annotations recover after reconnect', async ({
  5   |   browser,
  6   |   request,
  7   | }) => {
  8   |   const context = await browser.newContext();
  9   | 
  10  |   try {
  11  |     const responder = await context.newPage();
  12  | 
  13  |     // Create a fresh incident.
  14  |     const response = await request.post(
  15  |       'http://localhost:4000/api/incidents',
  16  |       {
  17  |         data: {
  18  |           title: `Reconnect Test ${Date.now()}`,
  19  |           description: 'Testing missed annotation recovery',
  20  |           type: 'fire',
  21  |           createdBy: 'Test Commander',
  22  |         },
  23  |       }
  24  |     );
  25  | 
  26  |     expect(response.status()).toBe(201);
  27  | 
  28  |     const body = await response.json();
  29  |     const incidentId = body.incident.id;
  30  | 
  31  |     // Open incident with test-only socket controls enabled.
  32  |     await responder.goto(
  33  |       `/incidents/${incidentId}?e2eSocketControl=1`
  34  |     );
  35  | 
  36  |     await expect(
  37  |       responder.getByText('Live connection: Connected')
  38  |     ).toBeVisible();
  39  | 
  40  |     // Verify test control is installed.
  41  |     await expect.poll(async () =>
  42  |       responder.evaluate(
  43  |         () => typeof window.__incidentE2ESocket?.disconnect
  44  |       )
  45  |     ).toBe('function');
  46  | 
  47  |     await expect(
  48  |       responder.getByText('Shared Annotations (0)')
  49  |     ).toBeVisible();
  50  | 
  51  |     // Disconnect the incident socket.
  52  |     await responder.evaluate(() => {
  53  |       window.__incidentE2ESocket!.disconnect();
  54  |     });
  55  | 
  56  |     await expect(
  57  |       responder.getByText('Live connection: Disconnected')
  58  |     ).toBeVisible();
  59  | 
  60  |     // Create an annotation while the responder is offline.
  61  |     const markerTitle = `Offline Marker ${Date.now()}`;
  62  | 
  63  |     const annotationResponse = await request.post(
  64  |       `http://localhost:4000/api/incidents/${incidentId}/annotations`,
  65  |       {
  66  |         data: {
  67  |           title: markerTitle,
  68  |           description: 'Created while responder was disconnected',
  69  |           priority: 'high',
  70  |           latitude: 21.2514,
  71  |           longitude: 81.6296,
  72  |           createdBy: 'Test Commander',
  73  |         },
  74  |       }
  75  |     );
  76  | 
  77  |     expect(annotationResponse.status()).toBe(201);
  78  | 
  79  |     // It must not appear while disconnected.
  80  |     await expect(
  81  |       responder.getByText(markerTitle)
  82  |     ).toHaveCount(0);
  83  | 
  84  |     // Reconnect the socket.
  85  |     await responder.evaluate(() => {
  86  |       window.__incidentE2ESocket!.reconnect();
  87  |     });
  88  | 
  89  |     await expect(
  90  |       responder.getByText('Live connection: Connected')
  91  |     ).toBeVisible();
  92  | 
  93  |     // Missed annotation must appear without page refresh.
  94  |     await expect(
  95  |       responder.getByText(markerTitle)
> 96  |     ).toBeVisible({ timeout: 10000 });
      |       ^ Error: expect(locator).toBeVisible() failed
  97  | 
  98  |     await expect(
  99  |       responder.getByText('Shared Annotations (1)')
  100 |     ).toBeVisible();
  101 | 
  102 |     console.log('Reconnection recovery passed');
  103 |   } finally {
  104 |     await context.close();
  105 |   }
  106 | });
  107 | 
```