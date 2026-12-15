import { useCallback, useEffect, useState } from 'react';
import { fetchAdminUsers, setAdminUserStatus, unlockAdminUser } from '../../services/adminService';
import { getApiErrorMessage } from '../../services/apiError';
import type {
  AdminRoleFilter,
  AdminStatusFilter,
  AdminUser,
  AdminUserPage,
} from '../../types/admin';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import './Admin.css';

const PAGE_SIZE = 20;

interface AdminUsersProps {
  /** Identifiant de l'administrateur connecté : on ne peut pas agir sur soi-même. */
  currentUserId: string;
  initialStatus?: AdminStatusFilter;
}

const ROLE_LABEL: Record<AdminUser['role'], string> = {
  owner: 'Propriétaire',
  tenant: 'Locataire',
  admin: 'Administrateur',
};

const ROLE_BADGE: Record<AdminUser['role'], string> = {
  owner: 'ui-badge-brand',
  tenant: 'ui-badge-info',
  admin: 'ui-badge-neutral',
};

const STATUS_FILTERS: { value: AdminStatusFilter; label: string }[] = [
  { value: 'all', label: 'Tous les statuts' },
  { value: 'active', label: 'Actifs' },
  { value: 'suspended', label: 'Suspendus' },
  { value: 'locked', label: 'Verrouillés' },
  { value: 'unverified', label: 'E-mail non vérifié' },
];

const ROLE_FILTERS: { value: AdminRoleFilter; label: string }[] = [
  { value: 'all', label: 'Tous' },
  { value: 'owner', label: 'Propriétaires' },
  { value: 'tenant', label: 'Locataires' },
  { value: 'admin', label: 'Administrateurs' },
];

const fullName = (user: AdminUser) => `${user.firstName} ${user.lastName}`.trim();

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

function StatusBadge({ user }: { user: AdminUser }) {
  if (user.status !== 'active') {
    return (
      <span className="ui-badge ui-badge-bad">
        {user.status === 'blocked' ? 'Bloqué' : 'Suspendu'}
      </span>
    );
  }
  if (user.lockedUntil) {
    return (
      <span className="ui-badge ui-badge-warn">
        <Icon name="lock" size={14} />
        Verrouillé
      </span>
    );
  }
  if (!user.emailVerified) {
    return <span className="ui-badge ui-badge-neutral">E-mail non vérifié</span>;
  }
  return <span className="ui-badge ui-badge-ok">Actif</span>;
}

export default function AdminUsers({ currentUserId, initialStatus = 'all' }: AdminUsersProps) {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<AdminRoleFilter>('all');
  const [status, setStatus] = useState<AdminStatusFilter>(initialStatus);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminUserPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toSuspend, setToSuspend] = useState<AdminUser | null>(null);

  // Chaque changement de filtre revient à la première page.
  const changeRole = (value: AdminRoleFilter) => {
    setRole(value);
    setPage(1);
  };
  const changeStatus = (value: AdminStatusFilter) => {
    setStatus(value);
    setPage(1);
  };

  useEffect(() => {
    setStatus(initialStatus);
    setPage(1);
  }, [initialStatus]);

  // Recherche lancée après une courte pause de frappe.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchAdminUsers({ search, role, status, page, pageSize: PAGE_SIZE }));
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger les comptes.'));
    } finally {
      setLoading(false);
    }
  }, [search, role, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const replace = (updated: AdminUser) =>
    setData((prev) =>
      prev ? { ...prev, items: prev.items.map((u) => (u.id === updated.id ? updated : u)) } : prev,
    );

  const runAction = async (
    user: AdminUser,
    action: () => Promise<AdminUser>,
    done: string,
    failed: string,
  ) => {
    setBusyId(user.id);
    setNotice('');
    setError(null);
    try {
      replace(await action());
      setNotice(done);
    } catch (err) {
      setError(getApiErrorMessage(err, failed));
    } finally {
      setBusyId(null);
    }
  };

  const confirmSuspend = async () => {
    const user = toSuspend;
    if (!user) return;
    setToSuspend(null);
    await runAction(
      user,
      () => setAdminUserStatus(user.id, 'suspended'),
      `Le compte de ${fullName(user)} est suspendu.`,
      `Impossible de suspendre le compte de ${fullName(user)}.`,
    );
  };

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = search !== '' || role !== 'all' || status !== 'all';

  return (
    <div className="ui-page admin-page">
      <h2 className="sr-only">Comptes de la plateforme</h2>
      <div className="ui-page-head">
        <p className="ui-page-intro">
          {data ? (
            <>
              <strong>{total}</strong> compte{total > 1 ? 's' : ''}
              {hasFilters ? ' correspondant aux filtres' : ' sur la plateforme'}. Suspendre un
              compte le déconnecte de tous ses appareils.
            </>
          ) : (
            'Comptes de la plateforme. Suspendre un compte le déconnecte de tous ses appareils.'
          )}
        </p>
      </div>

      <div className="ui-toolbar">
        <div className="ui-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            placeholder="Nom, prénom ou e-mail"
            aria-label="Rechercher un compte"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              className="ui-search-clear"
              onClick={() => setSearchInput('')}
              aria-label="Effacer la recherche"
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
        <div className="ui-segmented" role="group" aria-label="Filtrer par rôle">
          {ROLE_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={role === f.value}
              onClick={() => changeRole(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <label className="ui-field-inline">
          Statut
          <select
            className="ui-select"
            value={status}
            onChange={(e) => changeStatus(e.target.value as AdminStatusFilter)}
          >
            {STATUS_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p className="ui-alert" role="alert">
          <Icon name="alert" size={18} />
          {error}
        </p>
      )}
      <p className="sr-only" role="status">
        {notice}
      </p>
      {notice && (
        <p className="ui-alert ui-alert-ok" aria-hidden="true">
          <Icon name="check" size={18} />
          {notice}
        </p>
      )}

      <section className="ui-panel" aria-busy={loading}>
        {loading && !data ? (
          <div className="ui-panel-body">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="ui-skeleton admin-row-skeleton" aria-hidden="true" />
            ))}
          </div>
        ) : data && data.items.length === 0 ? (
          <div className="ui-empty">
            <span className="ui-empty-icon">
              <Icon name="users" size={24} />
            </span>
            <h3>Aucun compte trouvé</h3>
            <p>Modifiez la recherche ou les filtres.</p>
          </div>
        ) : (
          <div className="ui-table-wrap">
            <table className="ui-table ui-table-cards admin-table">
              <caption className="sr-only">Comptes de la plateforme</caption>
              <thead>
                <tr>
                  <th scope="col">Compte</th>
                  <th scope="col">Rôle</th>
                  <th scope="col">Statut</th>
                  <th scope="col">Sécurité</th>
                  <th scope="col">Dernière connexion</th>
                  <th scope="col">Inscription</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((user) => {
                  const name = fullName(user);
                  const isSelf = user.id === currentUserId;
                  const protectedAccount = isSelf || user.role === 'admin';
                  const busy = busyId === user.id;
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="admin-user">
                          <span className="admin-avatar" aria-hidden="true">
                            {(user.firstName[0] ?? '') + (user.lastName[0] ?? '')}
                          </span>
                          <div>
                            <span className="admin-user-name">
                              {name}
                              {isSelf && <span className="admin-you"> (vous)</span>}
                            </span>
                            <a className="admin-user-mail" href={`mailto:${user.email}`}>
                              {user.email}
                            </a>
                          </div>
                        </div>
                      </td>
                      <td data-label="Rôle">
                        <span className={`ui-badge ${ROLE_BADGE[user.role]}`}>
                          {ROLE_LABEL[user.role]}
                        </span>
                      </td>
                      <td data-label="Statut">
                        <StatusBadge user={user} />
                      </td>
                      <td data-label="Sécurité">
                        <ul className="admin-security">
                          <li className={user.twoFactorEnabled ? 'is-on' : undefined}>
                            <Icon name={user.twoFactorEnabled ? 'shield' : 'lock'} size={14} />
                            {user.twoFactorEnabled ? 'Double authentification' : 'Mot de passe'}
                          </li>
                          {user.googleLinked && <li>Relié à Google</li>}
                        </ul>
                      </td>
                      <td data-label="Dernière connexion">
                        {user.lastLoginAt ? formatDate(user.lastLoginAt) : 'Jamais'}
                      </td>
                      <td data-label="Inscription">{formatDate(user.createdAt)}</td>
                      <td className="admin-actions">
                        {protectedAccount ? (
                          <span className="admin-no-action">
                            <span aria-hidden="true">–</span>
                            <span className="sr-only">
                              {isSelf
                                ? 'Aucune action sur votre propre compte'
                                : 'Aucune action sur un administrateur'}
                            </span>
                          </span>
                        ) : (
                          <>
                            {user.lockedUntil && (
                              <button
                                type="button"
                                className="ui-btn ui-btn-secondary ui-btn-sm"
                                disabled={busy}
                                aria-label={`Déverrouiller le compte de ${name}`}
                                onClick={() =>
                                  void runAction(
                                    user,
                                    () => unlockAdminUser(user.id),
                                    `Le compte de ${name} est déverrouillé.`,
                                    `Impossible de déverrouiller le compte de ${name}.`,
                                  )
                                }
                              >
                                Déverrouiller
                              </button>
                            )}
                            {user.status === 'active' ? (
                              <button
                                type="button"
                                className="ui-btn ui-btn-danger-ghost ui-btn-sm"
                                disabled={busy}
                                aria-label={`Suspendre le compte de ${name}`}
                                onClick={() => setToSuspend(user)}
                              >
                                Suspendre
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="ui-btn ui-btn-secondary ui-btn-sm"
                                disabled={busy}
                                aria-label={`Réactiver le compte de ${name}`}
                                onClick={() =>
                                  void runAction(
                                    user,
                                    () => setAdminUserStatus(user.id, 'active'),
                                    `Le compte de ${name} est réactivé.`,
                                    `Impossible de réactiver le compte de ${name}.`,
                                  )
                                }
                              >
                                Réactiver
                              </button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {totalPages > 1 && (
        <nav className="ui-pagination" aria-label="Pagination des comptes">
          <span>
            <strong>{(page - 1) * PAGE_SIZE + 1}</strong> à{' '}
            <strong>{Math.min(page * PAGE_SIZE, total)}</strong> sur <strong>{total}</strong>{' '}
            comptes
          </span>
          <div className="ui-pagination-pages">
            <button
              type="button"
              className="ui-page-btn"
              disabled={page === 1 || loading}
              onClick={() => setPage(page - 1)}
            >
              Précédent
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                type="button"
                key={n}
                className="ui-page-btn"
                aria-current={page === n ? 'page' : undefined}
                aria-label={`Page ${n}`}
                disabled={loading}
                onClick={() => setPage(n)}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="ui-page-btn"
              disabled={page === totalPages || loading}
              onClick={() => setPage(page + 1)}
            >
              Suivant
            </button>
          </div>
        </nav>
      )}

      <Modal
        isOpen={toSuspend !== null}
        onClose={() => setToSuspend(null)}
        title="Suspendre ce compte ?"
        footer={
          <>
            <button
              type="button"
              className="ui-btn ui-btn-secondary"
              onClick={() => setToSuspend(null)}
            >
              Annuler
            </button>
            <button
              type="button"
              className="ui-btn ui-btn-danger"
              onClick={() => void confirmSuspend()}
            >
              Suspendre
            </button>
          </>
        }
      >
        {toSuspend && (
          <p className="admin-modal-text">
            <strong>{fullName(toSuspend)}</strong> ({toSuspend.email}) sera déconnecté de tous ses
            appareils et ne pourra plus se connecter. Ses données sont conservées et vous pourrez
            réactiver le compte à tout moment.
          </p>
        )}
      </Modal>
    </div>
  );
}
