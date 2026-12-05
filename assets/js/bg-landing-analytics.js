(function () {
  'use strict';

  const measurementId = 'G-912L0PB68G';
  const disableKey = 'ga-disable-' + measurementId;
  const denied = {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  };
  let started = false;

  function setAnalyticsConsent(state) {
    const granted = state === 'granted';
    window[disableKey] = !granted;

    if (started) {
      window.gtag('consent', 'update', { ...denied, analytics_storage: granted ? 'granted' : 'denied' });
      return;
    }
    if (!granted) return;

    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function (command) {
      if (command === 'event' && window[disableKey]) return;
      window.dataLayer.push(arguments);
    };
    window.gtag('consent', 'default', denied);
    window.gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', measurementId);

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.appendChild(script);
  }

  window.bgSetLandingAnalyticsConsent = setAnalyticsConsent;
  let savedChoice;
  try { savedChoice = window.localStorage.getItem('bg_consent'); } catch { /* Wait for the visitor's choice. */ }
  setAnalyticsConsent(savedChoice);
})();
