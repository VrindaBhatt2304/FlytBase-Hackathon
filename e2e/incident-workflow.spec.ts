
import { test, expect } from '@playwright/test';

test('two responders see live incident participation', async ({
  browser,
  request,
}) => {
  const commander = await browser.newContext();
  const responder = await browser.newContext();

  try {
    const pageA = await commander.newPage();
    const pageB = await responder.newPage();

    // 1. Create an incident through the actual UI.
    await pageA.goto('/incidents/new');

    const incidentTitle = `Playwright Fire ${Date.now()}`;

    await pageA.getByLabel('Incident Title').fill(incidentTitle);

    await pageA
      .getByLabel('Description')
      .fill('Automated multi-user incident response test');

    await pageA.getByLabel('Incident Type').selectOption('fire');

    await pageA
      .getByLabel('Operator Name')
      .fill('Fire Commander');

    await pageA
      .getByRole('button', { name: 'Create Incident' })
      .click();

    await expect(pageA).toHaveURL(
      /\/incidents\/[0-9a-f-]+$/
    );

    await expect(
      pageA.getByRole('heading', { name: incidentTitle })
    ).toBeVisible();

    const incidentUrl = pageA.url();
    const incidentId = incidentUrl.split('/').pop();

    if (!incidentId) {
      throw new Error('Incident ID missing from URL');
    }

    // 2. Open the same incident in a second browser session.
    await pageB.goto(incidentUrl);

    await expect(
      pageB.getByRole('heading', { name: incidentTitle })
    ).toBeVisible();

    // 3. Wait until both browser sessions are connected.
    await expect(pageA.getByText('Live connection: Connected'))
      .toBeVisible();

    await expect(pageB.getByText('Live connection: Connected'))
      .toBeVisible();

    // 4. Join the incident using the real backend API.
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

    // 5. Verify both browsers receive the participant update.
    await expect(
      pageA.getByText('Drone Operator')
    ).toBeVisible();

    await expect(
      pageB.getByText('Drone Operator')
    ).toBeVisible();

    console.log('Multi-user incident test passed');
    console.log(`Incident ID: ${incidentId}`);
  } finally {
    await commander.close();
    await responder.close();
  }
});
