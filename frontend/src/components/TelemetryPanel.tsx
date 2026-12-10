
import { useEffect, useState } from 'react';
import { useTelemetryStore } from '../store/telemetry.store';
import {
  socketClient,
  type SocketStatus,
} from '../socket/socket-client';
import { TESTIDS } from '../testids';

// ==========================================
// FAULT INJECTION SWITCHES
// ==========================================

// F4: Stale telemetry incorrectly shown as Live.
const FAULT_IGNORE_TELEMETRY_STALENESS =
  import.meta.env.VITE_FAULT_IGNORE_TELEMETRY_STALENESS === 'true';

// F6: Socket disconnection incorrectly ignored.
const FAULT_IGNORE_SOCKET_DISCONNECT =
  import.meta.env.VITE_FAULT_IGNORE_SOCKET_DISCONNECT === 'true';

// ==========================================
// CONSTANTS AND TYPES
// ==========================================

const WIND_DIRS = [
  'N/A',
  'calm',
  'N',
  'NE',
  'E',
  'SE',
  'S',
  'SW',
  'W',
  'NW',
];

const LIVE_AFTER_MS = 3000;
const STALE_AFTER_MS = 5000;

type Freshness =
  | 'Live'
  | 'Delayed'
  | 'Stale'
  | 'Unavailable'
  | 'Disconnected';

// ==========================================
// FRESHNESS CALCULATION
// ==========================================

function getFreshness(
  receivedAt: number | undefined,
  now: number
): Freshness {
  if (receivedAt === undefined) {
    return 'Unavailable';
  }

  const age = Math.max(0, now - receivedAt);

  // F4 fault injection.
  if (
    FAULT_IGNORE_TELEMETRY_STALENESS &&
    age > STALE_AFTER_MS
  ) {
    return 'Live';
  }

  if (age <= LIVE_AFTER_MS) {
    return 'Live';
  }

  if (age <= STALE_AFTER_MS) {
    return 'Delayed';
  }

  return 'Stale';
}

// ==========================================
// HELPERS
// ==========================================

function fmt(
  value: number | undefined,
  unit: string,
  digits = 1
): string {
  if (value === undefined || Number.isNaN(value)) {
    return '—';
  }

  return `${value.toFixed(digits)} ${unit}`;
}

function windLabel(
  direction: number | undefined
): string {
  if (direction === undefined) {
    return '';
  }

  return WIND_DIRS[direction + 1] ?? '';
}

// ==========================================
// COMPONENT
// ==========================================

export function TelemetryPanel() {
  const selected = useTelemetryStore(
    (state) => state.selectedDeviceId
  );

  const devices = useTelemetryStore(
    (state) => state.devices
  );

  const data = useTelemetryStore(
    (state) => state.data
  );

  const receivedAt = useTelemetryStore(
    (state) => state.receivedAt
  );

  // ========================================
  // SOCKET CONNECTION STATUS
  // ========================================

  const [socketStatus, setSocketStatus] =
    useState<SocketStatus>(() => socketClient.status);

  useEffect(() => {
    const unsubscribe = socketClient.onStatus(
      setSocketStatus
    );

    // Synchronize after registering the listener.
    setSocketStatus(socketClient.status);

    return unsubscribe;
  }, []);

  const isSocketDisconnected =
    socketStatus !== 'connected' &&
    !FAULT_IGNORE_SOCKET_DISCONNECT;

  // ========================================
  // CLOCK
  // ========================================

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  // ========================================
  // SELECTED DEVICE
  // ========================================

  const device = devices.find(
    (item) => item.id === selected
  );

  const droneId =
    device?.type === 'drone'
      ? device.id
      : device?.droneId;

  const dockId =
    device?.type === 'dock'
      ? device.id
      : device?.dockId;

  const drone = droneId
    ? data[droneId]
    : undefined;

  const dock = dockId
    ? data[dockId]?.dock
    : undefined;

  const timestamps = droneId
    ? receivedAt[droneId]
    : undefined;

  const dockTimestamps = dockId
    ? receivedAt[dockId]
    : undefined;

  const pos = drone?.global_position;
  const wind = dock?.weather.wind;

  const status =
    drone?.flight_status?.flight_status ?? 'unknown';

  // ========================================
  // TELEMETRY ROWS
  // ========================================

  const rows: Array<{
    label: string;
    value: string;
    testid: string;
    freshness: Freshness;
  }> = [
    {
      label: 'Battery',
      value: fmt(drone?.battery?.percent, '%', 0),
      testid: TESTIDS.telemetryBattery,
      freshness: getFreshness(
        timestamps?.battery,
        now
      ),
    },
    {
      label: 'Altitude RLT',
      value: fmt(pos?.position.height, 'm'),
      testid: TESTIDS.telemetryAltRlt,
      freshness: getFreshness(
        timestamps?.global_position,
        now
      ),
    },
    {
      label: 'Altitude AGL',
      value: fmt(pos?.position.height, 'm'),
      testid: TESTIDS.telemetryAltAgl,
      freshness: getFreshness(
        timestamps?.global_position,
        now
      ),
    },
    {
      label: 'Altitude ASL',
      value: fmt(pos?.position.elevation, 'm'),
      testid: TESTIDS.telemetryAltAsl,
      freshness: getFreshness(
        timestamps?.global_position,
        now
      ),
    },
    {
      label: 'H-Speed',
      value: fmt(pos?.speed.horizontal, 'm/s'),
      testid: TESTIDS.telemetryHSpeed,
      freshness: getFreshness(
        timestamps?.global_position,
        now
      ),
    },
    {
      label: 'V-Speed',
      value: fmt(pos?.speed.vertical, 'm/s'),
      testid: TESTIDS.telemetryVSpeed,
      freshness: getFreshness(
        timestamps?.global_position,
        now
      ),
    },
    {
      label: 'Heading',
      value: fmt(drone?.attitude?.yaw, '°', 0),
      testid: TESTIDS.telemetryHeading,
      freshness: getFreshness(
        timestamps?.attitude,
        now
      ),
    },
    {
      label: 'Wind',
      value: wind
        ? `${windLabel(wind.direction)} ${wind.speed.toFixed(1)} m/s`
        : '—',
      testid: TESTIDS.telemetryWind,
      freshness: getFreshness(
        dockTimestamps?.dock,
        now
      ),
    },
    {
      label: 'Dist. from home',
      value: fmt(
        pos?.home_position.distance,
        'm',
        0
      ),
      testid: TESTIDS.telemetryHomeDistance,
      freshness: getFreshness(
        timestamps?.global_position,
        now
      ),
    },
  ];

  // ========================================
  // OVERALL TELEMETRY STATUS
  // ========================================

  const calculatedFreshness = getFreshness(
    timestamps?.global_position,
    now
  );

  const overallFreshness: Freshness =
    isSocketDisconnected
      ? 'Disconnected'
      : calculatedFreshness;

  // ========================================
  // RENDER
  // ========================================

  return (
    <section className="panel">
      <h2 className="panel-title">
        <span>
          Drone Telemetry
          {device ? ` · ${device.name}` : ''}
        </span>

        <span
          data-testid={TESTIDS.statusFlight}
          className={`pill pill-${status}`}
        >
          {status}
        </span>
      </h2>

      <div
        data-testid="telemetry-freshness"
        data-state={overallFreshness.toLowerCase()}
        data-socket-status={socketStatus}
        data-f6-fault-enabled={String(
          FAULT_IGNORE_SOCKET_DISCONNECT
        )}
        aria-live="polite"
        style={{
          marginBottom: '12px',
          fontSize: '13px',
        }}
      >
        Telemetry:{' '}
        <strong>{overallFreshness}</strong>
      </div>

      <dl className="telemetry">
        {rows.map((row) => {
          const freshness: Freshness =
            isSocketDisconnected
              ? 'Disconnected'
              : row.freshness;

          return (
            <div
              key={row.testid}
              className="telemetry-row"
            >
              <dt>{row.label}</dt>

              <dd data-testid={row.testid}>
                {row.value}

                <span
                  data-testid={`${row.testid}-freshness`}
                  data-state={freshness.toLowerCase()}
                  title={`${row.label}: ${freshness}`}
                  style={{
                    marginLeft: '8px',
                    fontSize: '11px',
                    opacity: 0.8,
                  }}
                >
                  ({freshness})
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
