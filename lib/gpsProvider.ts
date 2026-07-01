export type GpsLocation = {
  deviceId: string;
  latitude: number;
  longitude: number;
  reportedAt: string;
  raw?: unknown;
};

export type GpsDevice = {
  id: string;
  label?: string;
  serialNumber?: string;
  raw?: unknown;
};

export interface GpsProvider {
  getLocation(deviceId: string): Promise<GpsLocation | null>;
  listDevices(): Promise<GpsDevice[]>;
}

type Trak4Options = {
  apiKey?: string;
  baseUrl?: string;
};

function readNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function readTimestamp(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return new Date().toISOString();
}

function normalizeLocation(deviceId: string, payload: any): GpsLocation | null {
  const source = payload?.location ?? payload?.last_location ?? payload?.data ?? payload;
  const latitude =
    readNumber(source?.lat) ??
    readNumber(source?.latitude) ??
    readNumber(source?.position?.lat) ??
    readNumber(source?.position?.latitude);
  const longitude =
    readNumber(source?.lng) ??
    readNumber(source?.lon) ??
    readNumber(source?.longitude) ??
    readNumber(source?.position?.lng) ??
    readNumber(source?.position?.lon) ??
    readNumber(source?.position?.longitude);

  if (latitude === null || longitude === null) return null;

  return {
    deviceId,
    latitude,
    longitude,
    reportedAt: readTimestamp(
      source?.reported_at ??
      source?.reportedAt ??
      source?.timestamp ??
      source?.time ??
      source?.updated_at
    ),
    raw: payload,
  };
}

export class Trak4Provider implements GpsProvider {
  private apiKey?: string;
  private baseUrl: string;

  constructor(options: Trak4Options = {}) {
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? 'https://api.trak-4.com').replace(/\/$/, '');
  }

  async getLocation(deviceId: string): Promise<GpsLocation | null> {
    if (!this.apiKey) return getMockLocation(deviceId);

    const response = await fetch(`${this.baseUrl}/devices/${encodeURIComponent(deviceId)}/location`, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'X-API-Key': this.apiKey,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Trak-4 location request failed: ${response.status}`);
    }

    return normalizeLocation(deviceId, await response.json());
  }

  async listDevices(): Promise<GpsDevice[]> {
    if (!this.apiKey) return [];

    const response = await fetch(`${this.baseUrl}/devices`, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'X-API-Key': this.apiKey,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Trak-4 devices request failed: ${response.status}`);
    }

    const payload = await response.json();
    const devices = Array.isArray(payload) ? payload : payload?.devices ?? payload?.data ?? [];

    return devices.map((device: any) => ({
      id: String(device.id ?? device.device_id ?? device.serial ?? device.serial_number),
      label: device.name ?? device.label,
      serialNumber: device.serial ?? device.serial_number,
      raw: device,
    }));
  }
}

export function createGpsProvider(options: Trak4Options = {}): GpsProvider {
  return new Trak4Provider(options);
}

function getMockLocation(deviceId: string): GpsLocation {
  const seed = Array.from(deviceId).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return {
    deviceId,
    latitude: 29.7604 + ((seed % 100) - 50) / 1000,
    longitude: -95.3698 + (((seed * 7) % 100) - 50) / 1000,
    reportedAt: new Date().toISOString(),
  };
}
