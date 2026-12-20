import { useCallback, useEffect, useRef, useState } from 'react';

export function useCopyLink(shareUrl) {
  const [attempt, setAttempt] = useState(null);
  const linkRef = useRef(null);
  const timerRef = useRef(null);

  const copyState =
    attempt && attempt.url === shareUrl ? attempt.status : 'idle';

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (copyState === 'manual' && linkRef.current) {
      linkRef.current.focus();
      linkRef.current.select();
    }
  }, [copyState]);

  const copyLink = useCallback(async () => {
    const url = shareUrl;
    let settled = false;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      if (!settled) {
        settled = true;
        setAttempt({ url, status: 'manual' });
      }
    }, 1000);
    try {
      await navigator.clipboard.writeText(url);
      if (!settled) {
        settled = true;
        clearTimeout(timerRef.current);
        timerRef.current = null;
        setAttempt({ url, status: 'copied' });
      }
    } catch {
      if (!settled) {
        settled = true;
        clearTimeout(timerRef.current);
        timerRef.current = null;
        setAttempt({ url, status: 'manual' });
      }
    }
  }, [shareUrl]);

  return { copyState, linkRef, copyLink };
}