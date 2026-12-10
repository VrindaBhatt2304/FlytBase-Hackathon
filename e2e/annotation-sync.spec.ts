
import { test, expect } from '@playwright/test';

test('annotations synchronize between two responders', async ({
  browser,
  request,
}) => {
  test.setTimeout(60000);

  const commanderContext = await browser.newContext();
  const responderContext = await browser.newContext();

  try {
    const commander = await commanderContext.newPage();
    const responder = await responderContext.newPage();

    // STEP 1: Create a unique incident through the UI.
    const title = `Annotation Test ${Date.now()}`;

    await commander.goto('/incidents/new');

    await commander
      .getByLabel('Incident Title')
      .fill(title);

    await commander
      .getByLabel('Description')
      .fill('Testing real-time annotation synchronization');

    await commander
      .getByLabel('Incident Type')
      .selectOption('fire');

    await commander
      .getByLabel('Operator Name')
      .fill('Fire Commander');

    await commander
      .getByRole('button', { name: 'Create Incident' })
      .click();

    await expect(commander).toHaveURL(
      /\/incidents\/[0-9a-f-]+$/
    );

    const incidentId = commander.url().split('/').pop();

    if (!incidentId) {
      throw new Error('Incident ID not found');
    }

    // STEP 2: Open the incident in a second browser.
    await responder.goto(commander.url());

    await expect(
      commander.getByText('Live connection: Connected')
    ).toBeVisible();

    await expect(
      responder.getByText('Live connection: Connected')
    ).toBeVisible();

    // STEP 3: Join the second responder through the API.
    const joinResponse = await request.post(
      `http://localhost:4000/api/incidents/${incidentId}/join`,
      {
        data: {
          name: 'Drone Operator',
          role: 'drone_operator',
        },
      }
    );

    expect(joinResponse.status()).toBe(201);

    await expect(
      commander.getByText('Drone Operator')
    ).toBeVisible();

    // STEP 4: Enable marker placement.
    await commander
      .getByRole('button', { name: '+ Add Marker' })
      .click();

    await expect(
      commander.getByText(
        'Click a location on the map to place a marker.'
      )
    ).toBeVisible();

    // STEP 5: Wait for the Cesium map.
    const map = commander.locator(
      '[data-testid="map-canvas"]'
    );

    await expect(map).toBeVisible({
      timeout: 20000,
    });

    const annotationForm = commander.getByRole(
      'heading',
      { name: 'New Map Annotation' }
    );

    // STEP 6: Attempt marker placement.
    // Cesium may take time to become interactive.
    const positions: [number, number][] = [
      [0.5, 0.5],
      [0.6, 0.5],
      [0.4, 0.5],
      [0.5, 0.4],
      [0.5, 0.6],
    ];

    let markerPlaced = false;

    for (let attempt = 0; attempt < positions.length; attempt++) {
      const bounds = await map.boundingBox();

      if (!bounds) {
        throw new Error(
          'Cesium map bounding box unavailable'
        );
      }

      const [x, y] = positions[attempt];

      console.log(
        `Attempting map click ${attempt + 1}`
      );

      await commander.mouse.click(
        bounds.x + bounds.width * x,
        bounds.y + bounds.height * y
      );

      try {
        await annotationForm.waitFor({
          state: 'visible',
          timeout: 2000,
        });

        markerPlaced = true;

        console.log(
          `Marker placement succeeded on attempt ${attempt + 1}`
        );

        break;
      } catch {
        console.log(
          `Map click attempt ${attempt + 1} did not open annotation form`
        );
      }
    }

    if (!markerPlaced) {
      throw new Error(
        'Unable to place marker after 5 attempts. ' +
        'Check Cesium initialization and map click handling.'
      );
    }

    // STEP 7: Complete the annotation form.
    const markerTitle = `Critical Fire Zone ${Date.now()}`;

    await commander
      .getByLabel('Marker title')
      .fill(markerTitle);

    await commander
      .getByLabel('Marker description')
      .fill('Fire detected near warehouse entrance');

    await commander
      .getByLabel('Marker priority')
      .selectOption('high');

    await commander
      .getByLabel('Marker author')
      .fill('Fire Commander');

    // STEP 8: Save the annotation.
    await commander
      .getByRole('button', { name: 'Save Marker' })
      .click();

    // STEP 9: Verify annotation in the commander's browser.
    await expect(
      commander.getByText(markerTitle)
    ).toBeVisible({
      timeout: 10000,
    });

    await expect(
      commander.getByText('Shared Annotations (1)')
    ).toBeVisible();

    // STEP 10: Verify real-time synchronization.
    // Do not refresh or navigate the responder's page.
    await expect(
      responder.getByText(markerTitle)
    ).toBeVisible({
      timeout: 10000,
    });

    await expect(
      responder.getByText('Shared Annotations (1)')
    ).toBeVisible();

    console.log(
      'Real-time annotation synchronization passed'
    );

  } finally {
    // Always close both browser contexts.
    await commanderContext.close();
    await responderContext.close();
  }
});
