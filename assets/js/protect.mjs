const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const maxBytes = 1024 * 1024;
const maxEncoded = 4 * Math.ceil((maxBytes + 128) / 3);

function passwordBytes(password) {
  if (typeof password !== 'string' || !password || password.length > 1024) {
    throw new Error('Use a password between 1 and 1024 characters.');
  }
  return encoder.encode(password);
}

async function deriveKey(password, salt, algorithm, usage) {
  const material = await crypto.subtle.importKey('raw', passwordBytes(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({
    name: 'PBKDF2', salt, iterations: algorithm === 'AES-GCM' ? 600000 : 100000, hash: 'SHA-256'
  }, material, { name: algorithm, length: 256 }, false, [usage]);
}

function base64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}

export async function encryptText(plaintext, password) {
  if (typeof plaintext !== 'string' || !plaintext.trim() || !password) {
    throw new Error('Please provide both plaintext and password.');
  }
  if (plaintext.length > maxBytes) throw new Error('Plaintext must be 1 MiB or smaller.');
  const bytes = encoder.encode(plaintext);
  if (bytes.length > maxBytes) throw new Error('Plaintext must be 1 MiB or smaller.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, 'AES-GCM', 'encrypt');
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
  const combined = new Uint8Array(salt.length + iv.length + ciphertext.length);
  combined.set(salt); combined.set(iv, 16); combined.set(ciphertext, 28);
  return `v1:${base64(combined)}`;
}

export async function decryptText(encoded, password, legacyToken = '') {
  if (typeof encoded !== 'string' || encoded.length > maxEncoded + 3) throw new Error('Invalid ciphertext.');
  const current = encoded.startsWith('v1:');
  const payload = current ? encoded.slice(3) : encoded;
  if (!payload || payload.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) throw new Error('Invalid ciphertext.');
  const binary = atob(payload);
  if (btoa(binary) !== payload) throw new Error('Invalid ciphertext.');
  const combined = Uint8Array.from(binary, char => char.charCodeAt(0));
  const header = current ? 28 : 32;
  if (combined.length < header + 16 || (!current && (combined.length - header) % 16)) throw new Error('Invalid ciphertext.');
  const algorithm = current ? 'AES-GCM' : 'AES-CBC';
  const key = await deriveKey(password, combined.slice(0, 16), algorithm, 'decrypt');
  const bytes = await crypto.subtle.decrypt({ name: algorithm, iv: combined.slice(16, header) }, key, combined.slice(header));
  const plaintext = decoder.decode(bytes);
  if (current) return plaintext;
  // shortcut: legacy CBC is unauthenticated; re-encrypt old posts to upgrade.
  if (!legacyToken || !plaintext.endsWith(legacyToken)) throw new Error('Invalid ciphertext.');
  return plaintext.slice(0, -legacyToken.length);
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('encryptor') || document.getElementById('pwInput');
  if (form) {
    const encrypting = form.id === 'encryptor';
    const status = document.getElementById(encrypting ? 'meta' : 'unlock-status');
    const plaintext = document.getElementById('plaintext');
    const password = document.getElementById('password');
    const ciphertext = document.getElementById('ciphertext');
    const copy = document.getElementById('copyBtn');
    let busy = false;
    let previousFocus;

    function setBusy(value) {
      if (value) previousFocus = form.contains(document.activeElement) ? document.activeElement : null;
      form.setAttribute('aria-busy', String(value));
      for (const control of form.querySelectorAll('input, textarea, button')) control.disabled = value;
      if (!value && document.activeElement === document.body &&
          previousFocus?.isConnected && previousFocus.getClientRects().length && !previousFocus.disabled) previousFocus.focus();
    }

    if (!globalThis.crypto?.subtle) {
      status.textContent = 'Encryption requires a browser with Web Crypto support and an HTTPS connection.';
    } else {
      form.querySelector('[type="submit"]').disabled = false;
      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (busy) return;
        busy = true;
        setBusy(true);
        status.textContent = encrypting ? 'Encrypting…' : 'Unlocking…';
        try {
          if (encrypting) {
            ciphertext.value = '';
            ciphertext.value = await encryptText(plaintext.value, password.value);
            status.textContent = 'Ciphertext generated successfully.';
          } else {
            const text = await decryptText(ciphertext.textContent.trim(), password.value, form.dataset.protectToken);
            plaintext.innerText = text;
            plaintext.hidden = false;
            form.hidden = true;
            password.value = '';
            status.textContent = 'Post unlocked.';
            plaintext.focus();
            const typeset = () => window.MathJax?.Hub?.Queue(['Typeset', window.MathJax.Hub, plaintext]);
            if (window.MathJax?.Hub) typeset();
            else document.getElementById('mathjax-loader')?.addEventListener('load', typeset, { once: true });
          }
        } catch (error) {
          status.textContent = encrypting ? (error.name === 'Error' ? error.message : 'Encryption failed. Please try again.') : 'Unable to unlock. Check the password and ciphertext.';
        } finally {
          busy = false;
          setBusy(false);
          if (copy) copy.disabled = !ciphertext.value;
        }
      });
    }

    copy?.addEventListener('click', async () => {
      if (busy || !ciphertext.value) return;
      busy = true;
      setBusy(true);
      try {
        await navigator.clipboard.writeText(ciphertext.value);
        status.textContent = 'Ciphertext copied.';
      } catch {
        status.textContent = 'Could not copy. Select the ciphertext and copy it manually.';
      } finally {
        busy = false;
        setBusy(false);
      }
    });
  }
}
