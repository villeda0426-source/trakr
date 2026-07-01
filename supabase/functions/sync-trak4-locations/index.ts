type MaterialRow = {
  id: string;
  name: string;
  trak4_device_id: string;
};

type LocationResult = {
  latitude: number;
  longitude: number;
  reportedAt: string;
  raw?: unknown;
};

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? Deno.env.get('EXPO_PUBLIC_SUPABASE_URL') ?? '';
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const trak4ApiKey = Deno.env.get('TRAK4_API_KEY') ?? '';
const trak4BaseUrl = (Deno.env.get('TRAK4_API_BASE_URL') ?? 'https://api.trak-4.com').replace(/\/$/, '');

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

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

function normalizeLocation(payload: any): LocationResult | null {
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

async function supabaseRequest(path: string, init: RequestInit = {}) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: serviceRoleKey,
      authorization: `Bearer ${serviceRoleKey}`,
      'content-type': 'application/json',
      prefer: 'return=representation',
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase request failed ${response.status}: ${text}`);
  }

  return response;
}

async function listTrackedMaterials(): Promise<MaterialRow[]> {
  const query = new URLSearchParams({
    select: 'id,name,trak4_device_id',
    tracking_type: 'eq.GPS_TRACKER',
    trak4_device_id: 'not.is.null',
    is_deleted: 'eq.false',
  });
  const response = await supabaseRequest(`materials?${query.toString()}`);
  return await response.json();
}

async function getTrak4Location(deviceId: string): Promise<LocationResult | null> {
  if (!trak4ApiKey) return getMockLocation(deviceId);

  const response = await fetch(`${trak4BaseUrl}/devices/${encodeURIComponent(deviceId)}/location`, {
    headers: {
      authorization: `Bearer ${trak4ApiKey}`,
      'x-api-key': trak4ApiKey,
      accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Trak-4 request failed ${response.status}`);
  }

  return normalizeLocation(await response.json());
}

function getMockLocation(deviceId: string): LocationResult {
  const seed = Array.from(deviceId).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return {
    latitude: 29.7604 + ((seed % 100) - 50) / 1000,
    longitude: -95.3698 + (((seed * 7) % 100) - 50) / 1000,
    reportedAt: new Date().toISOString(),
  };
}

async function updateMaterialLocation(materialId: string, location: LocationResult) {
  await supabaseRequest(`materials?id=eq.${encodeURIComponent(materialId)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      last_seen_lat: location.latitude,
      last_seen_lng: location.longitude,
      last_seen_at: location.reportedAt,
      last_updated: new Date().toISOString(),
    }),
  });
}

Deno.serve(async () => {
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY' }, 500);
  }

  const materials = await listTrackedMaterials();
  const results = [];

  for (const material of materials) {
    try {
      const location = await getTrak4Location(material.trak4_device_id);
      if (!location) {
        results.push({ materialId: material.id, deviceId: material.trak4_device_id, status: 'no_location' });
        continue;
      }

      await updateMaterialLocation(material.id, location);
      results.push({ materialId: material.id, deviceId: material.trak4_device_id, status: 'updated' });
    } catch (error) {
      results.push({
        materialId: material.id,
        deviceId: material.trak4_device_id,
        status: 'error',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return json({
    provider: trak4ApiKey ? 'trak4' : 'mock',
    checked: materials.length,
    results,
  });
});
