# Real-time Location Map

A Next.js app that shows every active visitor on a shared map. Open the deployed link on multiple phones or laptops, allow location access, and everyone sees each other in near real time.

## How it works

1. Each browser generates an anonymous ID and asks for your name.
2. After you allow location access, the app sends periodic heartbeats to the API.
3. Active locations are stored in Upstash Redis with a short TTL.
4. Every few seconds, all clients fetch the list of active users and render them on a Leaflet map.

You always see yourself (green marker) and everyone else (blue markers).

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For local testing without Redis, the app uses an in-memory store in development only. That works on one machine, but not across multiple devices.

To test across devices locally, connect Upstash Redis (see below).

## Deploy to Vercel

### 1. Push this repo to GitHub

### 2. Import the project in Vercel

Create a new Vercel project from the repository.

### 3. Add Upstash Redis

Production requires shared storage because Vercel functions are stateless.

1. In the Vercel project, open **Storage** or **Integrations**.
2. Add **Upstash Redis**.
3. Vercel will inject:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`

Redeploy after adding the database.

### 4. Share the URL

Send the Vercel link to anyone you want on the map. Each person must:

1. Open the link (HTTPS is required for geolocation).
2. Enter a name.
3. Allow location access in the browser.

Locations disappear about 90 seconds after someone closes the tab or stops sending heartbeats.

## Privacy notes

- Anyone with the link can see active users on the map.
- There is no account system; IDs are random browser IDs.
- Only share the URL with people you trust.

## Tech stack

- Next.js App Router
- Leaflet + OpenStreetMap tiles
- Upstash Redis for active location storage
