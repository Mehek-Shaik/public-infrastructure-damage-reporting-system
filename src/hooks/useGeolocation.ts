import { useCallback, useState } from "react";

export interface GeoResult {
  lat: number;
  lng: number;
  accuracy?: number;
  address?: string;
}

export const reverseGeocodeCoords = async (lat: number, lng: number): Promise<string> => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`,
      {
        headers: {
          "Accept-Language": "en",
        },
      }
    );
    if (response.ok) {
      const data = await response.json();
      if (typeof data?.display_name === "string" && data.display_name.trim()) {
        return data.display_name.trim();
      }
    }
  } catch (err) {
    console.warn("Reverse geocoding failed:", err);
  }
  return "";
};

export const useGeolocation = () => {
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getCurrentLocation = useCallback((): Promise<GeoResult | null> => {
    setError(null);

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setError(
        "Geolocation is unavailable in this browser. Please select the location on the map or enter coordinates manually."
      );
      return Promise.resolve(null);
    }

    setIsLocating(true);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          const address = await reverseGeocodeCoords(latitude, longitude);
          setIsLocating(false);
          setError(null);
          resolve({ lat: latitude, lng: longitude, accuracy, address });
        },
        (geoError) => {
          setIsLocating(false);
          if (geoError.code === geoError.PERMISSION_DENIED) {
            setError(
              "Location permission was denied. Please allow location access or select the damage location manually on the map."
            );
          } else if (geoError.code === geoError.POSITION_UNAVAILABLE) {
            setError(
              "Your current position could not be determined. Please click the map or enter coordinates manually."
            );
          } else if (geoError.code === geoError.TIMEOUT) {
            setError(
              "Location request timed out. Please try again or pick the location manually on the map."
            );
          } else {
            setError(
              "Unable to retrieve your current location. Please select it manually on the map."
            );
          }
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { isLocating, error, getCurrentLocation, clearError };
};
