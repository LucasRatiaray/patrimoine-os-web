import './Logo.css';

interface LogoProps {
  /** Masque le nom (ne garde que le pictogramme). */
  compact?: boolean;
}

/**
 * Logo PatrimoineOS : pictogramme officiel (maison) + nom. Décoratif : le lien
 * parent porte le nom. Le pictogramme existe en deux versions, la seconde
 * (parties marine passées en blanc) pour les fonds foncés.
 */
export function Logo({ compact = false }: LogoProps) {
  return (
    <span className="logo" aria-hidden="true">
      <span className="logo-mark">
        <img className="logo-mark-light" src="/logo-mark.png" alt="" width={32} height={33} />
        <img className="logo-mark-dark" src="/logo-mark-dark.png" alt="" width={32} height={33} />
      </span>
      {!compact && (
        <span className="logo-word">
          patrimoine<span>OS</span>
        </span>
      )}
    </span>
  );
}
