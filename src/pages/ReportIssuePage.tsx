import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CitizenLayout } from "../layouts/CitizenLayout";
import { LeafletMap } from "../components/LeafletMap";
import { ErrorBanner } from "../components/ErrorBanner";
import { SafeImage } from "../components/SafeImage";
import { categoryAPI, issueAPI, uploadAPI } from "../services/api";
import {
  ALLOWED_IMAGE_TYPES,
  ISSUE_CATEGORIES,
  MAX_IMAGE_SIZE_BYTES,
} from "../utils/constants";
import { extractApiError, formatCoord } from "../utils/format";
import { Issue, Priority } from "../types";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Link2,
  Loader2,
  LocateFixed,
  MapPin,
  X,
} from "lucide-react";
import { reverseGeocodeCoords, useGeolocation } from "../hooks/useGeolocation";

const isValidHttpsImageUrl = (raw: string): boolean => {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export const ReportIssuePage: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isLocating, error: geoHookError, getCurrentLocation, clearError } = useGeolocation();

  // Categories loaded from API with canonical 9-category list fallback for display
  const [categoryOptions, setCategoryOptions] = useState<{ id?: string; name: string }[]>(
    ISSUE_CATEGORIES.map((c) => ({ name: c.name }))
  );

  // Form state — coordinates start EMPTY (never hardcoded default coordinates)
  const [category, setCategory] = useState<string>(ISSUE_CATEGORIES[0].name);
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");
  const [locationSource, setLocationSource] = useState<"none" | "gps" | "map" | "manual">("none");

  // Optional photo evidence state (HTTPS URL or optional device upload if Storage is enabled)
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);

  // Errors, notices & submission success state
  const [geoError, setGeoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedIssue, setSubmittedIssue] = useState<Issue | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    let active = true;
    categoryAPI
      .getAll(true)
      .then((res) => {
        if (active && res.data && res.data.length > 0) {
          setCategoryOptions(res.data.map((c) => ({ id: c.id, name: c.name })));
          setCategory((prev) =>
            res.data.some((c) => c.name === prev) ? prev : res.data[0].name
          );
        }
      })
      .catch(() => {
        // Keep canonical 9 category labels visible if API is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (geoHookError) setGeoError(geoHookError);
  }, [geoHookError]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const parsedLat = latInput.trim() === "" ? null : Number(latInput);
  const parsedLng = lngInput.trim() === "" ? null : Number(lngInput);
  const hasValidCoords =
    parsedLat !== null &&
    parsedLng !== null &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const trimmedImageUrl = imageUrlInput.trim();
  const hasImageUrlError = Boolean(trimmedImageUrl) && !isValidHttpsImageUrl(trimmedImageUrl);

  const handleUseCurrentLocation = async () => {
    clearError();
    setGeoError(null);
    setFormError(null);

    const result = await getCurrentLocation();
    if (!result) return;

    setLatInput(result.lat.toFixed(6));
    setLngInput(result.lng.toFixed(6));
    setLocationSource("gps");
    if (result.address) {
      setAddress(result.address);
    }
  };

  const handleMapSelect = (coords: {
    lat: number;
    lng: number;
    address?: string;
    source: "gps" | "map";
  }) => {
    setGeoError(null);
    setLatInput(coords.lat.toFixed(6));
    setLngInput(coords.lng.toFixed(6));
    setLocationSource(coords.source);
    if (coords.address) {
      setAddress(coords.address);
    }
  };

  const handleManualCoordsBlur = async () => {
    if (hasValidCoords && parsedLat !== null && parsedLng !== null && !address.trim()) {
      const resolved = await reverseGeocodeCoords(parsedLat, parsedLng);
      if (resolved) setAddress(resolved);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setStorageNotice(null);

    if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
      setFormError("Invalid image format. Please choose a JPEG, PNG, or WEBP photo.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFormError("Image file size exceeds the 5 MB limit. Please select a smaller photo.");
      e.target.value = "";
      return;
    }

    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setUploadedImageUrl("");
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl("");
    setUploadedImageUrl("");
    setStorageNotice(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCopyReportId = async () => {
    if (!submittedIssue) return;
    try {
      await navigator.clipboard.writeText(submittedIssue.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  const handleResetForm = () => {
    handleRemoveImage();
    setImageUrlInput("");
    setDescription("");
    setAddress("");
    setLatInput("");
    setLngInput("");
    setLocationSource("none");
    setPriority("MEDIUM");
    setFormError(null);
    setGeoError(null);
    setStorageNotice(null);
    setSubmittedIssue(null);
    setCopiedId(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setStorageNotice(null);

    if (!category.trim()) {
      setFormError("Please select an issue category.");
      return;
    }
    if (description.trim().length < 10) {
      setFormError("Please provide a description of at least 10 characters.");
      return;
    }
    if (trimmedImageUrl && !isValidHttpsImageUrl(trimmedImageUrl)) {
      setFormError("Image URL must be a valid HTTPS link starting with https://, or leave it blank.");
      return;
    }
    if (!hasValidCoords || parsedLat === null || parsedLng === null) {
      setFormError(
        "Please provide valid location coordinates using GPS, clicking the map, or entering latitude and longitude manually."
      );
      return;
    }
    if (address.trim().length < 5) {
      setFormError("Please enter a street address or nearby landmark.");
      return;
    }

    setIsSubmitting(true);
    try {
      let finalImageUrl: string | null = trimmedImageUrl || uploadedImageUrl || null;
      let skippedStorageMessage: string | null = null;

      // Never call Firebase Storage when no file is selected or when an HTTPS URL is already provided
      if (selectedFile && !trimmedImageUrl && !uploadedImageUrl) {
        setIsUploading(true);
        try {
          const uploaded = await uploadAPI.uploadImage(selectedFile, "issue");
          setUploadedImageUrl(uploaded);
          finalImageUrl = uploaded;
        } catch {
          // Do not block report submission if Firebase Storage is unavailable/disabled
          finalImageUrl = null;
          skippedStorageMessage =
            "Firebase Storage is not enabled, so your report was saved to Cloud Firestore without the attached file.";
        } finally {
          setIsUploading(false);
        }
      }

      const matchedCat = categoryOptions.find((c) => c.name === category);
      const res = await issueAPI.create({
        category,
        categoryId: matchedCat?.id,
        description: description.trim(),
        latitude: parsedLat,
        longitude: parsedLng,
        address: address.trim(),
        imageUrl: finalImageUrl,
        priority,
      });

      if (skippedStorageMessage) {
        setStorageNotice(skippedStorageMessage);
      }
      setSubmittedIssue(res.data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setFormError(extractApiError(err, "Failed to submit report. Please verify your entries."));
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  if (submittedIssue) {
    return (
      <CitizenLayout title="Report Submitted" breadcrumb="Citizen Portal / Report an Issue">
        <div className="max-w-2xl space-y-6">
          <section
            role="status"
            aria-live="polite"
            className="bg-white rounded-xl border border-emerald-200 p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 size={22} />
              </div>
              <div className="space-y-1 min-w-0">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Complaint submitted successfully
                </h2>
                <p className="text-sm text-slate-600">
                  Your report has been saved directly to Cloud Firestore and is queued for municipal review.
                </p>
              </div>
            </div>

            {storageNotice && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-900">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-700" />
                <span>{storageNotice}</span>
              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Generated Report ID
                </p>
                <p
                  id="submitted-report-id"
                  className="font-mono text-base font-bold text-slate-900 break-all mt-0.5"
                >
                  {submittedIssue.id}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyReportId}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
              >
                {copiedId ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                <span>{copiedId ? "Copied" : "Copy ID"}</span>
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-t border-slate-100 pt-4">
              <div>
                <dt className="text-slate-500 font-medium">Category</dt>
                <dd className="text-slate-900 font-semibold mt-0.5">{submittedIssue.category}</dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">Priority / Status</dt>
                <dd className="text-slate-900 font-semibold mt-0.5">
                  {submittedIssue.priority} · {submittedIssue.status}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500 font-medium">Location</dt>
                <dd className="text-slate-900 font-semibold mt-0.5">
                  {submittedIssue.address} (
                  <span className="font-mono tabular-nums">
                    {formatCoord(submittedIssue.latitude)}, {formatCoord(submittedIssue.longitude)}
                  </span>
                  )
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500 font-medium">Photo Evidence</dt>
                <dd className="text-slate-900 font-semibold mt-0.5">
                  {submittedIssue.imageUrl ? "HTTPS image URL saved" : "None (submitted without image)"}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
              <Link
                to={`/issues/${submittedIssue.id}`}
                id="btn-view-submitted-report"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors"
              >
                <span>View Report Details</span>
                <ArrowRight size={15} />
              </Link>
              <Link
                to="/citizen/my-reports"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors"
              >
                <span>My Reports</span>
              </Link>
              <button
                type="button"
                onClick={handleResetForm}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-slate-600 hover:bg-slate-100 text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Submit Another</span>
              </button>
            </div>
          </section>
        </div>
      </CitizenLayout>
    );
  }

  return (
    <CitizenLayout title="Report an Issue" breadcrumb="Citizen Portal / Report an Issue">
      <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
        {formError && <ErrorBanner title="Cannot submit report" message={formError} />}

        {/* Step 1: Category & Details */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              01. Issue details
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose the category that best matches the infrastructure defect.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="select-category"
                className="block text-xs font-semibold text-slate-700"
              >
                Category
              </label>
              <select
                id="select-category"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {categoryOptions.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700">
                Suggested Priority
              </span>
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {(["LOW", "MEDIUM", "HIGH", "CRITICAL"] as Priority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      priority === p
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {p.charAt(0) + p.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="input-issue-description"
              className="block text-xs font-semibold text-slate-700"
            >
              Description
            </label>
            <textarea
              id="input-issue-description"
              rows={4}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the size, severity, safety hazard, and exact spot where the damage is located..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <p className="text-xs text-slate-500">
              Minimum 10 characters · <span className="font-mono tabular-nums">{description.length}</span>/2000
            </p>
          </div>
        </section>

        {/* Step 2: Optional Photo Evidence (No Firebase Storage Required) */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              02. Photo evidence (Optional)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              You can submit this complaint without an image. Optionally paste a valid HTTPS image URL below.
            </p>
          </div>

          {/* Optional HTTPS URL */}
          <div className="space-y-1.5">
            <label
              htmlFor="input-image-url"
              className="block text-xs font-semibold text-slate-700"
            >
              HTTPS Image URL (Optional)
            </label>
            <div className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Link2 size={15} className="absolute left-3.5 top-3 text-slate-400" />
                <input
                  id="input-image-url"
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="https://example.com/photo-of-damage.jpg"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 ${
                    hasImageUrlError
                      ? "border-rose-300 focus:ring-rose-500"
                      : "border-slate-300 focus:ring-blue-600"
                  }`}
                />
              </div>
              {imageUrlInput && (
                <button
                  type="button"
                  onClick={() => setImageUrlInput("")}
                  aria-label="Clear image URL"
                  className="p-2.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            {hasImageUrlError && (
              <p className="text-xs text-rose-700 font-medium">
                Please enter a valid URL starting with https://, or leave this field empty.
              </p>
            )}
          </div>

          {trimmedImageUrl && !hasImageUrlError && (
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <SafeImage
                src={trimmedImageUrl}
                alt="Linked image evidence preview"
                className="w-full max-h-64 object-cover"
                fallbackClassName="w-full h-36"
                fallbackLabel="Preview unavailable for this URL (it will still be saved if valid)"
              />
            </div>
          )}

          {/* Optional device file upload — never called unless a file is explicitly chosen */}
          {!trimmedImageUrl && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              {previewUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                  <img
                    src={previewUrl}
                    alt="Selected damage preview"
                    className="w-full max-h-64 object-cover"
                  />
                  <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
                    <div className="min-w-0 text-xs text-slate-600">
                      <p className="font-medium text-slate-900 truncate">
                        {selectedFile?.name || "Selected photo"}
                      </p>
                      {selectedFile && (
                        <p className="font-mono tabular-nums text-slate-500">
                          {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        aria-label="Remove photo"
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border border-dashed border-slate-300 hover:border-blue-600 rounded-xl px-5 py-5 flex items-center justify-center gap-3 text-left bg-slate-50 hover:bg-blue-50/40 transition-colors cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                    <Camera size={17} />
                  </div>
                  <div className="text-xs">
                    <p className="font-semibold text-slate-800">
                      Optional: attach a photo file from your device
                    </p>
                    <p className="text-slate-500">
                      JPG, PNG, or WEBP up to 5 MB (requires Firebase Storage; skipped automatically if unavailable)
                    </p>
                  </div>
                </button>
              )}

              <input
                ref={fileInputRef}
                id="input-file-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          )}
        </section>

        {/* Step 3: Location & Geolocation */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                03. Damage location
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Detect your current position, click the map, or enter coordinates manually.
              </p>
            </div>
            <button
              type="button"
              id="btn-use-current-location"
              onClick={handleUseCurrentLocation}
              disabled={isLocating}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {isLocating ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <LocateFixed size={14} />
              )}
              <span>{isLocating ? "Detecting GPS..." : "Use My Current Location"}</span>
            </button>
          </div>

          {geoError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-900"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-700" />
              <span>{geoError}</span>
            </div>
          )}

          <LeafletMap
            mode="picker"
            selectedLat={hasValidCoords ? parsedLat : null}
            selectedLng={hasValidCoords ? parsedLng : null}
            height="340px"
            onLocationSelect={handleMapSelect}
            onGeoError={(msg) => setGeoError(msg)}
          />

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span>Location status:</span>
            {hasValidCoords ? (
              <span className="font-medium text-emerald-700">
                {locationSource === "gps"
                  ? "Detected via browser GPS"
                  : locationSource === "map"
                  ? "Selected on map"
                  : "Entered manually"}
              </span>
            ) : (
              <span className="text-amber-700 font-medium">
                No location selected yet
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="input-latitude" className="block text-xs font-semibold text-slate-700">
                Latitude
              </label>
              <input
                id="input-latitude"
                type="number"
                step="any"
                min={-90}
                max={90}
                required
                value={latInput}
                onChange={(e) => {
                  setLatInput(e.target.value);
                  setLocationSource("manual");
                }}
                onBlur={handleManualCoordsBlur}
                placeholder="e.g. 28.613939"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="input-longitude"
                className="block text-xs font-semibold text-slate-700"
              >
                Longitude
              </label>
              <input
                id="input-longitude"
                type="number"
                step="any"
                min={-180}
                max={180}
                required
                value={lngInput}
                onChange={(e) => {
                  setLngInput(e.target.value);
                  setLocationSource("manual");
                }}
                onBlur={handleManualCoordsBlur}
                placeholder="e.g. 77.209021"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="input-issue-address"
              className="block text-xs font-semibold text-slate-700"
            >
              Street Address or Landmark
            </label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3.5 top-3 text-slate-400" />
              <input
                id="input-issue-address"
                type="text"
                required
                minLength={5}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter street address, cross-street, or nearby landmark"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pb-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            id="btn-submit-report"
            disabled={isSubmitting || isUploading}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSubmitting || isUploading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>{isUploading ? "Attaching photo..." : "Submitting report..."}</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={16} />
                <span>Submit Report</span>
              </>
            )}
          </button>
        </div>
      </form>
    </CitizenLayout>
  );
};
