"use client";

import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";

import type { UserLocation } from "@/lib/types";

type LocationMapProps = {
  currentUserId: string;
  selfPosition: { lat: number; lng: number } | null;
  locations: UserLocation[];
};

function createMarkerIcon(kind: "self" | "other") {
  return L.divIcon({
    className: "",
    html: `<div class="map-marker map-marker-${kind}"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -12],
  });
}

const selfIcon = createMarkerIcon("self");
const otherIcon = createMarkerIcon("other");

function MapViewport({
  selfPosition,
  locations,
}: {
  selfPosition: { lat: number; lng: number } | null;
  locations: UserLocation[];
}) {
  const map = useMap();

  useEffect(() => {
    if (!selfPosition) {
      return;
    }

    const points: [number, number][] = [
      [selfPosition.lat, selfPosition.lng],
      ...locations.map((location) => [location.lat, location.lng] as [number, number]),
    ];

    if (points.length === 1) {
      map.setView(points[0], 13, { animate: true });
      return;
    }

    map.fitBounds(L.latLngBounds(points), { padding: [72, 72], maxZoom: 14 });
  }, [locations, map, selfPosition]);

  return null;
}

export default function LocationMap({
  currentUserId,
  selfPosition,
  locations,
}: LocationMapProps) {
  const initialCenter: [number, number] = selfPosition
    ? [selfPosition.lat, selfPosition.lng]
    : [20, 0];

  const others = locations.filter((location) => location.userId !== currentUserId);
  const selfFromServer = locations.find(
    (location) => location.userId === currentUserId,
  );

  const selfMarker = selfPosition ?? (selfFromServer
    ? { lat: selfFromServer.lat, lng: selfFromServer.lng }
    : null);

  return (
    <MapContainer
      center={initialCenter}
      className="h-full w-full"
      scrollWheelZoom
      zoom={13}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapViewport locations={locations} selfPosition={selfPosition} />

      {selfMarker ? (
        <Marker icon={selfIcon} position={[selfMarker.lat, selfMarker.lng]}>
          <Popup>
            <strong>You</strong>
            <br />
            {selfFromServer?.label ?? "You"}
          </Popup>
        </Marker>
      ) : null}

      {others.map((location) => (
        <Marker
          icon={otherIcon}
          key={location.userId}
          position={[location.lat, location.lng]}
        >
          <Popup>
            <strong>{location.label}</strong>
            <br />
            Updated {new Date(location.updatedAt).toLocaleTimeString()}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
