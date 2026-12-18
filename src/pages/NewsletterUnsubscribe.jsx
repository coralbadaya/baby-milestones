import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../utils/supabaseClient';
import { ROUTES } from '../routes';
import { BRAND_NAME } from '../constants/brand';
import { usePageMeta } from '../utils/pageMeta';

function NewsletterUnsubscribe() {
  const [params] = useSearchParams();
  const token = params.get('token');
  // ?type=replies is the link in a community reply email.
  const isReplies = params.get('type') === 'replies';
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  usePageMeta({
    title: isReplies ? 'Reply emails' : 'Unsubscribe',
    description: isReplies
      ? `Stop ${BRAND_NAME} emails about replies to your comments.`
      : `Manage your ${BRAND_NAME} newsletter preferences.`,
    robots: 'noindex, nofollow',
  });

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('This unsubscribe link is invalid.');
      return;
    }

    if (isReplies) {
      supabase.rpc('community_reply_emails_off', { p_token: token }).then(({ data, error }) => {
        if (error || !data?.success) {
          setStatus('error');
          setMessage('This link is invalid or has expired. You can turn reply emails off under Account → More.');
          return;
        }
        setStatus('done');
        setMessage(
          data.already_off
            ? 'Reply emails were already off.'
            : 'Done. We will not email you about replies and comments any more. You can turn them back on under Account → More.',
        );
      });
      return;
    }

    supabase.rpc('unsubscribe_newsletter', { p_token: token }).then(({ data, error }) => {
      if (error || !data?.success) {
        setStatus('error');
        setMessage('This unsubscribe link is invalid or has expired.');
        return;
      }
      setStatus('done');
      setMessage(
        data.already_unsubscribed
          ? 'You were already unsubscribed from our list.'
          : 'You have been unsubscribed. We will not send further newsletter emails to this address.',
      );
    });
  }, [token, isReplies]);

  return (
    <div className="page-body page-body--narrow fade-in">
      <h1 className="font-display">{isReplies ? 'Reply emails' : 'Newsletter preferences'}</h1>
      {status === 'loading' ? (
        <p>Updating your preferences…</p>
      ) : (
        <>
          <p role="status">{message}</p>
          <p>
            <Link to={ROUTES.home}>Return to {BRAND_NAME}</Link>
          </p>
        </>
      )}
    </div>
  );
}

export default NewsletterUnsubscribe;
