// Cookie banner + Google Analytics.
// Nothing is requested from Google Analytics until the visitor clicks Accept.
(function () {
    'use strict';

    var GA_ID = 'G-N3R11EFZ5S';
    var STORAGE_KEY = 'cookie-consent';
    var MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000; // ask again after about 6 months

    var banner = null;
    var analyticsLoaded = false;

    // Storage can be blocked (e.g. private browsing). If so, we just ask again on the next page.
    function getChoice() {
        try {
            var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (saved && Date.now() - saved.time < MAX_AGE_MS) return saved.choice;
        } catch (e) {}
        return null;
    }

    function saveChoice(choice) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ choice: choice, time: Date.now() }));
        } catch (e) {}
    }

    function loadAnalytics() {
        if (analyticsLoaded) return;
        analyticsLoaded = true;

        // Don't count local previews as visits.
        if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
            window['ga-disable-' + GA_ID] = true;
        }

        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };

        // Visitors only agree to visitor statistics, so advertising stays off.
        window.gtag('consent', 'default', {
            analytics_storage: 'granted',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied'
        });
        window.gtag('js', new Date());
        window.gtag('config', GA_ID, {
            allow_google_signals: false,
            allow_ad_personalization_signals: false
        });

        var script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
        document.head.appendChild(script);
    }

    function deleteAnalyticsCookies() {
        var parts = location.hostname.split('.');
        document.cookie.split(';').forEach(function (cookie) {
            var name = cookie.split('=')[0].trim();
            if (name !== '_ga' && name.indexOf('_ga_') !== 0) return;

            var expired = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
            document.cookie = expired;
            // Analytics may set its cookies on a parent domain, so clear those too.
            for (var i = 0; i < parts.length; i++) {
                document.cookie = expired + '; domain=.' + parts.slice(i).join('.');
            }
        });
    }

    function choose(choice) {
        saveChoice(choice);
        hideBanner();

        if (choice === 'accepted') {
            loadAnalytics();
            return;
        }

        window['ga-disable-' + GA_ID] = true;
        deleteAnalyticsCookies();
        // If Analytics was already running, reload so its script is gone from the page.
        if (analyticsLoaded) location.reload();
    }

    function hideBanner() {
        if (banner) banner.remove();
        banner = null;
    }

    function showBanner() {
        if (banner) return;

        banner = document.createElement('section');
        banner.className = 'cookie-banner';
        banner.setAttribute('aria-label', 'Cookie choices');
        banner.innerHTML =
            '<div class="cookie-banner__text">' +
                '<h2>Your privacy</h2>' +
                '<p>With your permission, we use Google Analytics cookies to see how people use this site and help us improve it. ' +
                'They are only set if you accept. You can change your mind any time under &ldquo;Cookie settings&rdquo; at the bottom of the page. ' +
                '<a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">How Google uses this data</a></p>' +
            '</div>' +
            '<div class="cookie-banner__buttons">' +
                '<button type="button" data-choice="declined">Decline</button>' +
                '<button type="button" data-choice="accepted">Accept</button>' +
            '</div>';

        banner.addEventListener('click', function (event) {
            var button = event.target.closest('[data-choice]');
            if (button) choose(button.getAttribute('data-choice'));
        });

        document.body.appendChild(banner);
    }

    function addStyles() {
        var style = document.createElement('style');
        // Accept and Decline deliberately look the same, so neither choice is pushed.
        style.textContent =
            '.cookie-banner{position:fixed;z-index:60;left:16px;right:16px;bottom:16px;max-width:860px;margin:0 auto;' +
                'display:flex;gap:24px;align-items:center;padding:20px 24px;box-sizing:border-box;' +
                'max-height:calc(100vh - 32px);overflow-y:auto;' +
                'background:#1C1C1C;color:#D6D3D1;border:1px solid rgba(245,176,65,.4);border-radius:16px;' +
                'box-shadow:0 20px 40px rgba(0,0,0,.45);font-family:"Plus Jakarta Sans",sans-serif}' +
            '.cookie-banner__text{flex:1}' +
            '.cookie-banner h2{margin:0 0 4px;color:#F5B041;font-family:"Playfair Display",serif;font-size:18px}' +
            '.cookie-banner p{margin:0;font-size:13px;line-height:1.6}' +
            '.cookie-banner a{color:#F5B041;text-decoration:underline}' +
            '.cookie-banner__buttons{display:flex;gap:12px}' +
            '.cookie-banner button{flex:1;min-width:110px;min-height:44px;padding:0 20px;cursor:pointer;' +
                'background:#F5B041;color:#000;border:0;border-radius:9999px;font:600 13px "Plus Jakarta Sans",sans-serif}' +
            '.cookie-banner button:hover{background:#e09d30}' +
            '.cookie-banner button:focus-visible,.cookie-banner a:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
            '@media (max-width:640px){.cookie-banner{flex-direction:column;align-items:stretch;gap:16px;padding:16px}}';
        document.head.appendChild(style);
    }

    function init() {
        addStyles();

        document.querySelectorAll('[data-cookie-settings]').forEach(function (button) {
            button.addEventListener('click', function () {
                showBanner();
                banner.querySelector('button').focus();
            });
        });

        var choice = getChoice();
        if (choice === 'accepted') {
            loadAnalytics();
        } else if (choice !== 'declined') {
            // No choice yet, or it has expired: clear any old cookies and ask.
            deleteAnalyticsCookies();
            showBanner();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
