# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: annotation-sync.spec.ts >> annotations synchronize between two responders
- Location: e2e/annotation-sync.spec.ts:4:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Critical Fire Zone 1796918216790')
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Critical Fire Zone 1796918216790') with timeout 10000ms
  - waiting for getByText('Critical Fire Zone 1796918216790')

```

```yaml
- banner:
  - link "← Back to Cockpit":
    - /url: /
  - heading "Annotation Test 1796918204044" [level=1]
  - paragraph: Testing real-time annotation synchronization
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
  - definition: SE 3.7 m/s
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
    - /url: /incidents/a517e758-d398-4d62-8332-2a443c840174/join
  - heading "Responders (1)" [level=2]
  - list:
    - listitem:
      - strong: Drone Operator
      - text: — drone_operator
```

# Test source

```ts
  41  | 
  42  |     const incidentId = commander.url().split('/').pop();
  43  | 
  44  |     if (!incidentId) {
  45  |       throw new Error('Incident ID not found');
  46  |     }
  47  | 
  48  |     // 2. Open the same incident in the second browser.
  49  |     await responder.goto(commander.url());
  50  | 
  51  |     await expect(
  52  |       commander.getByText('Live connection: Connected')
  53  |     ).toBeVisible();
  54  | 
  55  |     await expect(
  56  |       responder.getByText('Live connection: Connected')
  57  |     ).toBeVisible();
  58  | 
  59  |     // 3. Join the second responder through the real API.
  60  |     const joinResponse = await request.post(
  61  |       `http://localhost:4000/api/incidents/${incidentId}/join`,
  62  |       {
  63  |         data: {
  64  |           name: 'Drone Operator',
  65  |           role: 'drone_operator',
  66  |         },
  67  |       }
  68  |     );
  69  | 
  70  |     expect(joinResponse.status()).toBe(201);
  71  | 
  72  |     await expect(
  73  |       commander.getByText('Drone Operator')
  74  |     ).toBeVisible();
  75  | 
  76  |     // 4. Enable marker placement.
  77  |     await commander
  78  |       .getByRole('button', { name: '+ Add Marker' })
  79  |       .click();
  80  | 
  81  |     await expect(
  82  |       commander.getByText(
  83  |         'Click a location on the map to place a marker.'
  84  |       )
  85  |     ).toBeVisible();
  86  | 
  87  |     // 5. Click on the Cesium map.
  88  |     const map = commander.locator('[data-testid="map-canvas"]');
  89  | 
  90  |     await expect(map).toBeVisible();
  91  | 
  92  |     const bounds = await map.boundingBox();
  93  | 
  94  |     if (!bounds) {
  95  |       throw new Error('Cesium map bounding box unavailable');
  96  |     }
  97  | 
  98  |     await commander.mouse.click(
  99  |       bounds.x + bounds.width * 0.7,
  100 |       bounds.y + bounds.height * 0.5
  101 |     );
  102 | 
  103 |     // 6. Complete the annotation form.
  104 |     await expect(
  105 |       commander.getByRole('heading', {
  106 |         name: 'New Map Annotation',
  107 |       })
  108 |     ).toBeVisible();
  109 | 
  110 |     const markerTitle = `Critical Fire Zone ${Date.now()}`;
  111 | 
  112 |     await commander
  113 |       .getByLabel('Marker title')
  114 |       .fill(markerTitle);
  115 | 
  116 |     await commander
  117 |       .getByLabel('Marker description')
  118 |       .fill('Fire detected near warehouse entrance');
  119 | 
  120 |     await commander
  121 |       .getByLabel('Marker priority')
  122 |       .selectOption('high');
  123 | 
  124 |     await commander
  125 |       .getByLabel('Marker author')
  126 |       .fill('Fire Commander');
  127 | 
  128 |     await commander
  129 |       .getByRole('button', { name: 'Save Marker' })
  130 |       .click();
  131 | 
  132 |     // 7. Confirm annotation in the creator's browser.
  133 |     await expect(
  134 |       commander.getByText(markerTitle)
  135 |     ).toBeVisible();
  136 | 
  137 |     // 8. Confirm real-time synchronization.
  138 |     // No refresh or navigation in responder browser.
  139 |     await expect(
  140 |       responder.getByText(markerTitle)
> 141 |     ).toBeVisible({ timeout: 10000 });
      |       ^ Error: expect(locator).toBeVisible() failed
  142 | 
  143 |     await expect(
  144 |       responder.getByText('Shared Annotations (1)')
  145 |     ).toBeVisible();
  146 | 
  147 |     console.log('Real-time annotation synchronization passed');
  148 |   } finally {
  149 |     await commanderContext.close();
  150 |     await responderContext.close();
  151 |   }
  152 | });
  153 | 
```