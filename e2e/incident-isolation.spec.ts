
import { test, expect } from '@playwright/test';

test('annotations remain isolated between incidents', async ({
  browser,
  request,
}) => {
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();

  try {
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    async function createIncident(title: string) {
      const response = await request.post(
        'http://localhost:4000/api/incidents',
        {
          data: {
            title,
            description: 'Incident isolation test',
            type: 'fire',
            createdBy: 'Playwright Tester',
          },
        }
      );

      expect(response.status()).toBe(201);

      const body = await response.json();
      return body.incident.id as string;
    }

    const idA = await createIncident(`Fire A ${Date.now()}`);
    const idB = await createIncident(`Fire B ${Date.now()}`);

    await pageA.goto(`/incidents/${idA}`);
    await pageB.goto(`/incidents/${idB}`);

    await expect(
      pageA.getByText('Live connection: Connected')
    ).toBeVisible();

    await expect(
      pageB.getByText('Live connection: Connected')
    ).toBeVisible();

    const markerTitle = `Restricted Marker ${Date.now()}`;

    const annotationResponse = await request.post(
      `http://localhost:4000/api/incidents/${idA}/annotations`,
      {
        data: {
          title: markerTitle,
          description: 'Only Incident A should see this',
          priority: 'high',
          latitude: 21.2514,
          longitude: 81.6296,
          createdBy: 'Playwright Tester',
        },
      }
    );

    expect(annotationResponse.status()).toBe(201);

    // Incident A must receive the annotation.
    await expect(
      pageA.getByText(markerTitle)
    ).toBeVisible();

    // Incident B must not receive it.
    await expect(
      pageB.getByText(markerTitle)
    ).toHaveCount(0);

    // Verify Incident B's annotation list remains empty.
    await expect(
      pageB.getByText('Shared Annotations (0)')
    ).toBeVisible();

    // Recheck after the live event has had time to propagate.
    // This is a bounded observation period for the negative assertion.
    await pageB.waitForTimeout(1500);

    await expect(
      pageB.getByText(markerTitle)
    ).toHaveCount(0);

    console.log('Incident isolation passed');
  } finally {
    await contextA.close();
    await contextB.close();
  }
});
