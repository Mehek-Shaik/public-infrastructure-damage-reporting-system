import React, { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string;
  fallbackClassName?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt = "",
  className = "",
  fallbackLabel = "Image unavailable",
  fallbackClassName = "",
  referrerPolicy = "no-referrer",
  onError,
  ...rest
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackLabel}
        className={`flex flex-col items-center justify-center gap-1 bg-[#0B1326] text-[#AAB5C8] border border-white/5 ${fallbackClassName || className}`}
      >
        <ImageOff size={18} aria-hidden="true" />
        {fallbackLabel && <span className="text-[11px] font-medium px-2 text-center">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy={referrerPolicy}
      className={className}
      onError={(e) => {
        setHasError(true);
        onError?.(e);
      }}
      {...rest}
    />
  );
};
