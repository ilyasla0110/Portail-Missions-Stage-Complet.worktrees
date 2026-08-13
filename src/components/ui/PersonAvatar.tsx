"use client";

import { useState } from "react";

interface PersonAvatarProps {
  name: string;
  photoUrl?: string | null;
  size?: number;
  className?: string;
}

/** Photo personnel — image ou initiales. */
export function PersonAvatar({
  name,
  photoUrl,
  size = 40,
  className = "",
}: PersonAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials = getInitials(name);
  const showImg = Boolean(photoUrl) && !failed;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-sky-400 to-ms-blue-dark text-white ${className}`}
      style={{ width: size, height: size }}
      title={name}
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl!}
          alt={name}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center font-semibold"
          style={{ fontSize: Math.max(11, size * 0.32) }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Mme\.|M\.|Mr\.)\s*/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
