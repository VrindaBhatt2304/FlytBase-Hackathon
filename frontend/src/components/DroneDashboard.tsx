
import { Suspense, lazy, useEffect } from 'react';
import { DEVICES_TOPIC } from '@cockpit/protocol';
import type { DeviceInfo } from '@cockpit/protocol';

import { apiFetch } from '../api/client';
import { config } from '../config';
import { useDeviceSubscriptions } from '../hooks/useDeviceSubscriptions';
import { socketClient } from '../socket/socket-client';
import { useTelemetryStore } from '../store/telemetry.store';

import { DeviceList } from './DeviceList';
import { TelemetryPanel } from './TelemetryPanel';
import { VideoTile } from './VideoTile';
import { AlertToasts } from './AlertToasts';

import type { Annotation } from '../api/annotations';
interface DroneDashboardProps {
  annotations?: Annotation[];
  placingMarker?: boolean;
  onMapClick?: (latitude: number, longitude: number) => void;
}
const CesiumMap = lazy(() =>
  import('./CesiumMap').then((module) => ({
    default: module.CesiumMap,
  }))
);

export function DroneDashboard({ annotations = [], placingMarker = false, onMapClick, }: DroneDashboardProps) {
  const devices = useTelemetryStore((state) => state.devices);
  const setDevices = useTelemetryStore((state) => state.setDevices);

  useEffect(() => {
    socketClient.connect(config.apiUrl, config.orgId);

    const unsubscribe = socketClient.subscribe(
      DEVICES_TOPIC,
      (payload) => {
        if (Array.isArray(payload)) {
          setDevices(payload as DeviceInfo[]);
        }
      }
    );

    let cancelled = false;

    apiFetch<{ devices: DeviceInfo[] }>('/api/devices')
      .then((response) => {
        if (
          !cancelled &&
          useTelemetryStore.getState().devices.length === 0
        ) {
          setDevices(response.devices);
        }
      })
      .catch((error) => {
        console.error('Failed to load devices:', error);
      });

    return () => {
      cancelled = true;
      unsubscribe();

      // Do not disconnect the shared Socket.IO client here.
      // The incident room also uses it for participant updates.
    };
  }, [setDevices]);

  useDeviceSubscriptions(devices, config.orgId);

  return (
    <div className="incident-drone-dashboard">
      <aside className="incident-drone-sidebar">
        <DeviceList />
        <TelemetryPanel />
      </aside>

      <main className="incident-drone-map">
        <Suspense
          fallback={
            <div className="map-loading">
              Loading drone map...
            </div>
          }
        >
        <CesiumMap annotations={annotations} placingMarker={placingMarker} onMapClick={onMapClick} />
        </Suspense>

        <VideoTile />
      </main>

      <AlertToasts />
    </div>
  );
}
