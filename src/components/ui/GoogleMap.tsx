"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";

type Mission = {
  id: string;
  objet?: string;
  destination?: string;
  ville?: string;
  dateDepart?: string;
  daysSpent?: number;
  missionsCount?: number;
  missionDates?: string[];
  lat?: number;
  lng?: number;
};

export default function GoogleMap({
  missions,
  center = { lat: 31.7917, lng: -7.0926 },
  zoom = 6,
}: {
  missions: Mission[];
  center?: { lat: number; lng: number };
  zoom?: number;
  apiKey?: string; // kept for API compatibility, unused
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const markersLayerRef = useRef<Leaflet.LayerGroup | null>(null);
  const missionsRef = useRef<Mission[]>(missions);

  useEffect(() => {
    missionsRef.current = missions;
  }, [missions]);

  function renderMarkers(L: typeof Leaflet, data: Mission[]) {
    const markersLayer = markersLayerRef.current;
    if (!markersLayer) return;
    markersLayer.clearLayers();

    const redIcon = L.divIcon({
      className: "",
      html: `<div style="width:14px;height:14px;border-radius:50%;background:#d92e2e;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.35)"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });

    data.forEach((m) => {
      if (typeof m.lat === "number" && typeof m.lng === "number") {
        const marker = L.marker([m.lat, m.lng], { icon: redIcon });
        const cityLabel = m.ville ?? m.destination ?? "Ville inconnue";
        const daysLabel =
          typeof m.daysSpent === "number" ? `${m.daysSpent} jour${m.daysSpent > 1 ? "s" : ""}` : null;
        const missionsLabel =
          typeof m.missionsCount === "number"
            ? `${m.missionsCount} mission${m.missionsCount > 1 ? "s" : ""}`
            : null;
        const summary = [daysLabel, missionsLabel].filter(Boolean).join(" • ");
        const missionDates = Array.isArray(m.missionDates) ? m.missionDates : [];
        const numberedMissionDates =
          missionDates.length > 0
            ? missionDates
            : Array.from(
                { length: Math.max(0, m.missionsCount ?? 0) },
                () => "Date inconnue",
              );
        const datesHtml = numberedMissionDates.length
          ? `<div style="font-size:12px;color:#334155;margin-top:8px">
               ${numberedMissionDates
                 .map((date, index) =>
                   `<div>${index === 0 ? `${cityLabel} with missions 1` : `missions ${index + 1}`}: ${date}</div>`,
                 )
                 .join("")}
             </div>`
          : "";

        marker.bindTooltip(
          `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-weight:600;color:#0f172a;padding:2px 0">${cityLabel}${summary ? ` — ${summary}` : ""}</div>`,
          {
            direction: "top",
            offset: [0, -10],
            opacity: 0.95,
          },
        );
        marker.bindPopup(
          `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;min-width:160px">
            <strong style="color:#0f172a">${m.objet ?? "Mission"}</strong>
            ${m.destination ? `<div style="font-size:13px;color:#475569;margin-top:3px">${m.destination}</div>` : ""}
            ${datesHtml}
          </div>`,
        );
        markersLayer.addLayer(marker);
      }
    });
  }

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    void import("leaflet").then((L) => {
      const defaultIconPrototype = L.Icon.Default.prototype as { _getIconUrl?: unknown };
      delete defaultIconPrototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      if (!containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom,
        zoomControl: true,
        attributionControl: true,
      });
      mapRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      renderMarkers(L, missionsRef.current);
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersLayerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-render markers when missions change
  useEffect(() => {
    if (!mapRef.current || !markersLayerRef.current) return;
    void import("leaflet").then((L) => {
      renderMarkers(L, missions);
    });
  }, [missions]);

  // Re-center when center prop changes
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView([center.lat, center.lng], zoom);
    }
  }, [center.lat, center.lng, zoom]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      style={{ minHeight: "384px" }}
    />
  );
}
