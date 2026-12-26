<html><head><meta name="color-scheme" content="light dark"></head><body><pre style="word-wrap: break-word; white-space: pre-wrap;">/* =========================================================
   BYPASSXRCH — frontend logic
   ========================================================= */
(() =&gt; {
  'use strict';

  const $ = (sel, root = document) =&gt; root.querySelector(sel);
  const $$ = (sel, root = document) =&gt; Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --------------------------------------------------------
     Tool config (frontend only talks to our own /api/*)
     -------------------------------------------------------- */
  const TOOLS = {
    rchv2: {
      endpoint: '/api/rchv2',
      param: 'link',
      name: 'React Channel WA',
      needsEmoji: true,
      emptyMsg: 'Link channel WhatsApp-nya masih kosong nih. Tempel link dulu ya.',
      invalidMsg: 'Format link kurang tepat. Pastikan link channel WhatsApp diawali http:// atau https:// ya.',
      emojiMsg: 'Emoji reaksi belum diisi. Ketik atau tempel emoji dulu ya.',
      emojiInvalidMsg: 'Emoji reaksi tidak valid. Isi pakai emoji saja, contoh: 🔥',
    },
    skiplink: {
      endpoint: '/api/skiplink',
      param: 'url',
      name: 'Bypass Safelink',
      emptyMsg: 'URL safelink-nya masih kosong. Tempel dulu ya.',
      invalidMsg: 'Format URL kurang tepat. Pastikan diawali http:// atau https:// ya.',
    },
  };

  /* --------------------------------------------------------
     Helpers
     -------------------------------------------------------- */
  const URL_RE = /^https?:\/\/[^\s]+$/i;

  const escapeHtml = (value) =&gt;
    String(value).replace(/[&amp;&lt;&gt;"']/g, (ch) =&gt; ({
      '&amp;': '&amp;',
      '&lt;': '&lt;',
      '&gt;': '&gt;',
      '"': '"',
      "'": ''',
    }[ch]));

  const formatKey = (key) =&gt;
    String(key)
      .replace(/[_-]+/g, ' ')
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/\b\w/g, (c) =&gt; c.toUpperCase());

  const isHttpUrl = (value) =&gt; {
    if (typeof value !== 'string') return false;
    const trimmed = value.trim();
    if (!URL_RE.test(trimmed)) return false;
    try {
      const u = new URL(trimmed);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch (_) {
      return false;
    }
  };

  /* --------------------------------------------------------
     Toast
     -------------------------------------------------------- */
  let toastTimer = null;
  function showToast(message, isError = false) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.toggle('is-error', Boolean(isError));
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() =&gt; toast.classList.remove('show'), 2400);
  }

  /* --------------------------------------------------------
     Ripple on buttons / tabs / chips
     -------------------------------------------------------- */
  document.addEventListener('pointerdown', (event) =&gt; {
    const target = event.target.closest('.btn, .tab, .chip');
    if (!target || target.disabled) return;
    if (target.dataset.noRipple === 'true') return;

    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2.2;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
    target.appendChild(ripple);
    ripple.addEventListener('animationend', () =&gt; ripple.remove(), { once: true });
  });

  /* --------------------------------------------------------
     Tabs
     -------------------------------------------------------- */
  function activateTool(tool) {
    $$('.tab').forEach((tab) =&gt; {
      const active = tab.dataset.tool === tool;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
    });
    $$('.panel').forEach((panel) =&gt; {
      const active = panel.id === `panel-${tool}`;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
  }

  $$('.tab').forEach((tab) =&gt; {
    tab.addEventListener('click', () =&gt; activateTool(tab.dataset.tool));
    tab.addEventListener('keydown', (event) =&gt; {
      if (event.key !== 'ArrowRight' &amp;&amp; event.key !== 'ArrowLeft') return;
      const tabs = $$('.tab');
      const idx = tabs.indexOf(tab);
      const next = tabs[(idx + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      next.focus();
      activateTool(next.dataset.tool);
    });
  });
  activateTool('rchv2');

  /* --------------------------------------------------------
     Typing effect for hero line
     -------------------------------------------------------- */
  const typedEl = $('#typed');
  const typedWords = ['safelink', 'react channel WA', 'link yuk'];
  if (typedEl) {
    if (reduceMotion) {
      typedEl.textContent = typedWords[0];
    } else {
      let wordIndex = 0;
      let charIndex = 0;
      let deleting = false;

      const typeLoop = () =&gt; {
        const word = typedWords[wordIndex];
        if (!deleting) {
          charIndex += 1;
          typedEl.textContent = word.slice(0, charIndex);
          if (charIndex &gt;= word.length) {
            deleting = true;
            setTimeout(typeLoop, 1500);
            return;
          }
          setTimeout(typeLoop, 75 + Math.random() * 45);
          return;
        }
        charIndex -= 1;
        typedEl.textContent = word.slice(0, charIndex);
        if (charIndex &lt;= 0) {
          deleting = false;
          wordIndex = (wordIndex + 1) % typedWords.length;
          setTimeout(typeLoop, 380);
          return;
        }
        setTimeout(typeLoop, 34);
      };
      setTimeout(typeLoop, 600);
    }
  }

  /* --------------------------------------------------------
     Scroll reveal
     -------------------------------------------------------- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window &amp;&amp; !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) =&gt; {
        entries.forEach((entry) =&gt; {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -6% 0px' }
    );
    revealEls.forEach((el) =&gt; io.observe(el));
  } else {
    revealEls.forEach((el) =&gt; el.classList.add('in'));
  }

  /* --------------------------------------------------------
     Copy to clipboard
     -------------------------------------------------------- */
  async function copyText(text) {
    try {
      if (navigator.clipboard &amp;&amp; window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      /* fall through to legacy method */
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.left = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  document.addEventListener('click', async (event) =&gt; {
    const btn = event.target.closest('[data-copy]');
    if (!btn) return;
    if (btn.tagName === 'A' &amp;&amp; !btn.classList.contains('copy-btn')) return;
    event.preventDefault();

    const text = btn.getAttribute('data-copy') || '';
    if (!text) return;

    const ok = await copyText(text);
    if (!ok) {
      showToast('Gagal menyalin. Salin manual ya.', true);
      return;
    }

    const flashLabel = btn.getAttribute('data-flash-label') || 'Tersalin ✓';
    if (!btn.dataset.copying) {
      btn.dataset.copying = '1';
      const originalHtml = btn.innerHTML;
      btn.classList.add('copied');
      btn.textContent = flashLabel;
      showToast('Link berhasil disalin!');
      setTimeout(() =&gt; {
        if (!document.body.contains(btn)) return;
        btn.classList.remove('copied');
        btn.innerHTML = originalHtml;
        delete btn.dataset.copying;
      }, 1600);
    }
  });

  /* --------------------------------------------------------
     JSON renderer (works for any JSON shape)
     -------------------------------------------------------- */
  function renderUrlRow(url) {
    const safe = escapeHtml(url);
    return `
      <div class="url-row">
        <a class="url-link" href="${safe}" target="_blank" rel="noopener noreferrer">${safe}</a>
        <div class="url-actions">
          <button type="button" class="copy-btn" data-copy="${safe}" data-flash-label="Tersalin ✓">Copy</button>
          <a class="copy-btn copy-open" href="${safe}" target="_blank" rel="noopener noreferrer">Buka ↗</a>
        </div>
      </div>`;
  }

  function renderEntries(obj, depth) {
    const entries = Object.entries(obj).filter(([, v]) =&gt; v !== undefined);
    if (!entries.length) return '<span class="val-null">tidak ada data</span>';
    const rows = entries
      .map(([key, value]) =&gt; {
        const nested = value !== null &amp;&amp; typeof value === 'object';
        return `
          <div class="kv ${nested ? 'kv-nested' : ''}">
            <div class="kv-key">${escapeHtml(formatKey(key))}</div>
            <div class="kv-val">${renderValue(value, key, depth + 1)}</div>
          </div>`;
      })
      .join('');
    return `<div class="kv-grid">${rows}</div>`;
  }

  function renderValue(value, key = '', depth = 0) {
    if (value === null || value === undefined) return '<span class="val-null">tidak ada</span>';

    if (typeof value === 'boolean') {
      return `<span class="val-bool ${value ? 'is-true' : 'is-false'}">${value ? 'YA' : 'TIDAK'}</span>`;
    }
    if (typeof value === 'number') {
      return `<span class="val-num">${escapeHtml(value)}</span>`;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) return '<span class="val-null">kosong</span>';
      if (isHttpUrl(trimmed)) return renderUrlRow(trimmed);
      if (trimmed.length &gt; 170) {
        return `<span class="val-text val-long">${escapeHtml(trimmed)}</span>`;
      }
      return `<span class="val-text">${escapeHtml(trimmed)}</span>`;
    }
    if (depth &gt;= 6) return '<span class="val-null">…</span>';

    if (Array.isArray(value)) {
      if (!value.length) return '<span class="val-null">daftar kosong</span>';
      const items = value
        .map((item, index) =&gt; {
          const isObj = item !== null &amp;&amp; typeof item === 'object';
          return `
            <div class="arr-item ${isObj ? 'is-obj' : ''}">
              <span class="arr-idx">${index + 1}</span>
              <div class="arr-val">${isObj ? renderEntries(item, depth + 1) : renderValue(item, '', depth + 1)}</div>
            </div>`;
        })
        .join('');
      return `<div class="arr-list">${items}</div>`;
    }

    if (typeof value === 'object') {
      return renderEntries(value, depth);
    }

    return `<span class="val-text">${escapeHtml(value)}</span>`;
  }

  /* --------------------------------------------------------
     Find the target link for Bypass Safelink
     -------------------------------------------------------- */
  function findTargetUrl(data) {
    const preferredKey = /^(final_url|final|final_link|destination|url|link|redirect|redirect_url|result_url|target|target_url)$/i;
    const skipKey = /^(input|quota|creator|error|code|status|time|provider|hostname|matched_domain|slug|source|message)$/i;
    const preferred = [];
    const all = [];
    const seen = new Set();

    const walk = (node, parentKey, depth, skipSpecial) =&gt; {
      if (node === null || node === undefined || depth &gt; 7) return;
      if (typeof node === 'string') {
        const str = node.trim();
        if (isHttpUrl(str) &amp;&amp; !seen.has(str)) {
          seen.add(str);
          if (preferredKey.test(parentKey)) preferred.push(str);
          all.push(str);
        }
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((item) =&gt; walk(item, parentKey, depth + 1, skipSpecial));
        return;
      }
      if (typeof node === 'object') {
        for (const [k, v] of Object.entries(node)) {
          if (skipSpecial &amp;&amp; skipKey.test(k)) continue;
          walk(v, k, depth + 1, skipSpecial);
        }
      }
    };

    walk(data, '', 0, true);
    if (preferred.length) return preferred[0];
    walk(data, '', 0, false);
    const input = data &amp;&amp; data.result &amp;&amp; typeof data.result.input === 'string' ? data.result.input : '';
    return all.find((u) =&gt; u !== input) || all[0] || '';
  }

  /* --------------------------------------------------------
     Feedback states
     -------------------------------------------------------- */
  function showLoading(tool) {
    const box = $(`#feedback-${tool}`);
    if (!box) return;
    box.innerHTML = `
      <div class="loading-box" role="status">
        <div class="spinner" aria-hidden="true"></div>
        <div class="loading-info">
          <div class="loading-title">Lagi diproses<span class="dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></div>
          <div class="loader-bar" aria-hidden="true"><div class="loader-bar-fill"></div></div>
          <div class="loading-sub">Sabar sebentar, request lagi jalan di server.</div>
        </div>
      </div>`;
  }

  function showError(tool, message) {
    const box = $(`#feedback-${tool}`);
    if (!box) return;
    box.innerHTML = `
      <div class="error-box" role="alert">
        <div class="error-ico" aria-hidden="true">!</div>
        <div class="error-body">
          <div class="error-title">Waduh, gagal!</div>
          <div class="error-msg">${escapeHtml(message)}</div>
          <div class="error-hint">Cek lagi link-nya, atau coba beberapa saat lagi ya.</div>
        </div>
      </div>`;
  }

  /* Fields that are technical/unimportant or sensitive and must not be shown. */
  const HIDDEN_KEYS = new Set([
    'quota', 'creator', 'status', 'time', 'code', 'provider', 'source',
    'hostname', 'matched_domain', 'slug', 'input', 'error', 'apikey', 'api_key',
    'x-api-key', 'key', 'token', 'secret', 'authorization', 'password', 'passwd',
    'cookie', 'cookies', 'csrf', 'debug', 'raw', 'headers', 'request', 'elapsed',
  ]);

  function isHiddenKey(key) {
    const k = String(key).toLowerCase();
    return HIDDEN_KEYS.has(k) || /csrf|token|secret|password|passwd|cookie|authorization/.test(k);
  }

  /* Keep only meaningful values; drop empty ones. */
  function cleanData(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === 'string') return value.trim() ? value : null;
    if (Array.isArray(value)) {
      const items = value.map(cleanData).filter((v) =&gt; v !== null &amp;&amp; v !== undefined &amp;&amp; v !== '');
      return items.length ? items : null;
    }
    if (typeof value === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        if (isHiddenKey(k)) continue;
        const cleaned = cleanData(v);
        if (cleaned === null || cleaned === undefined || cleaned === '') continue;
        if (typeof cleaned === 'object' &amp;&amp; !Array.isArray(cleaned) &amp;&amp; !Object.keys(cleaned).length) continue;
        out[k] = cleaned;
      }
      return Object.keys(out).length ? out : null;
    }
    return value;
  }

  /* Remove copies of the main target URL so it is not shown twice. */
  function stripTargetDuplicates(value, target) {
    if (!target || value === null || value === undefined) return value;
    if (typeof value === 'string') return value.trim() === target ? null : value;
    if (Array.isArray(value)) {
      const items = value.map((v) =&gt; stripTargetDuplicates(v, target)).filter((v) =&gt; v !== null &amp;&amp; v !== undefined);
      return items.length ? items : null;
    }
    if (typeof value === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        const cleaned = stripTargetDuplicates(v, target);
        if (cleaned === null || cleaned === undefined) continue;
        if (typeof cleaned === 'object' &amp;&amp; !Array.isArray(cleaned) &amp;&amp; !Object.keys(cleaned).length) continue;
        out[k] = cleaned;
      }
      return Object.keys(out).length ? out : null;
    }
    return value;
  }

  function buildDetail(tool, data, target = '') {
    let clone;
    try {
      clone = JSON.parse(JSON.stringify(data ?? {}));
    } catch (_) {
      return null;
    }
    if (!clone || typeof clone !== 'object' || Array.isArray(clone)) return null;
    let cleaned = cleanData(clone);
    if (!cleaned || typeof cleaned !== 'object' || Array.isArray(cleaned)) {
      cleaned = cleaned &amp;&amp; typeof cleaned === 'object' ? cleaned : null;
    }
    if (tool === 'skiplink' &amp;&amp; target) cleaned = stripTargetDuplicates(cleaned, target);
    return cleaned;
  }

  function showResult(tool, data, elapsedMs) {
    const box = $(`#feedback-${tool}`);
    if (!box) return;
    const cfg = TOOLS[tool];

    let bodyHtml = '';

    if (tool === 'skiplink') {
      const target = findTargetUrl(data);
      bodyHtml += `
        <div class="target-box">
          <div class="target-label"><span class="target-dot" aria-hidden="true"></span>Link tujuan akhir</div>
          ${
            target
              ? `<div class="target-url">${escapeHtml(target)}</div>
                 <div class="target-actions">
                   <button type="button" class="btn btn-cyan btn-sm" data-copy="${escapeHtml(target)}" data-flash-label="Tersalin ✓">
                     <span class="btn-label">Copy link</span>
                   </button>
                   <a class="btn btn-pink btn-sm" href="${escapeHtml(target)}" target="_blank" rel="noopener noreferrer">
                     <span class="btn-label">Buka link</span><span aria-hidden="true">↗</span>
                   </a>
                 </div>`
              : `<div class="target-empty">Link tujuan belum ketemu. Coba lagi beberapa saat ya.</div>`
          }
        </div>`;

      const detail = buildDetail(tool, data, target);
      if (detail) {
        bodyHtml += `
          <details class="detail-box">
            <summary>Detail tambahan</summary>
            <div class="detail-body">${renderValue(detail, '', 0)}</div>
          </details>`;
      }
    } else {
      const detail = buildDetail(tool, data);
      bodyHtml += detail
        ? `<div class="result-body">${renderValue(detail, '', 0)}</div>`
        : `<div class="result-body"><p class="panel-desc" style="margin:0">Selesai. Respons diterima tanpa detail tambahan.</p></div>`;
    }

    box.innerHTML = `
      <article class="result-card result-${tool}">
        <header class="result-head">
          <div class="result-status">
            <span class="badge badge-green">BERHASIL</span>
            <span class="result-tool">${escapeHtml(cfg.name)}</span>
          </div>
        </header>
        ${bodyHtml}
      </article>`;
  }

  function setButtonLoading(btn, loading) {
    if (!btn) return;
    btn.disabled = loading;
    btn.classList.toggle('is-loading', loading);
    btn.setAttribute('aria-busy', loading ? 'true' : 'false');
    const label = btn.querySelector('.btn-label');
    if (label) {
      if (!btn.dataset.originalLabel) btn.dataset.originalLabel = label.textContent;
      label.textContent = loading ? 'Memproses…' : btn.dataset.originalLabel;
    }
  }

  /* --------------------------------------------------------
     Forms
     -------------------------------------------------------- */
  Object.keys(TOOLS).forEach((tool) =&gt; {
    const cfg = TOOLS[tool];
    const form = $(`#form-${tool}`);
    if (!form) return;

    const input = form.querySelector('.input');
    const submitBtn = form.querySelector('button[type="submit"]');
    const feedback = $(`#feedback-${tool}`);
    const emojiBtns = $$('.emoji-opt', form);
    const emojiInput = form.querySelector('.emoji-input');
    let activeController = null;

    input.addEventListener('input', () =&gt; input.classList.remove('is-invalid'));
    if (emojiInput) {
      emojiInput.addEventListener('input', () =&gt; {
        emojiInput.classList.remove('is-invalid');
        emojiBtns.forEach((b) =&gt; b.classList.toggle('is-selected', emojiInput.value.trim() === b.dataset.emoji));
      });
    }

    emojiBtns.forEach((btn) =&gt; {
      btn.addEventListener('click', () =&gt; {
        if (!emojiInput) return;
        emojiInput.value = btn.dataset.emoji || '';
        emojiInput.classList.remove('is-invalid');
        emojiBtns.forEach((b) =&gt; b.classList.toggle('is-selected', b === btn));
        emojiInput.focus();
      });
    });

    form.addEventListener('submit', async (event) =&gt; {
      event.preventDefault();

      const value = input.value.trim();
      input.classList.remove('is-invalid');

      if (!value) {
        showError(tool, cfg.emptyMsg);
        input.classList.add('is-invalid');
        input.focus();
        showToast('Input masih kosong!', true);
        return;
      }

      if (!isHttpUrl(value)) {
        showError(tool, cfg.invalidMsg);
        input.classList.add('is-invalid');
        input.focus();
        showToast('Format link tidak valid!', true);
        return;
      }

      const emojiValue = emojiInput ? emojiInput.value.trim() : '';
      if (cfg.needsEmoji &amp;&amp; !emojiValue) {
        showError(tool, cfg.emojiMsg);
        if (emojiInput) {
          emojiInput.classList.add('is-invalid');
          emojiInput.focus();
        }
        showToast('Emoji belum diisi!', true);
        return;
      }
      if (cfg.needsEmoji &amp;&amp; /[A-Za-z0-9]/.test(emojiValue)) {
        showError(tool, cfg.emojiInvalidMsg);
        if (emojiInput) {
          emojiInput.classList.add('is-invalid');
          emojiInput.focus();
        }
        showToast('Emoji tidak valid!', true);
        return;
      }

      if (activeController) activeController.abort();
      const controller = new AbortController();
      activeController = controller;
      const timeout = setTimeout(() =&gt; controller.abort(), 65000);

      setButtonLoading(submitBtn, true);
      showLoading(tool);
      const started = performance.now();

      try {
        const query = `${cfg.param}=${encodeURIComponent(value)}${cfg.needsEmoji ? `&amp;emoji=${encodeURIComponent(emojiValue)}` : ''}`;
        const response = await fetch(`${cfg.endpoint}?${query}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
          cache: 'no-store',
        });

        clearTimeout(timeout);
        if (activeController !== controller) return;

        let data = null;
        try {
          data = await response.json();
        } catch (_) {
          data = null;
        }

        const elapsedMs = Math.round(performance.now() - started);

        if (!response.ok || !data || data.status === false) {
          const message =
            (data &amp;&amp; (data.error || data.message)) ||
            `API gagal merespons (HTTP ${response.status}). Coba lagi ya.`;
          showError(tool, message);
          showToast('Request gagal, cek pesannya ya.', true);
          return;
        }

        showResult(tool, data, elapsedMs);
      } catch (err) {
        clearTimeout(timeout);
        if (activeController !== controller) return;

        if (err &amp;&amp; err.name === 'AbortError') {
          showError(tool, 'Request-nya kelamaan atau dibatalkan. Server tujuan mungkin lagi ramai, coba lagi ya.');
          showToast('Request timeout.', true);
        } else {
          showError(tool, 'Gagal terhubung ke server. Cek koneksi internet kamu, terus coba lagi.');
          showToast('Koneksi bermasalah.', true);
        }
      } finally {
        if (activeController === controller) {
          setButtonLoading(submitBtn, false);
        }
      }
    });
  });
})();
</pre></body></html>