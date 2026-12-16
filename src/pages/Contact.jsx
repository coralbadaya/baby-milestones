import { useState } from 'react';
import { Link } from 'react-router-dom';
import Select from '../components/Select';
import Icon from '../components/Icon';
import TrustShell from '../components/TrustShell';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { interact } from '../utils/haptics';
import { usePageMeta } from '../utils/pageMeta';
import { getStaticMeta } from '../seo/routes';
import { ROUTES } from '../routes';
import { BRAND_NAME, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_DISPLAY, FOUNDER_NAME, HOME_COUNTRY_NAME, WHATSAPP_URL } from '../constants/brand';
import { CONTACT_SUBJECT_OPTIONS } from '../constants/contactSubjects';

function Contact() {
  usePageMeta(getStaticMeta(ROUTES.contact) || {});

  const { user } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('general');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (honeypot) return;

    setSubmitting(true);
    setError(null);
    interact('tap', 'light');

    try {
      const { error: insertError } = await supabase.rpc('submit_contact_form', {
        p_email: email.trim(),
        p_name: name.trim() || null,
        p_subject: subject,
        p_message: message.trim(),
        p_user_id: user?.id ?? null,
      });

      if (insertError) throw insertError;

      interact('check', 'success');
      setSent(true);
      setMessage('');
    } catch (err) {
      setError(err.message || 'Could not send your message. Please try again.');
      interact('tap', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <TrustShell
      icon="envelope"
      title="Contact Us"
    >
      <p className="trust-lead">
        Questions, partnership ideas, or just a hello. Write to{' '}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>, call{' '}
        <a href={`tel:${CONTACT_PHONE}`}>{CONTACT_PHONE_DISPLAY}</a>, message us on{' '}
        <a href={WHATSAPP_URL}>WhatsApp</a>, or use the form. For product thoughts,{' '}
        <Link to={ROUTES.feedback} onClick={() => interact('tap', 'light')}>
          share feedback
        </Link>
        .
      </p>

      <p className="contact-who">
        {BRAND_NAME} was founded by {FOUNDER_NAME} and is run from {HOME_COUNTRY_NAME}.{' '}
        <Link to={ROUTES.about} onClick={() => interact('tap', 'light')}>
          About us
        </Link>
      </p>

      {sent ? (
        <div className="contact-success card-accent-top" role="status">
          <Icon name="check" size={32} />
          <h2 className="font-display">Message received</h2>
          <p>Thank you. We aim to reply within a few business days.</p>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => { setSent(false); interact('tap', 'light'); }}
          >
            Send another message
          </button>
        </div>
      ) : (
        <form className="contact-form card-accent-top" onSubmit={handleSubmit}>
          <div className="contact-form-grid">
            <div className="auth-field">
              <label htmlFor="contact-name">Name</label>
              <input
                id="contact-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>

            <div className="auth-field">
              <label htmlFor="contact-email">Email</label>
              <input
                id="contact-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={CONTACT_EMAIL}
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="contact-subject">Subject</label>
            <Select
              id="contact-subject"
              value={subject}
              onChange={setSubject}
              options={CONTACT_SUBJECT_OPTIONS}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="contact-message">Message</label>
            <textarea
              id="contact-message"
              required
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help?"
              className="contact-textarea"
            />
          </div>

          {/* Honeypot — hidden from users */}
          <input
            type="text"
            name="website"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            className="contact-honeypot"
            aria-hidden
          />

          {error && (
            <p className="auth-error" role="alert">
              <Icon name="warning" size={16} />
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary contact-submit" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send message'}
          </button>

          <p className="contact-disclaimer">
            We cannot provide medical advice. For urgent concerns, contact your pediatrician or
            local emergency number. You can also email us directly at{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </form>
      )}

      <p className="contact-back">
        <Link to={ROUTES.home} onClick={() => interact('tap', 'light')}>
          ← Back to Today
        </Link>
      </p>
    </TrustShell>
  );
}

export default Contact;
