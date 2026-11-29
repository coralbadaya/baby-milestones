import { useEffect, useState } from 'react';
import Icon from './Icon';
import { clearSaveFailure, subscribeSaveStatus } from '../utils/cloudSave';
import { interact } from '../utils/haptics';

/**
 * Says when a change did not reach the account, with a retry.
 * Fed by `runCloudWrite` in src/utils/cloudSave.js. Changes stay on this device meanwhile.
 */
function SaveStatusToast() {
  const [notice, setNotice] = useState(null);

  useEffect(() => subscribeSaveStatus(setNotice), []);

  if (!notice) return null;

  return (
    <div className="save-toast" role="alert">
      <Icon name="warning" size={20} className="save-toast__icon" />
      <p className="save-toast__copy">
        <strong>{notice.message}</strong>
        <span>It&apos;s kept on this device.</span>
      </p>
      {notice.retry && (
        <button
          type="button"
          className="save-toast__retry"
          onClick={() => { interact('tap', 'light'); clearSaveFailure(); notice.retry(); }}
        >
          Retry
        </button>
      )}
      <button type="button" className="save-toast__close" aria-label="Dismiss" onClick={clearSaveFailure}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

export default SaveStatusToast;
