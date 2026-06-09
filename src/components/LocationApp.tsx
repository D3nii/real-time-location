"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";

import { PermissionPrompt } from "@/components/PermissionPrompt";
import {
  HEARTBEAT_INTERVAL_MS,
  POLL_INTERVAL_MS,
} from "@/lib/constants";
import {
  getOrCreateUserId,
  getStoredLabel,
  saveLabel,
} from "@/lib/client-id";
import type { UserLocation } from "@/lib/types";

const LocationMap = dynamic(() => import("@/components/LocationMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-slate-950 text-slate-300">
      Loading map...
    </div>
  ),
});

type AppPhase = "prompt" | "active";

export function LocationApp() {
  const userId = useMemo(() => getOrCreateUserId(), []);
  const [phase, setPhase] = useState<AppPhase>("prompt");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isRequesting, setIsRequesting] = useState(false);
  const [selfPosition, setSelfPosition] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [locations, setLocations] = useState<UserLocation[]>([]);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [sharedStore, setSharedStore] = useState(true);

  useEffect(() => {
    setLabel(getStoredLabel());
  }, []);

  const publishLocation = useCallback(
    async (lat: number, lng: number) => {
      const response = await fetch("/api/locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          lat,
          lng,
          label: label.trim(),
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(payload?.error ?? "Could not share your location.");
      }

      setLastSyncedAt(Date.now());
    },
    [label, userId],
  );

  const fetchLocations = useCallback(async () => {
    const response = await fetch("/api/locations", { cache: "no-store" });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      throw new Error(payload?.error ?? "Could not load active locations.");
    }

    const payload = (await response.json()) as {
      locations: UserLocation[];
      sharedStore?: boolean;
    };
    setLocations(payload.locations);
    setSharedStore(payload.sharedStore ?? true);
  }, []);

  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      return;
    }

    setIsRequesting(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextPosition = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        setSelfPosition(nextPosition);
        saveLabel(label);
        setPhase("active");
        setIsRequesting(false);

        void publishLocation(nextPosition.lat, nextPosition.lng).catch(
          (publishError: Error) => {
            setError(publishError.message);
          },
        );

        const id = navigator.geolocation.watchPosition(
          (update) => {
            const updatedPosition = {
              lat: update.coords.latitude,
              lng: update.coords.longitude,
            };
            setSelfPosition(updatedPosition);
          },
          (watchError) => {
            setError(watchError.message);
          },
          {
            enableHighAccuracy: true,
            maximumAge: 10_000,
            timeout: 20_000,
          },
        );

        setWatchId(id);
      },
      (geoError) => {
        setIsRequesting(false);
        setError(
          geoError.code === geoError.PERMISSION_DENIED
            ? "Location permission was denied. Allow location access to join the map."
            : geoError.message,
        );
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 20_000,
      },
    );
  }, [label, publishLocation]);

  useEffect(() => {
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [watchId]);

  useEffect(() => {
    if (phase !== "active" || !selfPosition) {
      return;
    }

    void publishLocation(selfPosition.lat, selfPosition.lng).catch(
      (publishError: Error) => {
        setError(publishError.message);
      },
    );
  }, [phase, publishLocation, selfPosition]);

  useEffect(() => {
    if (phase !== "active") {
      return;
    }

    const heartbeat = window.setInterval(() => {
      if (!selfPosition) {
        return;
      }

      void publishLocation(selfPosition.lat, selfPosition.lng).catch(
        (publishError: Error) => {
          setError(publishError.message);
        },
      );
    }, HEARTBEAT_INTERVAL_MS);

    return () => window.clearInterval(heartbeat);
  }, [phase, publishLocation, selfPosition]);

  useEffect(() => {
    if (phase !== "active") {
      return;
    }

    void fetchLocations().catch((fetchError: Error) => {
      setError(fetchError.message);
    });

    const poll = window.setInterval(() => {
      void fetchLocations().catch((fetchError: Error) => {
        setError(fetchError.message);
      });
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(poll);
  }, [fetchLocations, phase]);

  const activeCount = locations.length;
  const otherCount = locations.filter(
    (location) => location.userId !== userId,
  ).length;

  if (phase === "prompt") {
    return (
      <PermissionPrompt
        error={error}
        isRequesting={isRequesting}
        label={label}
        onLabelChange={setLabel}
        onRequestLocation={startTracking}
      />
    );
  }

  return (
    <div className="flex h-[100dvh] flex-col bg-slate-950 text-slate-100">
      <header className="z-10 border-b border-slate-800 bg-slate-950/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-emerald-400">Live map</p>
            <h1 className="text-lg font-semibold">Sharing as {label}</h1>
          </div>
          <div className="text-right text-sm text-slate-400">
            <p>
              {activeCount} active · {otherCount} other
              {otherCount === 1 ? "" : "s"}
            </p>
            <p>
              {lastSyncedAt
                ? `Synced ${new Date(lastSyncedAt).toLocaleTimeString()}`
                : "Syncing..."}
            </p>
          </div>
        </div>
        {!sharedStore ? (
          <p className="mx-auto mt-3 max-w-6xl rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
            Demo mode: no shared database yet, so other devices may not see you.
            Add Upstash Redis in Vercel for real multi-user sync.
          </p>
        ) : null}
        {error ? (
          <p className="mx-auto mt-3 max-w-6xl rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        ) : null}
      </header>

      <main className="relative min-h-0 flex-1">
        <LocationMap
          currentUserId={userId}
          locations={locations}
          selfPosition={selfPosition}
        />
      </main>
    </div>
  );
}
