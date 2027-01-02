import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Issue } from "../types";
import { Loader2, LocateFixed, MapPin } from "lucide-react";
import { reverseGeocodeCoords, useGeolocation } from "../hooks/useGeolocation";

interface LeafletMapProps {
  mode: "picker" | "viewer";
  selectedLat?: number | null;
  selectedLng?: number | null;
  initialLat?: number;
  initialLng?: number;
  zoom?: number;
  height?: string;
  onLocationSelect?: (coords: {
    lat: number;
    lng: number;
    address?: string;
    source: "gps" | "map";
  }) => void;
  onGeoError?: (message: string | null) => void;
  issues?: Issue[];
  selectedIssueId?: string;
  onSelectIssue?: (issue: Issue) => void;
}

// Neutral viewport center used strictly when no location has been selected yet.
// Never submitted as a report's coordinates unless the user explicitly clicks or drags the marker.
const DEFAULT_VIEWPORT_CENTER: [number, number] = [20, 0];
const DEFAULT_VIEWPORT_ZOOM = 2;

export const LeafletMap: React.FC<LeafletMapProps> = ({
  mode,
  selectedLat = null,
  selectedLng = null,
  initialLat,
  initialLng,
  zoom = 14,
  height = "380px",
  onLocationSelect,
  onGeoError,
  issues = [],
  selectedIssueId,
  onSelectIssue,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const onLocationSelectRef = useRef(onLocationSelect);
  onLocationSelectRef.current = onLocationSelect;

  const { isLocating, error: geoError, getCurrentLocation } = useGeolocation();
  const [isGeocoding, setIsGeocoding] = useState(false);

  useEffect(() => {
    if (onGeoError) {
      onGeoError(geoError);
    }
  }, [geoError, onGeoError]);

  const createPinIcon = (color: string, isSelected = false) => {
    const size = isSelected ? 34 : 26;
    return L.divIcon({
      className: "custom-leaflet-marker",
      html: `
        <div style="
          width: ${size}px;
          height: ${size}px;
          display: flex;
          align-items: center;
          justify-content: center;
          background-color: ${color};
          color: white;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          box-shadow: 0 3px 10px rgba(15,23,42,0.35);
          border: 2px solid white;
          cursor: pointer;
        ">
          <div style="
            width: ${isSelected ? 12 : 8}px;
            height: ${isSelected ? 12 : 8}px;
            background-color: white;
            border-radius: 50%;
            transform: rotate(45deg);
          "></div>
        </div>
      `,
      iconSize: [size, size],
      iconAnchor: [size / 2, size],
      popupAnchor: [0, -size],
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "SUBMITTED":
        return "#579BFF";
      case "UNDER_REVIEW":
        return "#6655F5";
      case "ASSIGNED":
        return "#18C9B0";
      case "IN_PROGRESS":
        return "#F97316";
      case "RESOLVED":
        return "#22C55E";
      case "REJECTED":
        return "#EF4444";
      default:
        return "#579BFF";
    }
  };

  const placeOrMoveMarker = (lat: number, lng: number, targetZoom?: number) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      const icon = createPinIcon("#6655F5", true);
      const marker = L.marker([lat, lng], { icon, draggable: true }).addTo(map);
      marker.on("dragend", async (event) => {
        const pos = event.target.getLatLng();
        setIsGeocoding(true);
        const address = await reverseGeocodeCoords(pos.lat, pos.lng);
        setIsGeocoding(false);
        onLocationSelectRef.current?.({
          lat: pos.lat,
          lng: pos.lng,
          address: address || undefined,
          source: "map",
        });
      });
      markerRef.current = marker;
    }

    map.setView([lat, lng], targetZoom ?? Math.max(map.getZoom(), 15), { animate: true });
  };

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const hasExplicitCenter =
      typeof selectedLat === "number" &&
      typeof selectedLng === "number" &&
      Number.isFinite(selectedLat) &&
      Number.isFinite(selectedLng);

    const hasInitial =
      typeof initialLat === "number" &&
      typeof initialLng === "number" &&
      Number.isFinite(initialLat) &&
      Number.isFinite(initialLng);

    const startCenter: [number, number] = hasExplicitCenter
      ? [selectedLat!, selectedLng!]
      : hasInitial
      ? [initialLat!, initialLng!]
      : DEFAULT_VIEWPORT_CENTER;

    const startZoom = hasExplicitCenter || hasInitial ? zoom : DEFAULT_VIEWPORT_ZOOM;

    const map = L.map(mapContainerRef.current, {
      center: startCenter,
      zoom: startZoom,
      attributionControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);

    L.control
      .attribution({
        position: "bottomright",
        prefix:
          '<a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a> | © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      })
      .addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    if (mode === "picker") {
      map.on("click", async (event: L.LeafletMouseEvent) => {
        const { lat, lng } = event.latlng;
        placeOrMoveMarker(lat, lng, Math.max(map.getZoom(), 15));
        onLocationSelectRef.current?.({ lat, lng, source: "map" });

        setIsGeocoding(true);
        const address = await reverseGeocodeCoords(lat, lng);
        setIsGeocoding(false);
        if (address) {
          onLocationSelectRef.current?.({ lat, lng, address, source: "map" });
        }
      });

      if (hasExplicitCenter) {
        placeOrMoveMarker(selectedLat!, selectedLng!, zoom);
      }
    }

    const resizeObserver = new ResizeObserver(() => {
      mapInstanceRef.current?.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Sync picker marker when parent updates selectedLat / selectedLng (e.g. GPS button or manual numeric entry)
  useEffect(() => {
    if (mode !== "picker") return;
    if (
      typeof selectedLat === "number" &&
      typeof selectedLng === "number" &&
      Number.isFinite(selectedLat) &&
      Number.isFinite(selectedLng) &&
      selectedLat >= -90 &&
      selectedLat <= 90 &&
      selectedLng >= -180 &&
      selectedLng <= 180
    ) {
      placeOrMoveMarker(selectedLat, selectedLng, 16);
    }
  }, [selectedLat, selectedLng, mode]);

  // Viewer mode markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer || mode !== "viewer") return;

    layer.clearLayers();
    const bounds: [number, number][] = [];

    issues.forEach((issue) => {
      if (typeof issue.latitude !== "number" || typeof issue.longitude !== "number") return;
      const isSelected = selectedIssueId === issue.id;
      const color = getStatusColor(issue.status);
      const marker = L.marker([issue.latitude, issue.longitude], {
        icon: createPinIcon(color, isSelected),
      });

      const popupDiv = document.createElement("div");
      popupDiv.style.minWidth = "180px";
      popupDiv.style.fontFamily = "var(--font-sans)";

      const statusEl = document.createElement("div");
      statusEl.textContent = issue.status.replace("_", " ");
      statusEl.style.fontSize = "11px";
      statusEl.style.fontWeight = "600";
      statusEl.style.color = color;
      statusEl.style.marginBottom = "2px";

      const titleEl = document.createElement("div");
      titleEl.textContent = issue.title || issue.category;
      titleEl.style.fontSize = "13px";
      titleEl.style.fontWeight = "600";
      titleEl.style.color = "#F8FAFC";
      titleEl.style.marginBottom = "4px";

      const addrEl = document.createElement("div");
      addrEl.textContent = issue.address;
      addrEl.style.fontSize = "11px";
      addrEl.style.color = "#AAB5C8";

      popupDiv.append(statusEl, titleEl, addrEl);
      marker.bindPopup(popupDiv);

      marker.on("click", () => onSelectIssue?.(issue));
      marker.addTo(layer);
      bounds.push([issue.latitude, issue.longitude]);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], zoom || 15);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
    }
  }, [issues, selectedIssueId, mode, zoom]);

  const handleUseCurrentLocation = async () => {
    const result = await getCurrentLocation();
    if (!result) return;
    placeOrMoveMarker(result.lat, result.lng, 16);
    onLocationSelectRef.current?.({
      lat: result.lat,
      lng: result.lng,
      address: result.address || undefined,
      source: "gps",
    });
  };

  return (
    <div className="relative w-full rounded-xl overflow-hidden border border-white/10 bg-[#0B1326]">
      <div ref={mapContainerRef} style={{ height, width: "100%" }} />

      {mode === "picker" && (
        <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-2">
          <button
            type="button"
            id="btn-locate-me"
            onClick={handleUseCurrentLocation}
            disabled={isLocating}
            className="inline-flex items-center gap-2 bg-[#101A30]/95 backdrop-blur-sm text-[#F8FAFC] hover:bg-[#162340] px-3.5 py-2 rounded-lg text-xs font-semibold shadow-lg border border-white/15 transition-colors cursor-pointer disabled:opacity-60"
          >
            {isLocating ? (
              <Loader2 size={14} className="animate-spin text-[#67E8D6]" />
            ) : (
              <LocateFixed size={14} className="text-[#67E8D6]" />
            )}
            <span>{isLocating ? "Detecting location..." : "Use My Current Location"}</span>
          </button>

          {isGeocoding && (
            <div className="bg-[#101A30]/95 text-[#F8FAFC] text-xs px-2.5 py-1 rounded-md border border-white/15 shadow-sm">
              Resolving address...
            </div>
          )}
        </div>
      )}

      {mode === "picker" && (
        <div className="absolute bottom-3 left-3 z-20 bg-[#05091B]/90 backdrop-blur-sm text-[#F8FAFC] border border-white/10 px-3 py-1.5 rounded-lg text-xs flex items-center gap-2 max-w-[85%]">
          <MapPin size={13} className="text-[#67E8D6] shrink-0" />
          <span className="truncate">
            Click anywhere or drag the pin to place the damage site
          </span>
        </div>
      )}
    </div>
  );
};
