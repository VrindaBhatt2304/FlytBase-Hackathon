# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: incident-isolation.spec.ts >> annotations remain isolated between incidents
- Location: e2e/incident-isolation.spec.ts:4:1

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  getByText('Restricted Marker 1796918936082')
Expected: 0
Received: 1
Timeout:  10000ms

Call log:
  - Expect "toHaveCount" getByText('Restricted Marker 1796918936082') with timeout 10000ms
  - waiting for getByText('Restricted Marker 1796918936082')
    19 × locator resolved to 1 element
       - unexpected value "1"

```

# Test source

```ts
  1  | 
  2  | import { test, expect } from '@playwright/test';
  3  | 
  4  | test('annotations remain isolated between incidents', async ({
  5  |   browser,
  6  |   request,
  7  | }) => {
  8  |   const contextA = await browser.newContext();
  9  |   const contextB = await browser.newContext();
  10 | 
  11 |   try {
  12 |     const pageA = await contextA.newPage();
  13 |     const pageB = await contextB.newPage();
  14 | 
  15 |     async function createIncident(title: string) {
  16 |       const response = await request.post(
  17 |         'http://localhost:4000/api/incidents',
  18 |         {
  19 |           data: {
  20 |             title,
  21 |             description: 'Incident isolation test',
  22 |             type: 'fire',
  23 |             createdBy: 'Playwright Tester',
  24 |           },
  25 |         }
  26 |       );
  27 | 
  28 |       expect(response.status()).toBe(201);
  29 | 
  30 |       const body = await response.json();
  31 |       return body.incident.id as string;
  32 |     }
  33 | 
  34 |     const idA = await createIncident(`Fire A ${Date.now()}`);
  35 |     const idB = await createIncident(`Fire B ${Date.now()}`);
  36 | 
  37 |     await pageA.goto(`/incidents/${idA}`);
  38 |     await pageB.goto(`/incidents/${idB}`);
  39 | 
  40 |     await expect(
  41 |       pageA.getByText('Live connection: Connected')
  42 |     ).toBeVisible();
  43 | 
  44 |     await expect(
  45 |       pageB.getByText('Live connection: Connected')
  46 |     ).toBeVisible();
  47 | 
  48 |     const markerTitle = `Restricted Marker ${Date.now()}`;
  49 | 
  50 |     const annotationResponse = await request.post(
  51 |       `http://localhost:4000/api/incidents/${idA}/annotations`,
  52 |       {
  53 |         data: {
  54 |           title: markerTitle,
  55 |           description: 'Only Incident A should see this',
  56 |           priority: 'high',
  57 |           latitude: 21.2514,
  58 |           longitude: 81.6296,
  59 |           createdBy: 'Playwright Tester',
  60 |         },
  61 |       }
  62 |     );
  63 | 
  64 |     expect(annotationResponse.status()).toBe(201);
  65 | 
  66 |     // Incident A must receive the annotation.
  67 |     await expect(
  68 |       pageA.getByText(markerTitle)
  69 |     ).toBeVisible();
  70 | 
  71 |     // Incident B must not receive it.
  72 |     await expect(
  73 |       pageB.getByText(markerTitle)
> 74 |     ).toHaveCount(0);
     |       ^ Error: expect(locator).toHaveCount(expected) failed
  75 | 
  76 |     // Verify Incident B's annotation list remains empty.
  77 |     await expect(
  78 |       pageB.getByText('Shared Annotations (0)')
  79 |     ).toBeVisible();
  80 | 
  81 |     // Recheck after the live event has had time to propagate.
  82 |     // This is a bounded observation period for the negative assertion.
  83 |     await pageB.waitForTimeout(1500);
  84 | 
  85 |     await expect(
  86 |       pageB.getByText(markerTitle)
  87 |     ).toHaveCount(0);
  88 | 
  89 |     console.log('Incident isolation passed');
  90 |   } finally {
  91 |     await contextA.close();
  92 |     await contextB.close();
  93 |   }
  94 | });
  95 | 
```