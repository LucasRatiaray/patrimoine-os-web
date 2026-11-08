import { useEffect, useState } from 'react';
import { fetchFileBlob } from '../services/propertyService';

export interface ApiFileUrl {
  /** URL locale (blob:) du fichier, null tant qu'il n'est pas chargé */
  url: string | null;
  failed: boolean;
}

/**
 * Charge un fichier servi par l'API (route authentifiée, donc inutilisable
 * telle quelle dans `<img src>`) et en donne une URL locale, libérée quand
 * le composant disparaît ou que la source change.
 */
export function useApiFileUrl(apiUrl: string | null | undefined): ApiFileUrl {
  const [state, setState] = useState<ApiFileUrl>({ url: null, failed: false });

  useEffect(() => {
    setState({ url: null, failed: false });
    if (!apiUrl) return;

    let objectUrl: string | null = null;
    let cancelled = false;
    fetchFileBlob(apiUrl)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setState({ url: objectUrl, failed: false });
      })
      .catch(() => {
        if (!cancelled) setState({ url: null, failed: true });
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [apiUrl]);

  return state;
}
