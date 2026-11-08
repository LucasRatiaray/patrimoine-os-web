import './Logo.css';

interface LogoProps {
  /** Masque le nom (ne garde que le pictogramme). */
  compact?: boolean;
}

/** Pictogramme maison + nom « PatrimoineOS ». Décoratif : le lien parent porte le nom. */
export function Logo({ compact = false }: LogoProps) {
  return (
    <span className="logo" aria-hidden="true">
      <span className="logo-mark">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 20V10l8-6 8 6v10" />
          <path d="M9 20v-6h6v6" />
        </svg>
      </span>
      {!compact && (
        <span className="logo-word">
          Patrimoine<span>OS</span>
        </span>
      )}
    </span>
  );
}
