import { useApiFileUrl } from '../../hooks/useApiFileUrl';
import type { Property } from '../../types/property';
import { Icon } from '../ui/Icon';

interface PropertyCoverProps {
  property: Property;
  className?: string;
}

/**
 * Photo de couverture d'un bien : la première photo déposée (chargée avec le
 * jeton), sinon une photo externe, sinon une illustration neutre.
 * Décorative : le nom du bien est donné à côté.
 */
export function PropertyCover({ property, className = '' }: PropertyCoverProps) {
  const uploaded = property.files?.find((f) => f.kind === 'photo');
  const external = property.photos?.[0] ?? property.imageUrl;
  const { url } = useApiFileUrl(uploaded?.url);
  const src = uploaded ? url : external;

  return (
    <div className={`property-cover ${className}`} aria-hidden="true">
      {src ? (
        <img src={src} alt="" loading="lazy" />
      ) : (
        <span className="property-cover-placeholder">
          <Icon name="building" size={28} />
        </span>
      )}
    </div>
  );
}
