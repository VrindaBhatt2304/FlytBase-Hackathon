import { create } from 'zustand';

import type {
  AlertPayload,
  AttitudePayload,
  BatteryPayload,
  DeviceInfo,
  DockPayload,
  FlightStatusPayload,
  GlobalPositionPayload,
  HeartbeatPayload,
  TelemetryAttribute,
  VideoPayload,
} from '@cockpit/protocol';

export interface DeviceData {
  heartbeat?: HeartbeatPayload;
  global_position?: GlobalPositionPayload;
  attitude?: AttitudePayload;
  battery?: BatteryPayload;
  flight_status?: FlightStatusPayload;
  video?: VideoPayload;
  dock?: DockPayload;
}

export interface RigAlert extends AlertPayload {
  id: string;
  deviceId: string;
}

export type TrackPoint = [
  lon: number,
  lat: number,
  asl: number
];

const MAX_ALERTS = 20;
const MAX_TRACK = 2000;

let alertSeq = 0;

export interface TelemetryState {
  devices: DeviceInfo[];

  selectedDeviceId: string | null;

  data: Record<string, DeviceData>;

  // Track when each telemetry attribute was last received
  receivedAt: Record<
    string,
    Partial<Record<TelemetryAttribute, number>>
  >;

  track: Record<string, TrackPoint[]>;

  alerts: RigAlert[];

  /** Bumped by panTo(); the map flies to the device when it sees a new seq. */
  panRequest: {
    deviceId: string;
    seq: number;
  } | null;

  setDevices: (devices: DeviceInfo[]) => void;

  select: (deviceId: string) => void;

  panTo: (deviceId: string) => void;

  applyPayload: (
    deviceId: string,
    attribute: TelemetryAttribute,
    payload: unknown
  ) => void;

  pushAlert: (
    deviceId: string,
    alert: AlertPayload
  ) => void;

  dismissAlert: (id: string) => void;

  reset: () => void;
}

export const useTelemetryStore = create<TelemetryState>(
  (set, get) => ({
    devices: [],

    selectedDeviceId: null,

    panRequest: null,

    data: {},

    receivedAt: {},

    track: {},

    alerts: [],

    setDevices(devices) {
      const {
        selectedDeviceId: current,
        data,
        receivedAt,
        track,
      } = get();

      const ids = new Set(
        devices.map((device) => device.id)
      );

      const stillThere =
        current !== null && ids.has(current);

      const firstDrone =
        devices.find(
          (device) => device.type === 'drone'
        )?.id ??
        devices[0]?.id ??
        null;

      const prune = <T,>(
        record: Record<string, T>
      ): Record<string, T> =>
        Object.fromEntries(
          Object.entries(record).filter(([id]) =>
            ids.has(id)
          )
        );

      set({
        devices,

        selectedDeviceId: stillThere
          ? current
          : firstDrone,

        data: prune(data),

        receivedAt: prune(receivedAt),

        track: prune(track),
      });
    },

    select(deviceId) {
      set({
        selectedDeviceId: deviceId,
      });
    },

    panTo(deviceId) {
      set({
        panRequest: {
          deviceId,

          seq: (get().panRequest?.seq ?? 0) + 1,
        },
      });
    },

    applyPayload(deviceId, attribute, payload) {
      if (attribute === 'alerts') {
        get().pushAlert(
          deviceId,
          payload as AlertPayload
        );
        return;
      }

      const now = Date.now();

      set((state) => {
        const next: DeviceData = {
          ...(state.data[deviceId] ?? {}),

          [attribute]: payload,
        };

        const patch: Partial<TelemetryState> = {
          data: {
            ...state.data,

            [deviceId]: next,
          },

          receivedAt: {
            ...state.receivedAt,

            [deviceId]: {
              ...(state.receivedAt[deviceId] ?? {}),

              [attribute]: now,
            },
          },
        };

        if (attribute === 'global_position') {
          const position = (
            payload as GlobalPositionPayload
          ).position;

          const previousTrack =
            state.track[deviceId] ?? [];

          const appended: TrackPoint[] = [
            ...previousTrack,

            [
              position.longitude,
              position.latitude,
              position.elevation,
            ],
          ];

          patch.track = {
            ...state.track,

            [deviceId]:
              appended.length > MAX_TRACK
                ? appended.slice(-MAX_TRACK)
                : appended,
          };
        }

        return patch;
      });
    },

    pushAlert(deviceId, alert) {
      set((state) => {
        const entry: RigAlert = {
          ...alert,

          deviceId,

          id: `a-${++alertSeq}`,
        };

        const alerts = [
          ...state.alerts,
          entry,
        ];

        return {
          alerts:
            alerts.length > MAX_ALERTS
              ? alerts.slice(-MAX_ALERTS)
              : alerts,
        };
      });
    },

    dismissAlert(id) {
      set((state) => ({
        alerts: state.alerts.filter(
          (alert) => alert.id !== id
        ),
      }));
    },

    reset() {
      set({
        devices: [],

        selectedDeviceId: null,

        data: {},

        receivedAt: {},

        track: {},

        alerts: [],

        panRequest: null,
      });
    },
  })
);
