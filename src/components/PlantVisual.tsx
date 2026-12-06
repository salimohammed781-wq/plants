import { useState } from 'react';
import type { LeafMotif } from '../types/plant';

interface PlantVisualProps {
  imageUrl?: string;
  alt: string;
  leafMotif: LeafMotif;
  motifColor?: string;
  className?: string;
}

function BotanicalSvg({ motif, color }: { motif: LeafMotif; color: string }) {
  switch (motif) {
    case 'monstera':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20" fill="none" aria-hidden="true">
          <path
            d="M60 98V56M60 66C36 62 24 44 29 24C44 26 56 36 60 52C64 36 76 26 91 24C96 44 84 62 60 66Z"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M37 42H48M72 42H83M41 54H51M69 54H79"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M44 98H76" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'upright':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20" fill="none" aria-hidden="true">
          <path
            d="M46 94C46 68 40 44 46 22C52 44 54 68 54 94M58 94C58 60 56 32 62 16C68 34 66 64 66 94M70 94C70 72 72 48 79 30C83 48 80 72 78 94"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M40 94H82" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'trailing':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20" fill="none" aria-hidden="true">
          <path
            d="M44 36H76L72 60H48L44 36Z"
            stroke={color}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M52 36C44 52 32 66 36 88M60 36C62 56 68 74 62 96M70 36C80 50 86 68 80 86"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="34" cy="70" r="4" stroke={color} strokeWidth="2" />
          <circle cx="65" cy="76" r="4" stroke={color} strokeWidth="2" />
          <circle cx="82" cy="64" r="4" stroke={color} strokeWidth="2" />
        </svg>
      );
    case 'rosette':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20" fill="none" aria-hidden="true">
          <path
            d="M60 88C42 74 34 54 44 34C54 46 58 66 60 88ZM60 88C78 74 86 54 76 34C66 46 62 66 60 88ZM60 88C54 62 54 38 60 22C66 38 66 62 60 88Z"
            stroke={color}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path d="M42 88H78" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'herb':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20" fill="none" aria-hidden="true">
          <path d="M60 94V26" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M60 72C44 70 36 60 38 48C50 50 58 60 60 72ZM60 54C76 52 84 42 82 30C70 32 62 42 60 54ZM60 44C48 40 42 32 45 22C54 24 59 33 60 44Z"
            stroke={color}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M44 94H76" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'tree':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20" fill="none" aria-hidden="true">
          <path d="M60 96V56M60 68L48 56M60 62L73 50" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M60 22C42 22 30 34 32 49C34 61 45 66 60 66C75 66 86 61 88 49C90 34 78 22 60 22Z"
            stroke={color}
            strokeWidth="2.3"
          />
          <path d="M44 96H76" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'flower':
    default:
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20" fill="none" aria-hidden="true">
          <path d="M60 96V48" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="60" cy="36" r="7" stroke={color} strokeWidth="2.2" />
          <path
            d="M60 20C64 25 64 29 60 29C56 29 56 25 60 20ZM76 36C71 40 67 40 67 36C67 32 71 32 76 36ZM60 52C56 47 56 43 60 43C64 43 64 47 60 52ZM44 36C49 32 53 32 53 36C53 40 49 40 44 36Z"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M60 76C48 74 42 66 44 58C52 60 58 67 60 76Z" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function PlantVisual({
  imageUrl,
  alt,
  leafMotif,
  motifColor = '#1B5E3F',
  className = '',
}: PlantVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#ECEFE8] dark:bg-[#1A2620] ${className}`}>
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-[#EEF2EA] via-[#E5ECE0] to-[#DAE4D5] dark:from-[#1A2820] dark:via-[#16231C] dark:to-[#111C16] ${className}`}
    >
      <BotanicalSvg motif={leafMotif} color={motifColor} />
    </div>
  );
}
