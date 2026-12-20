import { useEffect, useRef, useState } from 'react';
import api from './api/axiosConfig';

let script;
function googleLibrary() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!script)
    script = new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = 'https://accounts.google.com/gsi/client';
      tag.async = true;
      tag.onload = resolve;
      tag.onerror = () => {
        script = null;
        tag.remove();
        reject(new Error('Google unavailable'));
      };
      document.head.append(tag);
    });
  return script;
}

// The SDK has one page-wide configuration. Switching between signup and
// login should only change the receiver and render a button in the new slot.
let initializing;
let receiver;
function googleSignIn() {
  if (!initializing)
    initializing = (async () => {
      const config = (await api.get('/auth/google')).data;
      if (!config.enabled) return null;
      await googleLibrary();
      const google = window.google.accounts.id;
      google.initialize({
        client_id: config.clientId,
        nonce: config.nonce,
        auto_select: false,
        ux_mode: 'popup',
        callback: ({ credential }) => receiver?.(credential),
      });
      return google;
    })().catch((error) => {
      initializing = null;
      throw error;
    });
  return initializing;
}

export default function GoogleButton({ onCredential, busy, link = false }) {
  const slot = useRef(null);
  const callback = useRef(onCredential);
  callback.current = onCredential;
  const [state, setState] = useState('loading');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let mounted = true;
    const receive = (value) => callback.current(value);
    const node = slot.current;
    const timeout = setTimeout(() => {
      if (mounted) setState('failed');
    }, 65000);
    async function mount() {
      const google = await googleSignIn();
      if (!mounted) return;
      if (!google) {
        clearTimeout(timeout);
        setState('disabled');
        return;
      }
      receiver = receive;
      node.replaceChildren();
      google.renderButton(node, {
        theme: 'outline',
        size: 'large',
        type: 'standard',
        shape: 'pill',
        text: link ? 'signin_with' : 'continue_with',
        width: Math.min(node.clientWidth, 400),
      });
      clearTimeout(timeout);
      setState('ready');
    }
    mount().catch(() => {
      if (mounted) setState('failed');
    });
    return () => {
      mounted = false;
      clearTimeout(timeout);
      if (receiver === receive) receiver = null;
    };
  }, [attempt, link]);

  return (
    <div className="google" aria-busy={busy || state === 'loading'}>
      <div ref={slot} className="google-slot" inert={busy} />
      {state === 'loading' && <span>Connecting to Google…</span>}
      {state === 'failed' && (
        <button
          type="button"
          className="link"
          onClick={() => {
            setState('loading');
            retry((v) => v + 1);
          }}
        >
          Retry Google sign-in
        </button>
      )}
      {state === 'disabled' && <span>Google sign-in is currently unavailable.</span>}
    </div>
  );
}
