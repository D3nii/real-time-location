import { NextResponse } from "next/server";

import {
  isUsingSharedStore,
  listActiveLocations,
  upsertLocation,
} from "@/lib/location-store";
import type { LocationUpdatePayload } from "@/lib/types";

function isValidCoordinate(lat: number, lng: number) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export async function GET() {
  const locations = await listActiveLocations();
  return NextResponse.json({
    locations,
    sharedStore: isUsingSharedStore(),
  });
}

export async function POST(request: Request) {
  let body: LocationUpdatePayload;

  try {
    body = (await request.json()) as LocationUpdatePayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { userId, lat, lng, label } = body;

  if (!userId || typeof userId !== "string" || userId.length > 64) {
    return NextResponse.json({ error: "Invalid userId." }, { status: 400 });
  }

  if (!isValidCoordinate(lat, lng)) {
    return NextResponse.json({ error: "Invalid coordinates." }, { status: 400 });
  }

  const safeLabel =
    typeof label === "string" && label.trim().length > 0
      ? label.trim().slice(0, 32)
      : "Visitor";

  const location = {
    userId,
    lat,
    lng,
    label: safeLabel,
    updatedAt: Date.now(),
  };

  await upsertLocation(location);

  return NextResponse.json({ ok: true, location });
}
