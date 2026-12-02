import React from "react";

interface CountryFlagProps {
  code: string;
  className?: string;
  width?: number;
  height?: number;
}

export function CountryFlag({ code, className = "h-4 w-6 rounded-xs shadow-2xs shrink-0", width = 24, height = 16 }: CountryFlagProps) {
  const c = (code || "ET").toUpperCase();

  switch (c) {
    case "ET": // Ethiopia
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Ethiopia flag">
          <rect width="60" height="13.33" fill="#078930" />
          <rect y="13.33" width="60" height="13.33" fill="#FCDD09" />
          <rect y="26.66" width="60" height="13.34" fill="#DA121A" />
          <circle cx="30" cy="20" r="8" fill="#0F47AF" />
          {/* Yellow 5-pointed star with radiant rays */}
          <polygon
            points="30,14 32.5,18.5 37.5,18.5 33.5,21.5 35,26 30,23 25,26 26.5,21.5 22.5,18.5 27.5,18.5"
            fill="#FCDD09"
          />
          <line x1="30" y1="13" x2="30" y2="15" stroke="#FCDD09" strokeWidth="0.8" />
          <line x1="36" y1="16" x2="34.5" y2="17.5" stroke="#FCDD09" strokeWidth="0.8" />
          <line x1="36" y1="23" x2="34.5" y2="22" stroke="#FCDD09" strokeWidth="0.8" />
          <line x1="24" y1="23" x2="25.5" y2="22" stroke="#FCDD09" strokeWidth="0.8" />
          <line x1="24" y1="16" x2="25.5" y2="17.5" stroke="#FCDD09" strokeWidth="0.8" />
        </svg>
      );

    case "KE": // Kenya
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Kenya flag">
          <rect width="60" height="11" fill="#000000" />
          <rect y="11" width="60" height="2" fill="#FFFFFF" />
          <rect y="13" width="60" height="14" fill="#BB0000" />
          <rect y="27" width="60" height="2" fill="#FFFFFF" />
          <rect y="29" width="60" height="11" fill="#006600" />
          {/* Maasai shield */}
          <ellipse cx="30" cy="20" rx="4.5" ry="9" fill="#BB0000" stroke="#000000" strokeWidth="1" />
          <ellipse cx="30" cy="20" rx="2" ry="7" fill="#FFFFFF" />
          <circle cx="30" cy="20" r="1.5" fill="#000000" />
        </svg>
      );

    case "DJ": // Djibouti
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Djibouti flag">
          <rect width="60" height="20" fill="#6AB2E7" />
          <rect y="20" width="60" height="20" fill="#12AD2B" />
          <polygon points="0,0 28,20 0,40" fill="#FFFFFF" />
          <polygon points="10,16 11.2,19.2 14.5,19.2 12,21.2 13,24.5 10,22.5 7,24.5 8,21.2 5.5,19.2 8.8,19.2" fill="#D7141A" />
        </svg>
      );

    case "SO": // Somalia
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Somalia flag">
          <rect width="60" height="40" fill="#4189DD" />
          <polygon points="30,12 32.5,18.5 39,18.5 33.8,22.2 35.8,28.5 30,24.5 24.2,28.5 26.2,22.2 21,18.5 27.5,18.5" fill="#FFFFFF" />
        </svg>
      );

    case "SD": // Sudan
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Sudan flag">
          <rect width="60" height="13.33" fill="#D21034" />
          <rect y="13.33" width="60" height="13.33" fill="#FFFFFF" />
          <rect y="26.66" width="60" height="13.34" fill="#000000" />
          <polygon points="0,0 22,20 0,40" fill="#007229" />
        </svg>
      );

    case "EG": // Egypt
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Egypt flag">
          <rect width="60" height="13.33" fill="#CE1126" />
          <rect y="13.33" width="60" height="13.33" fill="#FFFFFF" />
          <rect y="26.66" width="60" height="13.34" fill="#000000" />
          <circle cx="30" cy="20" r="3" fill="#C09A3E" />
        </svg>
      );

    case "NG": // Nigeria
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Nigeria flag">
          <rect width="20" height="40" fill="#008751" />
          <rect x="20" width="20" height="40" fill="#FFFFFF" />
          <rect x="40" width="20" height="40" fill="#008751" />
        </svg>
      );

    case "ZA": // South Africa
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="South Africa flag">
          <rect width="60" height="20" fill="#E03C31" />
          <rect y="20" width="60" height="20" fill="#001489" />
          <polygon points="0,0 24,20 0,40" fill="#000000" />
          <polygon points="0,0 28,20 0,40" fill="none" stroke="#FFB81C" strokeWidth="3" />
          <polygon points="0,0 60,0 60,40 0,40" fill="none" />
          <path d="M 0,0 L 25,18 L 60,18 L 60,22 L 25,22 L 0,40" fill="none" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M 0,0 L 25,18 L 60,18 L 60,22 L 25,22 L 0,40" fill="none" stroke="#007749" strokeWidth="4" />
        </svg>
      );

    case "AE": // UAE
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="UAE flag">
          <rect width="60" height="13.33" fill="#00732F" />
          <rect y="13.33" width="60" height="13.33" fill="#FFFFFF" />
          <rect y="26.66" width="60" height="13.34" fill="#000000" />
          <rect width="16" height="40" fill="#FF0000" />
        </svg>
      );

    case "SA": // Saudi Arabia
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Saudi Arabia flag">
          <rect width="60" height="40" fill="#006C35" />
          <rect x="18" y="24" width="24" height="2" fill="#FFFFFF" />
          <polygon points="18,22 22,25 18,28" fill="#FFFFFF" />
        </svg>
      );

    case "CN": // China
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="China flag">
          <rect width="60" height="40" fill="#EE1C25" />
          <polygon points="10,6 11.5,10.5 16,10.5 12.3,13.2 13.7,17.7 10,15 6.3,17.7 7.7,13.2 4,10.5 8.5,10.5" fill="#FFFF00" />
          <polygon points="19,5 19.5,7 21,7 19.8,8 20.2,9.5 19,8.5 17.8,9.5 18.2,8 17,7 18.5,7" fill="#FFFF00" />
          <polygon points="23,9 23.5,11 25,11 23.8,12 24.2,13.5 23,12.5 21.8,13.5 22.2,12 21,11 22.5,11" fill="#FFFF00" />
          <polygon points="23,16 23.5,18 25,18 23.8,19 24.2,20.5 23,19.5 21.8,20.5 22.2,19 21,18 22.5,18" fill="#FFFF00" />
          <polygon points="19,20 19.5,22 21,22 19.8,23 20.2,24.5 19,23.5 17.8,24.5 18.2,23 17,22 18.5,22" fill="#FFFF00" />
        </svg>
      );

    case "US": // USA
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="USA flag">
          <rect width="60" height="40" fill="#B22234" />
          <rect y="3.08" width="60" height="3.08" fill="#FFFFFF" />
          <rect y="9.24" width="60" height="3.08" fill="#FFFFFF" />
          <rect y="15.4" width="60" height="3.08" fill="#FFFFFF" />
          <rect y="21.56" width="60" height="3.08" fill="#FFFFFF" />
          <rect y="27.72" width="60" height="3.08" fill="#FFFFFF" />
          <rect y="33.88" width="60" height="3.08" fill="#FFFFFF" />
          <rect width="25" height="21.56" fill="#3C3B6E" />
          <circle cx="6" cy="6" r="1.2" fill="#FFFFFF" />
          <circle cx="12.5" cy="6" r="1.2" fill="#FFFFFF" />
          <circle cx="19" cy="6" r="1.2" fill="#FFFFFF" />
          <circle cx="9" cy="11" r="1.2" fill="#FFFFFF" />
          <circle cx="16" cy="11" r="1.2" fill="#FFFFFF" />
          <circle cx="6" cy="16" r="1.2" fill="#FFFFFF" />
          <circle cx="12.5" cy="16" r="1.2" fill="#FFFFFF" />
          <circle cx="19" cy="16" r="1.2" fill="#FFFFFF" />
        </svg>
      );

    case "GB": // UK
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="UK flag">
          <rect width="60" height="40" fill="#012169" />
          <line x1="0" y1="0" x2="60" y2="40" stroke="#FFFFFF" strokeWidth="6" />
          <line x1="60" y1="0" x2="0" y2="40" stroke="#FFFFFF" strokeWidth="6" />
          <line x1="0" y1="0" x2="60" y2="40" stroke="#C8102E" strokeWidth="2.5" />
          <line x1="60" y1="0" x2="0" y2="40" stroke="#C8102E" strokeWidth="2.5" />
          <rect x="25" width="10" height="40" fill="#FFFFFF" />
          <rect y="15" width="60" height="10" fill="#FFFFFF" />
          <rect x="27" width="6" height="40" fill="#C8102E" />
          <rect y="17" width="60" height="6" fill="#C8102E" />
        </svg>
      );

    case "DE": // Germany
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Germany flag">
          <rect width="60" height="13.33" fill="#000000" />
          <rect y="13.33" width="60" height="13.33" fill="#DD0000" />
          <rect y="26.66" width="60" height="13.34" fill="#FFCE00" />
        </svg>
      );

    case "IN": // India
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="India flag">
          <rect width="60" height="13.33" fill="#FF9933" />
          <rect y="13.33" width="60" height="13.33" fill="#FFFFFF" />
          <rect y="26.66" width="60" height="13.34" fill="#138808" />
          <circle cx="30" cy="20" r="5" fill="none" stroke="#000080" strokeWidth="1" />
          <circle cx="30" cy="20" r="1.5" fill="#000080" />
        </svg>
      );

    case "TR": // Turkey
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Turkey flag">
          <rect width="60" height="40" fill="#E30A17" />
          <circle cx="25" cy="20" r="9" fill="#FFFFFF" />
          <circle cx="27" cy="20" r="7.2" fill="#E30A17" />
          <polygon points="34,17.5 35.5,19.5 38,19 36.5,21 37.5,23.5 35,22 33,23.5 33.5,21 32,19 34.5,19.5" fill="#FFFFFF" />
        </svg>
      );

    case "RW": // Rwanda
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Rwanda flag">
          <rect width="60" height="20" fill="#00A1DE" />
          <rect y="20" width="60" height="10" fill="#FAD201" />
          <rect y="30" width="60" height="10" fill="#20603D" />
          <circle cx="48" cy="10" r="4" fill="#FAD201" />
        </svg>
      );

    case "UG": // Uganda
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Uganda flag">
          <rect width="60" height="6.66" fill="#000000" />
          <rect y="6.66" width="60" height="6.66" fill="#FCDC04" />
          <rect y="13.32" width="60" height="6.66" fill="#D90000" />
          <rect y="19.98" width="60" height="6.66" fill="#000000" />
          <rect y="26.64" width="60" height="6.66" fill="#FCDC04" />
          <rect y="33.3" width="60" height="6.7" fill="#D90000" />
          <circle cx="30" cy="20" r="5" fill="#FFFFFF" />
        </svg>
      );

    case "TZ": // Tanzania
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Tanzania flag">
          <polygon points="0,0 60,0 0,40" fill="#1EB53A" />
          <polygon points="60,0 60,40 0,40" fill="#00A3DD" />
          <line x1="0" y1="40" x2="60" y2="0" stroke="#FCD116" strokeWidth="12" />
          <line x1="0" y1="40" x2="60" y2="0" stroke="#000000" strokeWidth="8" />
        </svg>
      );

    case "GH": // Ghana
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Ghana flag">
          <rect width="60" height="13.33" fill="#D21034" />
          <rect y="13.33" width="60" height="13.33" fill="#FCD116" />
          <rect y="26.66" width="60" height="13.34" fill="#006B3F" />
          <polygon points="30,15 32,19.5 36.5,19.5 33,22 34.5,26.5 30,24 25.5,26.5 27,22 23.5,19.5 28,19.5" fill="#000000" />
        </svg>
      );

    case "FR": // France
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="France flag">
          <rect width="20" height="40" fill="#002395" />
          <rect x="20" width="20" height="40" fill="#FFFFFF" />
          <rect x="40" width="20" height="40" fill="#ED2939" />
        </svg>
      );

    case "IT": // Italy
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Italy flag">
          <rect width="20" height="40" fill="#009246" />
          <rect x="20" width="20" height="40" fill="#FFFFFF" />
          <rect x="40" width="20" height="40" fill="#CE2B37" />
        </svg>
      );

    case "NL": // Netherlands
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label="Netherlands flag">
          <rect width="60" height="13.33" fill="#AE1C28" />
          <rect y="13.33" width="60" height="13.33" fill="#FFFFFF" />
          <rect y="26.66" width="60" height="13.34" fill="#21468B" />
        </svg>
      );

    default: // Generic fallback with country code
      return (
        <svg viewBox="0 0 60 40" width={width} height={height} className={className} aria-label={`${c} flag`}>
          <rect width="60" height="40" fill="#0b5233" />
          <text x="30" y="25" fill="#FFFFFF" fontSize="16" fontWeight="bold" textAnchor="middle">
            {c}
          </text>
        </svg>
      );
  }
}
