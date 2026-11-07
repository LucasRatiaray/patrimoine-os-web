/**
 * Message lisible à partir d'une erreur Axios renvoyée par l'API.
 * L'API répond `{ message: string | string[] }` (les erreurs de validation
 * arrivent sous forme de tableau).
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  const response = (error as { response?: { data?: { message?: unknown } } }).response;
  const message = response?.data?.message;

  if (Array.isArray(message) && message.length > 0) {
    return message.map(String).join(' ');
  }
  if (typeof message === 'string' && message.length > 0) {
    return message;
  }
  if (!response) {
    return 'Serveur injoignable. Vérifiez votre connexion et réessayez.';
  }
  return fallback;
}
