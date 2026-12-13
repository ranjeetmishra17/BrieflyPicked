"use client";

import { useState } from "react";
import { Check, User } from "lucide-react";

const TONE_COUNT = 4;

function getToneIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % 997;
  }
  return Math.abs(hash) % TONE_COUNT;
}

function getInitials(name: string): string {
  const clean = name.replace(/\s*\(sample\)\s*/gi, "").trim();
  if (!clean) return "";
  return clean
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Avatar({
  name,
  photoUrl,
  size = 36,
  verified = false,
  className = "",
  title,
}: {
  name: string;
  photoUrl?: string | null;
  size?: 28 | 36 | 44;
  verified?: boolean;
  className?: string;
  title?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const label = getInitials(name);
  const tone = getToneIndex(name || "bp");
  const showPhoto = Boolean(photoUrl && !imgFailed);
  const badgeSize = size === 44 ? 16 : size === 36 ? 14 : 12;

  return (
    <span
      className={`bp-avatar bp-avatar-${size} bp-avatar-tone-${tone} ${className}`.trim()}
      title={title ?? name}
      aria-label={name}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl ?? undefined}
          alt={name}
          className="bp-avatar-img"
          onError={() => setImgFailed(true)}
        />
      ) : label ? (
        <span className="bp-avatar-initials" aria-hidden="true">
          {label}
        </span>
      ) : (
        <User size={Math.round(size * 0.48)} strokeWidth={1.9} aria-hidden="true" />
      )}
      {verified && (
        <span
          className="bp-avatar-verified"
          style={{ width: badgeSize, height: badgeSize }}
          title="Verified evidence"
          aria-label="Verified evidence"
        >
          <Check size={Math.max(8, badgeSize - 5)} strokeWidth={3} aria-hidden="true" />
        </span>
      )}
    </span>
  );
}
