# Supabase Edge Functions

## sync-trak4-locations

Polls location data for materials where `tracking_type = 'GPS_TRACKER'` and `trak4_device_id` is set, then updates `last_seen_lat`, `last_seen_lng`, and `last_seen_at`.

Required server-side environment variables:

```bash
SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-service-role-or-secret-key
TRAK4_API_KEY=your-trak4-api-key
TRAK4_API_BASE_URL=https://api.trak-4.com
```

`TRAK4_API_KEY` is optional during development. If it is missing, the function writes deterministic mock coordinates so the UI flow can be tested without hardware.

Deploy and schedule the function from the Supabase dashboard or CLI once the new project is connected. Use a 5-15 minute interval.
