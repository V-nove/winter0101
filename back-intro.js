(function () {
  'use strict';
  var fallback = 'https://mid-monkey-d0ghm6an98f9767bf-1564774246.tcloudbaseapp.com/winter-intro/';
  var key = 'winter-intro-back-url-v1';
  var saved = '';
  try { saved = sessionStorage.getItem(key) || ''; } catch (e) { /* ignore */ }
  var ref = document.referrer || '';
  if (!saved) {
    if (ref.indexOf('/winter-intro') !== -1) saved = ref.split('#')[0];
    else if (ref.indexOf('v-nove.github.io') !== -1) saved = 'https://v-nove.github.io/winter-intro/';
    else if (/[?&]from=intro(?:&|$)/.test(location.search)) saved = fallback;
    if (saved) { try { sessionStorage.setItem(key, saved); } catch (e) { /* ignore */ } }
  }
  if (!saved) saved = fallback;
  document.querySelectorAll('[data-back-intro]').forEach(function (a) {
    a.href = saved;
    a.target = '_self';
    a.removeAttribute('rel');
  });
})();
