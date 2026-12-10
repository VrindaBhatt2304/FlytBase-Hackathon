
import { test, expect } from '@playwright/test';

test('missed annotations recover after reconnect', async ({
  browser,
  request,
}) => {
  const context = await browser.newContext();

  try {
    const responder = await context.newPage();

    // Create a fresh incident.
    const response = await request.post(
      'http://localhost:4000/api/incidents',
      {
        data: {
          title: `Reconnect Test ${Date.now()}`,
          description: 'Testing missed annotation recovery',
          type: 'fire',
          createdBy: 'Test Commander',
        },
      }
    );

    expect(response.status()).toBe(201);

    const body = await response.json();
    const incidentId = body.incident.id;

    // Open incident with test-only socket controls enabled.
    await responder.goto(
      `/incidents/${incidentId}?e2eSocketControl=1`
    );

    await expect(
      responder.getByText('Live connection: Connected')
    ).toBeVisible();

    // Verify test control is installed.
    await expect.poll(async () =>
      responder.evaluate(
        () => typeof window.__incidentE2ESocket?.disconnect
      )
    ).toBe('function');

    await expect(
      responder.getByText('Shared Annotations (0)')
    ).toBeVisible();

    // Disconnect the incident socket.
    await responder.evaluate(() => {
      window.__incidentE2ESocket!.disconnect();
    });

    await expect(
      responder.getByText('Live connection: Disconnected')
    ).toBeVisible();

    // Create an annotation while the responder is offline.
    const markerTitle = `Offline Marker ${Date.now()}`;

    const annotationResponse = await request.post(
      `http://localhost:4000/api/incidents/${incidentId}/annotations`,
      {
        data: {
          title: markerTitle,
          description: 'Created while responder was disconnected',
          priority: 'high',
          latitude: 21.2514,
          longitude: 81.6296,
          createdBy: 'Test Commander',
        },
      }
    );

    expect(annotationResponse.status()).toBe(201);

    // It must not appear while disconnected.
    await expect(
      responder.getByText(markerTitle)
    ).toHaveCount(0);

    // Reconnect the socket.
    await responder.evaluate(() => {
      window.__incidentE2ESocket!.reconnect();
    });

    await expect(
      responder.getByText('Live connection: Connected')
    ).toBeVisible();

    // Missed annotation must appear without page refresh.
    await expect(
      responder.getByText(markerTitle)
    ).toBeVisible({ timeout: 10000 });

    await expect(
      responder.getByText('Shared Annotations (1)')
    ).toBeVisible();

    console.log('Reconnection recovery passed');
  } finally {
    await context.close();
  }
});
