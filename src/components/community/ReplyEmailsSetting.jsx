import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../utils/supabaseClient';
import { interact } from '../../utils/haptics';

/**
 * Account → More: email me when someone replies to my comment or comments on
 * my post. On unless turned off (no row in community_email_prefs means on).
 */
function ReplyEmailsSetting() {
  const { user } = useAuth();
  const [on, setOn] = useState(true);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;
    supabase
      .from('community_email_prefs')
      .select('reply_emails')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        if (data) setOn(data.reply_emails !== false);
        setReady(true);
      });
    return () => { cancelled = true; };
  }, [user?.id]);

  const toggle = async () => {
    if (!user?.id || busy) return;
    const next = !on;
    interact('tap', 'selection');
    setOn(next);
    setBusy(true);
    setFailed(false);
    const { error } = await supabase
      .from('community_email_prefs')
      .upsert({ user_id: user.id, reply_emails: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    setBusy(false);
    if (error) {
      setOn(!next);
      setFailed(true);
    }
  };

  return (
    <section className="account-panel" aria-labelledby="reply-emails-title">
      <h2 id="reply-emails-title" className="account-panel__title">Emails</h2>
      <div className="reply-emails">
        <div className="reply-emails__copy">
          <p className="reply-emails__label" id="reply-emails-label">Replies in the Mom Feed</p>
          <p className="account-panel__meta">
            An email when someone replies to your comment or comments on your post.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="reply-emails-label"
          className={`reply-emails__switch${on ? ' is-on' : ''}`}
          onClick={toggle}
          disabled={!ready || busy}
        >
          <span className="reply-emails__knob" />
        </button>
      </div>
      {failed && <p className="comment-error" role="alert">That did not save. Please try again.</p>}
    </section>
  );
}

export default ReplyEmailsSetting;
