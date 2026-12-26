(() => {
  'use strict';
  const STORAGE_KEY = 'bg_locale';
  const CACHE_KEY = 'bg_i18n_cache_v2';
  const SUPPORTED = new Set(['nl','en']);
  const ORIGINAL = new WeakMap();
  const ATTR_ORIGINAL = new WeakMap();
  const SKIP = new Set(['SCRIPT','STYLE','CODE','PRE','TEXTAREA','INPUT','SELECT','NOSCRIPT','SVG']);
  let locale = 'nl';
  let observer;
  let mutationTimer;
  let localeEpoch = 0;
  let cache = loadCache();
  let controlsBound = false;
  const PROVIDER_RETRY_COOLDOWN_MS = 5 * 60 * 1000;
  let providerRetryAfter = 0;

  const cssEscape = value => String(value).replace(/"/g, '&quot;');
  const normalizeLocale = value => String(value || '').toLowerCase().split('-')[0];
  const isPortal = () => {
    const pathname = location.pathname.replace(/^\/(nl|en)(?=\/|$)/i,'') || '/';
    return pathname.startsWith('/portal') || pathname.startsWith('/klantportaal');
  };
  const context = () => isPortal() ? 'portal' : 'public';
  const pathLocale = () => {
    const match = location.pathname.match(/^\/(nl|en)(?:\/|$)/i);
    if (match) return normalizeLocale(match[1]);
    const marker = normalizeLocale(document.documentElement.dataset.bgStaticLocale || document.querySelector('meta[name="bg-static-locale"]')?.content);
    return SUPPORTED.has(marker) ? marker : null;
  };
  // These eight standalone NL-only AI model/comparison canonicals have no /en/
  // counterpart in the actual production sitemap. English navigation resolves to
  // the existing English AI model guide, never a fabricated /en/<model> 404.
  const NL_ONLY_AI_MODEL_ROUTES = new Set([
    '/openai-ai-modellen','/claude-ai-modellen','/gemini-ai-modellen','/mistral-ai-modellen',
    '/amazon-ai-modellen','/chatgpt-vs-claude','/chatgpt-vs-gemini','/claude-vs-gemini'
  ]);
  // Exact original public utility is intentionally not translated into a missing /en route.
  const NL_ONLY_UTILITY_ROUTES = new Set(['/behoeftecheck']);
  const normalizeRouteKey = route => route.replace(/\/+$/,'') || '/';
  // The current address ends up inside link markup, so quotes and brackets stay encoded.
  const encodeMarkup = value => value.replace(/[<>"]/g, char => encodeURIComponent(char));
  const localizedHref = target => {
    const normalized = normalizeLocale(target);
    const stripped = location.pathname.replace(/^\/(nl|en)(?=\/|$)/i,'') || '/';
    const key = normalizeRouteKey(stripped);
    if (NL_ONLY_UTILITY_ROUTES.has(key)) return encodeMarkup('https://www.bedrijfsgeheugen.nl/behoeftecheck' + location.search + location.hash);
    const pathname = normalized === 'en'
      ? NL_ONLY_AI_MODEL_ROUTES.has(key) ? '/en/ai-modelwijzer'
        : '/en' + (stripped === '/' ? '/' : stripped)
      : (stripped === '/' ? '/' : stripped);
    return encodeMarkup(pathname.replace(/\/+/g,'/') + location.search + location.hash);
  };

  // Keep the chosen public-site language across navigation. Static /en/* routes
  // are the public locale authority, so every same-origin public link follows
  // the active locale instead of falling back to an unprefixed Dutch route.
  const NON_PAGE_PREFIXES = ['/api/','/.netlify/','/assets/','/functions/'];
  function localizedInternalHref(href, target) {
    const raw = String(href || '').trim();
    if (!raw || raw[0] === '#' || /^(?:mailto:|tel:|sms:|javascript:|data:|blob:)/i.test(raw)) return raw;
    let url;
    try { url = new URL(raw, location.href); } catch { return raw; }
    if (url.origin !== location.origin) return raw;
    const lowerPath = url.pathname.toLowerCase();
    if (NON_PAGE_PREFIXES.some(prefix => lowerPath.startsWith(prefix))) return raw;
    const stripped = url.pathname.replace(/^\/(nl|en)(?=\/|$)/i,'') || '/';
    if (stripped.startsWith('/portal') || stripped.startsWith('/klantportaal')) return raw;
    // /portaal/* is the signed-in app and has no /en/ twin. /portaal-demo does.
    if (stripped === '/portaal' || stripped.startsWith('/portaal/')) return raw;
    // These eight standalone model pages have no EN counterpart; keep their
    // original Dutch canonical target in internal content links.
    const strippedKey = normalizeRouteKey(stripped);
    if (NL_ONLY_UTILITY_ROUTES.has(strippedKey)) return 'https://www.bedrijfsgeheugen.nl/behoeftecheck' + url.search + url.hash;
    if (normalizeLocale(target) === 'en' && NL_ONLY_AI_MODEL_ROUTES.has(strippedKey)) {
      url.pathname = strippedKey;
      return url.pathname + url.search + url.hash;
    }
    url.pathname = (normalizeLocale(target) === 'en'
      ? '/en' + (stripped === '/' ? '/' : stripped)
      : (stripped === '/' ? '/' : stripped)).replace(/\/+/g,'/');
    return url.pathname + url.search + url.hash;
  }

  function syncInternalLinks(root=document) {
    if (isPortal()) return;
    const host = root && root.querySelectorAll ? root : document;
    host.querySelectorAll('a[href]').forEach(link => {
      if (link.matches('[data-bg-language-option],[data-bg-locale-fixed]')) return;
      const current = link.getAttribute('href');
      const localized = localizedInternalHref(current, locale);
      if (localized && localized !== current) link.setAttribute('href', localized);
    });
  }

  const CORE_EN = new Map([
    ['Ontdekken','Discover'],['Oplossingen','Solutions'],['Platform','Platform'],['Prijzen','Pricing'],['Cases','Cases'],
    ['Kennis & bedrijf','Knowledge & business'],['Kennis','Knowledge'],['Over ons','About us'],['Meer','More'],
    ['Start','Start'],['Gratis zelfscan','Free self-scan'],['Frisse Blik Scan','Fresh Perspective Scan'],
    ['Inloggen','Log in'],['Aanmelden','Sign up'],['Home','Home'],['Taal','Language'],
    ['Nederlands','Dutch'],['English','English'],['Voor het Nederlandse mkb','For Dutch SMEs'],
    ['Duidelijke afspraken vooraf','Clear agreements upfront'],
    ['Klein beginnen, resultaat toetsen','Start small, validate the results']
  ]);

  function localTranslation(target, source) {
    return target === 'en' ? (CORE_EN.get(source) || null) : null;
  }

  function loadCache() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch { return {}; }
  }

  function saveCache() {
    try {
      const entries = Object.entries(cache);
      if (entries.length > 1800) cache = Object.fromEntries(entries.slice(-1400));
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch {}
  }

  function cacheId(target,source) { return target + '|' + source; }

  function preferredLocale() {
    const routed = pathLocale();
    if (routed) return routed;
    try {
      const stored = normalizeLocale(localStorage.getItem(STORAGE_KEY));
      if (SUPPORTED.has(stored)) return stored;
    } catch {}
    return 'nl';
  }

  function shouldSkipElement(el) {
    if (!el || SKIP.has(el.tagName)) return true;
    if (el.closest('[data-bg-no-translate],.notranslate,[translate="no"],[contenteditable="true"]')) return true;
    return false;
  }

  function meaningful(text) {
    const s = String(text || '').replace(/\s+/g,' ').trim();
    if (s.length < 2 || s.length > 3000) return false;
    if (/^[\d\s€$£¥%+\-–—.,:/()]+$/.test(s)) return false;
    if (/^(https?:\/\/|www\.)/i.test(s)) return false;
    return /[A-Za-zÀ-ÿ]/.test(s);
  }

  function rememberText(node) {
    if (!ORIGINAL.has(node)) ORIGINAL.set(node, node.nodeValue);
  }

  function rememberAttrs(el) {
    if (ATTR_ORIGINAL.has(el)) return;
    const values = {};
    for (const attr of ['placeholder','title','aria-label','alt']) {
      if (el.hasAttribute?.(attr) && meaningful(el.getAttribute(attr))) values[attr] = el.getAttribute(attr);
    }
    const type = String(el.getAttribute?.('type') || '').toLowerCase();
    if ((type === 'submit' || type === 'button' || type === 'reset') && el.hasAttribute?.('value') && meaningful(el.getAttribute('value'))) {
      values.value = el.getAttribute('value');
    }
    if (Object.keys(values).length) ATTR_ORIGINAL.set(el, values);
  }

  function collect(root=document.body) {
    const items = [];
    if (!root) return items;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (shouldSkipElement(parent) || !meaningful(node.nodeValue)) continue;
      rememberText(node);
      items.push({ kind:'text', node, source:ORIGINAL.get(node).replace(/\s+/g,' ').trim() });
    }
    root.querySelectorAll?.('[placeholder],[title],[aria-label],[alt],input[type="submit"][value],input[type="button"][value],input[type="reset"][value]').forEach(el => {
      if (el.closest?.('[data-bg-no-translate],.notranslate,[translate="no"],[contenteditable="true"]')) return;
      rememberAttrs(el);
      const original = ATTR_ORIGINAL.get(el);
      if (!original) return;
      for (const [attr,source] of Object.entries(original)) items.push({ kind:'attr', node:el, attr, source });
    });
    return items;
  }

  function restore(root=document.body) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) if (ORIGINAL.has(node)) node.nodeValue = ORIGINAL.get(node);
    root.querySelectorAll?.('*').forEach(el => {
      const attrs = ATTR_ORIGINAL.get(el);
      if (!attrs) return;
      for (const [name,value] of Object.entries(attrs)) el.setAttribute(name,value);
    });
  }

  async function translate(strings, target, requestEpoch) {
    const unique = [...new Set(strings)];
    const out = new Map();
    const missing = [];
    for (const source of unique) {
      const local = localTranslation(target, source);
      if (local) { out.set(source, local); continue; }
      const hit = cache[cacheId(target,source)];
      if (typeof hit === 'string' && hit) out.set(source,hit);
      else missing.push(source);
    }
    // Keep the original source visible during a provider outage; no hot-loop.
    if (missing.length && Date.now() < providerRetryAfter) throw new Error('translation_temporarily_unavailable');
    const batches = [];
    let batch = [], chars = 0;
    for (const source of missing) {
      if (batch.length >= 20 || chars + source.length > 2400) {
        if (batch.length) batches.push(batch);
        batch = []; chars = 0;
      }
      batch.push(source); chars += source.length;
    }
    if (batch.length) batches.push(batch);
    async function requestPart(part) {
      if (requestEpoch !== localeEpoch) return false;
      let response;
      try {
        response = await fetch('/api/i18n-translate', {
          method:'POST',
          headers:{'content-type':'application/json'},
          body:JSON.stringify({ target, source:'nl', context:context(), strings:part })
        });
      } catch { response = null; }
      if (!response?.ok) {
        // Never recursively split, retry per item or send a second request
        // during a real provider 429/5xx/network outage.
        if (!response || response.status >= 500 || response.status === 429 || response.status === 402) {
          providerRetryAfter = Date.now() + PROVIDER_RETRY_COOLDOWN_MS;
          throw new Error('translation_provider_unavailable');
        }
        throw new Error('translation_request_rejected');
      }
      let payload;
      try { payload = await response.json(); } catch { return false; }
      if (requestEpoch !== localeEpoch) return false;
      if (!Array.isArray(payload.translations) || payload.translations.length !== part.length) return false;
      let wrote = false;
      part.forEach((source,i) => {
        const translated = typeof payload.translations[i] === 'string' && payload.translations[i].trim()
          ? payload.translations[i].trim()
          : null;
        if (!translated) return;
        wrote = true;
        out.set(source,translated);
        cache[cacheId(target,source)] = translated;
      });
      if (wrote) saveCache();
      return wrote;
    }

    for (const part of batches) await requestPart(part);

    // Incomplete successful translation is a quality failure, not permission
    // for one-by-one paid retries or unsafe translated-copy substitutions.
    const stillMissing = unique.filter(source => !out.has(source));
    if (stillMissing.length) {
      throw new Error('translation_incomplete:' + stillMissing.length);
    }
    return out;
  }

  function applyLocalTranslations(items) {
    if (locale !== 'en') return;
    for (const item of items) {
      const value = localTranslation('en', item.source);
      if (!value) continue;
      if (item.kind === 'text') {
        const original = ORIGINAL.get(item.node) || '';
        const leading = original.match(/^\s*/)?.[0] || '';
        const trailing = original.match(/\s*$/)?.[0] || '';
        item.node.nodeValue = leading + value + trailing;
      } else {
        item.node.setAttribute(item.attr, value);
      }
    }
  }

  async function apply(root=document.body) {
    const requestEpoch = localeEpoch;
    document.documentElement.lang = locale === 'en' ? 'en' : 'nl';
    document.documentElement.dataset.bgLocale = locale;
    if (locale === 'nl') {
      restore(root);
      if (root === document.body) {
        const originalTitle=document.documentElement.dataset.bgOriginalTitle;
        if (originalTitle) document.title=originalTitle;
        document.querySelectorAll('meta[data-bg-original-content]').forEach(meta=>meta.setAttribute('content',meta.getAttribute('data-bg-original-content')||''));
      }
      syncControls();
      return;
    }
    const items = collect(root);

    const extras = [];
    if (root === document.body) {
      if (meaningful(document.title)) extras.push(document.documentElement.dataset.bgOriginalTitle || document.title);
      document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"]').forEach(meta => {
        const value = meta.getAttribute('data-bg-original-content') || meta.getAttribute('content');
        if (meaningful(value)) extras.push(value);
      });
    }
    const map = await translate(items.map(item=>item.source).concat(extras), locale, requestEpoch);
    if (requestEpoch !== localeEpoch || locale !== 'en') return;
    if (root === document.body) {
      const originalTitle = document.documentElement.dataset.bgOriginalTitle || document.title;
      document.documentElement.dataset.bgOriginalTitle = originalTitle;
      document.title = map.get(originalTitle) || originalTitle;
      document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"]').forEach(meta => {
        const attr='data-bg-original-content';
        const original=meta.getAttribute(attr) || meta.getAttribute('content') || '';
        if (!meta.hasAttribute(attr)) meta.setAttribute(attr,original);
        meta.setAttribute('content', map.get(original) || original);
      });
    }
    for (const item of items) {
      const value = map.get(item.source);
      if (!value) continue;
      if (item.kind === 'text') {
        const original = ORIGINAL.get(item.node) || '';
        const leading = original.match(/^\s*/)?.[0] || '';
        const trailing = original.match(/\s*$/)?.[0] || '';
        item.node.nodeValue = leading + value + trailing;
      } else item.node.setAttribute(item.attr,value);
    }
    syncControls();
  }

  function syncControls() {
    document.querySelectorAll('[data-bg-language-option]').forEach(btn => {
      const target = normalizeLocale(btn.dataset.bgLanguageOption);
      const selected = target === locale;
      btn.setAttribute('aria-selected', String(selected));
      btn.classList.toggle('is-active', selected);
      if (!isPortal() && btn.tagName === 'A' && SUPPORTED.has(target)) {
        btn.setAttribute('href', localizedHref(target));
        btn.setAttribute('hreflang', target);
        if (selected) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      }
    });
    document.querySelectorAll('[data-bg-language-current]').forEach(el => {
      el.textContent = locale === 'nl' ? 'Taal · NL' : 'Language · EN';
      el.setAttribute('aria-label', locale === 'nl' ? 'Taal: Nederlands' : 'Language: English');
    });
    document.querySelectorAll('[data-bg-language-label]').forEach(el => {
      el.textContent = 'Language';
    });
    document.querySelectorAll('[data-bg-language-select]').forEach(select => {
      if (select.value !== locale) select.value = locale;
      select.setAttribute('aria-label', 'Language');
    });
    syncInternalLinks(document);
  }

  async function setLocale(next) {
    const normalized = normalizeLocale(next);
    if (!SUPPORTED.has(normalized)) { closeMenus(); return; }

    if (!isPortal()) {
      const routed = pathLocale();
      if (normalized === routed) { closeMenus(); return; }
      try { localStorage.setItem(STORAGE_KEY, normalized); } catch {}
      document.cookie = 'bg_locale=' + encodeURIComponent(normalized) + '; Path=/; Max-Age=31536000; SameSite=Lax';
      closeMenus();
      location.assign(localizedHref(normalized));
      return;
    }

    if (normalized !== locale) {
      try { localStorage.setItem(STORAGE_KEY, normalized); } catch {}
      document.cookie = 'bg_locale=' + encodeURIComponent(normalized) + '; Path=/; Max-Age=31536000; SameSite=Lax';
      locale = normalized;
      localeEpoch += 1;
      syncControls();
      closeMenus();
      await apply(document.body);
      return;
    }
    closeMenus();
  }

  function closeMenus() {
    document.querySelectorAll('[data-bg-language-menu]').forEach(menu => menu.hidden = true);
    document.querySelectorAll('button[data-bg-language-current]').forEach(btn => btn.setAttribute('aria-expanded','false'));
  }

  function languageControl(mode) {
    const wrap = document.createElement('div');
    wrap.dataset.bgLanguageSwitcher = mode;
    wrap.dataset.bgNoTranslate = '';
    if (mode === 'mobile') {
      wrap.className = 'bg-mobile-language';
      wrap.innerHTML = '<span class="bg-mobile-language-label" data-bg-language-label>Language</span>' +
        '<div class="bg-mobile-language-select-wrap">' +
        '<a class="bg-mobile-language-link" href="' + localizedHref('nl') + '" data-bg-language-option="nl" hreflang="nl">Nederlands</a>' +
        '<a class="bg-mobile-language-link" href="' + localizedHref('en') + '" data-bg-language-option="en" hreflang="en">English</a></div>';
    } else {
      wrap.className = 'bgkop-language';
      wrap.innerHTML = '<button type="button" class="bgkop-language-current" data-bg-language-current aria-haspopup="menu" aria-expanded="false">Taal · NL</button>' +
        '<div class="bgkop-language-menu" data-bg-language-menu role="menu" hidden>' +
        '<a role="menuitem" href="' + localizedHref('nl') + '" data-bg-language-option="nl" hreflang="nl">Nederlands</a>' +
        '<a role="menuitem" href="' + localizedHref('en') + '" data-bg-language-option="en" hreflang="en">English</a></div>';
    }
    return wrap;
  }

  function mountControl() {
    document.querySelectorAll('.bg-language-switcher').forEach(el => el.remove());

    const desktopHost = document.querySelector('.bgkop-links, .navlinks, .v17-nav-links, [data-bg-desktop-nav], .desktop-nav');
    if (desktopHost && !desktopHost.querySelector('[data-bg-language-switcher="desktop"]')) {
      desktopHost.appendChild(languageControl('desktop'));
    }

    const mobileHosts = [
      ...document.querySelectorAll('[data-bg-mobile-view="root"], [data-bg-shared-mobile-view="root"]'),
      document.getElementById('v18MobileDrawer'),
      document.getElementById('bgkopMob')
    ].filter((host, index, all) => host && all.indexOf(host) === index);

    for (const mobileHost of mobileHosts) {
      if (mobileHost.querySelector('[data-bg-language-switcher="mobile"]')) continue;
      const control = languageControl('mobile');
      const auth = mobileHost.querySelector('a[href$="/inloggen"], a[href$="/login"], .bg-mobile-auth, .bg-shared-mobile-auth');
      const cta = mobileHost.querySelector('.bg-mobile-cta, .bg-shared-mobile-cta, .bgkop-mcta');
      const anchor = [auth, cta].find(node => node && node.parentNode === mobileHost) || null;
      mobileHost.insertBefore(control, anchor);
    }

    syncControls();
  }

  function showLocaleError() {
    document.querySelectorAll('[data-bg-language-error]').forEach(el => {
      el.hidden = false;
      clearTimeout(el._bgTimer);
      el._bgTimer = setTimeout(() => { el.hidden = true; }, 4500);
    });
  }

  function bindControlEvents() {
    if (controlsBound) return;
    controlsBound = true;

    // Language selection owns the click before any mobile-menu capture handlers.
    // This prevents menu teardown/drilldown listeners from swallowing the route switch.
    window.addEventListener('click', event => {
      const option = event.target.closest?.('[data-bg-language-option]');
      if (!option) return;
      const target = normalizeLocale(option.dataset.bgLanguageOption);
      if (!SUPPORTED.has(target)) return;

      // Public locale options are real anchors. Keep their native navigation
      // as the source of truth; JavaScript only persists preference and blocks
      // competing mobile-menu handlers from swallowing the click.
      event.stopImmediatePropagation();
      try { localStorage.setItem(STORAGE_KEY, target); } catch {}
      document.cookie = 'bg_locale=' + encodeURIComponent(target) + '; Path=/; Max-Age=31536000; SameSite=Lax';

      if (!isPortal() && option.tagName === 'A') {
        const href = option.getAttribute('href') || localizedHref(target);
        if (!option.getAttribute('href')) option.setAttribute('href', href);
        event.preventDefault();
        closeMenus();
        window.location.assign(href);
        return;
      }

      event.preventDefault();
      if (isPortal()) {
        setLocale(target).catch(showLocaleError);
        return;
      }

      closeMenus();
      window.location.assign(localizedHref(target));
    }, true);

    document.addEventListener('change', event => {
      const select = event.target.closest?.('[data-bg-language-select]');
      if (!select) return;
      setLocale(select.value).catch(showLocaleError);
    });
    document.addEventListener('click', event => {
      const current = event.target.closest?.('button[data-bg-language-current]');
      if (current) {
        event.preventDefault();
        const wrap = current.closest('[data-bg-language-switcher]');
        const menu = wrap?.querySelector('[data-bg-language-menu]');
        if (!menu) return;
        const opening = menu.hidden;
        closeMenus();
        menu.hidden = !opening;
        current.setAttribute('aria-expanded', String(opening));
        return;
      }
      if (!event.target.closest?.('[data-bg-language-switcher]')) closeMenus();
    });
  }

  function startObserver() {
    observer?.disconnect();
    observer = new MutationObserver(mutations => {
      const roots = new Set();
      for (const m of mutations) {
        if (m.type === 'childList') m.addedNodes.forEach(n => { if (n.nodeType === 1) roots.add(n); });
      }
      if (!roots.size) return;
      mountControl();
      roots.forEach(root => syncInternalLinks(root));
      if (locale !== 'en') return;
      // A statically translated public /en page must not repeatedly invoke
      // the paid runtime translator on unrelated DOM mutations.
      if (!isPortal() && pathLocale() === 'en' &&
          document.documentElement.dataset.bgStaticTranslated !== 'false') return;
      clearTimeout(mutationTimer);
      mutationTimer = setTimeout(()=>{
        for (const root of roots) apply(root).catch(()=>{});
      },40);
    });
    observer.observe(document.body,{subtree:true,childList:true});
  }

  async function init() {
    const routed = pathLocale();
    const portal = isPortal();

    // Public pages use static locale routes as the only initial locale authority.
    // A stale bg_locale preference must never runtime-translate an unprefixed
    // Dutch route; switching to English explicitly navigates to /en/*.
    locale = portal ? preferredLocale() : (routed || 'nl');
    bindControlEvents();
    mountControl();
    document.documentElement.lang = locale;
    document.documentElement.dataset.bgLocale = locale;
    syncControls();

    const staticTranslated = document.documentElement.dataset.bgStaticTranslated !== 'false';
    if (portal || (routed === 'en' && !staticTranslated)) {
      await apply(document.body).catch(()=>{ syncControls(); showLocaleError(); });
    }
    startObserver();
  }

  window.BGI18N = Object.freeze({
    get locale(){ return locale; },
    setLocale,
    translateText: async text => {
      if (locale === 'nl' || !meaningful(text)) return text;
      const map = await translate([String(text)], locale, localeEpoch);
      return map.get(String(text)) || text;
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();