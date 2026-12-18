import Image from "next/image";

export default function BrandIdentity({
  displayName,
  lightLogoUrl,
  darkLogoUrl,
  fallbackLogo,
  compact = false,
}: {
  displayName: string;
  lightLogoUrl?: string | null;
  darkLogoUrl?: string | null;
  fallbackLogo?: string;
  compact?: boolean;
}) {
  const lightLogo = lightLogoUrl ?? fallbackLogo;
  const darkLogo = darkLogoUrl ?? fallbackLogo;
  const dimensions = compact
    ? { width: 170, height: 44 }
    : { width: 342, height: 88 };
  const imageClass = compact
    ? "h-10 w-auto object-contain"
    : "h-14 w-auto object-contain";

  if (!lightLogo && !darkLogo) {
    return (
      <span
        className="max-w-full truncate text-lg font-semibold"
        title={displayName}
      >
        {displayName}
      </span>
    );
  }

  return (
    <span className="inline-flex max-w-full items-center">
      {lightLogo ? (
        <Image
          {...dimensions}
          alt={displayName}
          className={imageClass + " brand-logo-light"}
          priority={false}
          src={lightLogo}
          unoptimized
        />
      ) : (
        <span className="brand-logo-light max-w-full truncate text-lg font-semibold">
          {displayName}
        </span>
      )}
      {darkLogo ? (
        <Image
          {...dimensions}
          alt=""
          aria-hidden
          className={imageClass + " brand-logo-dark"}
          priority={false}
          src={darkLogo}
          unoptimized
        />
      ) : (
        <span className="brand-logo-dark max-w-full truncate text-lg font-semibold">
          {displayName}
        </span>
      )}
    </span>
  );
}
