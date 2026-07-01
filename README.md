# Trakr

Trakr is a white-label-ready construction tool and material tracking app for jobsite inventory teams. It helps teams check materials in and out, track assignments to projects, scan QR labels, monitor low stock, review audit activity, and manage users through Supabase-backed authentication and data storage.

## Getting Started

Install dependencies:

```bash
npm install
```

Start the Expo app:

```bash
npx expo start
```

Build the web app:

```bash
npm run build
```

## Configuration

Runtime configuration lives in `.env.local`.

```bash
EXPO_PUBLIC_SUPABASE_URL=your-supabase-url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
TRAK4_API_KEY=your-trak4-api-key
```

Do not commit real API keys or service-role credentials. Supabase schema setup is documented in `supabase-schema.sql`.

## Product Notes

Trakr is no longer tied to any single company brand. Keep new copy generic unless a deployment-specific branding layer is introduced.
