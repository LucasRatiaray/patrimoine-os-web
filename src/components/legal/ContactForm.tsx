import { useEffect, useRef, useState } from 'react';
import {
  CONTACT_LIMITS,
  CONTACT_SUBJECTS,
  contactErrorMessage,
  sendContactMessage,
  type ContactSubject,
} from '../../services/contactService';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Input } from '../ui/Input';

/** Formulaire de contact : le succès n'est affiché que si l'API a transmis le message. */
export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState<ContactSubject>('rgpd');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const successTitle = useRef<HTMLHeadingElement>(null);

  // Le bouton d'envoi disparaît : sans cela, le focus clavier serait perdu.
  useEffect(() => {
    if (sentTo) successTitle.current?.focus();
  }, [sentTo]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      await sendContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject,
        message: message.trim(),
      });
      setSentTo(email.trim());
      setMessage('');
    } catch (err) {
      setError(contactErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return sentTo ? (
    <div
      style={{
        backgroundColor: 'var(--color-success-bg, #ecfdf5)',
        color: 'var(--color-success, #059669)',
        padding: '24px',
        borderRadius: 'var(--radius-lg, 12px)',
        border: '1px solid var(--color-success, #059669)',
        textAlign: 'center',
      }}
      role="status"
    >
      <div style={{ fontSize: '32px', marginBottom: '8px' }}>
        <Icon name="check" size={16} />
      </div>
      <h3
        ref={successTitle}
        tabIndex={-1}
        style={{ margin: '0 0 6px 0', fontSize: '18px', fontWeight: 700 }}
      >
        Message transmis avec succès !
      </h3>
      <p style={{ margin: 0, fontSize: '14px' }}>
        Notre DPO ou notre équipe technique vous répondra à l’adresse <strong>{sentTo}</strong> dans
        les plus brefs délais.
      </p>
      <Button
        variant="outline"
        size="sm"
        style={{ marginTop: '16px' }}
        onClick={() => setSentTo(null)}
      >
        Envoyer un autre message
      </Button>
    </div>
  ) : (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
          gap: '16px',
        }}
      >
        <Input
          label="Votre nom complet"
          placeholder="Jean Dupont"
          autoComplete="name"
          minLength={2}
          maxLength={CONTACT_LIMITS.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Input
          label="Votre adresse e-mail"
          type="email"
          placeholder="jean.dupont@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>

      <div>
        <label
          htmlFor="contact-subject"
          style={{
            display: 'block',
            fontSize: 'var(--font-size-sm, 14px)',
            fontWeight: 600,
            marginBottom: '6px',
            color: 'var(--color-text-primary, #0f172a)',
          }}
        >
          Objet de votre demande
        </label>
        <select
          id="contact-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value as ContactSubject)}
          style={{
            width: '100%',
            padding: '10px 14px',
            borderRadius: 'var(--radius-md, 8px)',
            border: '1px solid var(--color-border, #cbd5e1)',
            backgroundColor: 'var(--color-bg-page, #ffffff)',
            color: 'var(--color-text-primary, #0f172a)',
            fontSize: 'var(--font-size-sm, 14px)',
          }}
        >
          {CONTACT_SUBJECTS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="contact-message"
          style={{
            display: 'block',
            fontSize: 'var(--font-size-sm, 14px)',
            fontWeight: 600,
            marginBottom: '6px',
            color: 'var(--color-text-primary, #0f172a)',
          }}
        >
          Votre message
        </label>
        <textarea
          id="contact-message"
          rows={5}
          minLength={CONTACT_LIMITS.messageMin}
          maxLength={CONTACT_LIMITS.messageMax}
          required
          placeholder="Décrivez votre demande en quelques lignes..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 14px',
            borderRadius: 'var(--radius-md, 8px)',
            border: '1px solid var(--color-border, #cbd5e1)',
            backgroundColor: 'var(--color-bg-page, #ffffff)',
            color: 'var(--color-text-primary, #0f172a)',
            fontSize: 'var(--font-size-sm, 14px)',
            fontFamily: 'inherit',
            resize: 'vertical',
          }}
        />
      </div>

      <p
        style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}
      >
        Ces informations servent uniquement à répondre à votre demande.
      </p>

      {error && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-danger)',
          }}
        >
          <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        disabled={sending}
        style={{ alignSelf: 'flex-start' }}
      >
        {sending ? 'Envoi en cours…' : 'Envoyer ma demande'}
      </Button>
    </form>
  );
}
