var YF = {
  path: '',
  homeDone: false,
  watchDone: false,
  subsObs: null,
  descOn: false,
  commOn: false
};

(function boot() {
  window.addEventListener('yt-navigate-start', function() {
    YF.homeDone  = false;
    YF.watchDone = false;
    YF.descOn    = false;
    YF.commOn    = false;
    if (YF.subsObs) { YF.subsObs.disconnect(); YF.subsObs = null; }
  });
  window.addEventListener('yt-navigate-finish', function() { YF.route(); });
  new MutationObserver(function() {
    if (location.pathname.indexOf('/shorts/') === 0) YF.killShorts();
    YF.route();
  }).observe(document.body, { childList: true, subtree: true });
  setTimeout(function() { YF.route(); }, 300);
})();

YF.route = function() {
  var p = location.pathname;
  if (p === YF.path) return;
  YF.path = p;

  if (p === '/' || p === '/feed/trending' || p === '/feed/explore') {
    if (!YF.homeDone) { YF.homeDone = true; YF.killHome(); }
    return;
  }
  if (p.indexOf('/shorts/') === 0) { YF.killShorts(); return; }
  if (p === '/feed/subscriptions')  { YF.handleSubs(); return; }
  if (p === '/watch') {
    if (!YF.watchDone) {
      YF.watchDone = true;
      var key = 'yf-r' + location.search;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        location.reload();
        return;
      }
      YF.handleWatch();
    }
    return;
  }
  if (/^\/@[^/]+(\/|$)/.test(p) || /^\/channel\/[^/]+/.test(p)) { YF.handleChannel(); }
};

YF.killHome = function() {
  if (!document.getElementById('yf-home-style')) {
    var s = document.createElement('style');
    s.id = 'yf-home-style';
    s.textContent = 'ytd-rich-grid-renderer,ytd-browse[page-subtype="home"] #contents{display:none!important;}';
    document.head.appendChild(s);
  }
  var run = function() {
    document.querySelectorAll('ytd-reel-shelf-renderer,ytd-rich-section-renderer,ytd-shelf-renderer').forEach(function(el) { el.style.display = 'none'; });
    if (!document.getElementById('yf-block-screen')) {
      YF.showBlock('🎯', 'YouTube Focus is on', 'The home feed is hidden to keep you focused.', true);
    }
  };
  run(); setTimeout(run, 200); setTimeout(run, 700);
};

YF.killShorts = function() {
  document.querySelectorAll('video').forEach(function(v) { v.pause(); v.muted = true; v.src = ''; v.load(); });
  document.documentElement.style.overflow = 'hidden';
  if (!document.getElementById('yf-block-screen')) {
    YF.showBlock('📵', 'Shorts are blocked', 'Shorts are turned off to help you stay focused.', true);
  }
};

YF.showBlock = function(emoji, title, desc, showBtn) {
  var old = document.getElementById('yf-block-screen');
  if (old) old.remove();
  var wrap = document.createElement('div');
  wrap.id = 'yf-block-screen';
  wrap.innerHTML =
    '<div class="yf-bs-inner">' +
      '<div class="yf-bs-emoji">' + emoji + '</div>' +
      '<div class="yf-bs-title">' + title + '</div>' +
      '<div class="yf-bs-desc">' + desc + '</div>' +
      (showBtn ? '<button class="yf-bs-btn" id="yf-go-subs">Go to Subscriptions \u2192</button>' : '') +
    '</div>';
  var p = document.querySelector('#primary,ytd-page-manager,#content,body');
  if (p) p.insertBefore(wrap, p.firstChild);
  var btn = document.getElementById('yf-go-subs');
  if (btn) btn.addEventListener('click', function() { window.location.href = 'https://www.youtube.com/feed/subscriptions'; });
};

YF.handleSubs = function() {
  if (YF.subsObs) return;
  setTimeout(function() {
    YF.removeShorts();
    YF.subsObs = new MutationObserver(function() { YF.removeShorts(); });
    var t = document.querySelector('#contents,ytd-section-list-renderer,ytd-browse') || document.body;
    YF.subsObs.observe(t, { childList: true, subtree: true });
  }, 700);
};

YF.removeShorts = function() {
  document.querySelectorAll('ytd-rich-item-renderer,ytd-grid-video-renderer').forEach(function(item) {
    var a = item.querySelector('a[href]');
    if (a && a.href && a.href.indexOf('/shorts/') !== -1) item.style.display = 'none';
  });
  document.querySelectorAll('ytd-reel-shelf-renderer,ytd-rich-section-renderer').forEach(function(el) { el.style.display = 'none'; });
};

YF.handleWatch = function() {
  YF.applyWatch();
  YF.injectControls();
  YF.disableAutoplay();
  YF.removeEndScreen();
  YF.keepPlayer();

  var obs = new MutationObserver(function() { YF.applyWatch(); YF.removeEndScreen(); });
  obs.observe(document.body, { childList: true, subtree: true });
};

YF.applyWatch = function() {
  var sidebar = document.querySelector('#secondary,#related');
  if (sidebar) sidebar.style.setProperty('display','none','important');

  document.querySelectorAll(
    'ytd-compact-video-renderer,ytd-reel-shelf-renderer,' +
    'ytd-compact-radio-renderer,ytd-compact-playlist-renderer'
  ).forEach(function(el) { el.style.setProperty('display','none','important'); });

  if (!YF.descOn) {
    var desc = document.querySelector('ytd-video-secondary-info-renderer,#description-inner,ytd-expander');
    if (desc) desc.style.setProperty('display','none','important');
  }
  if (!YF.commOn) {
    var comm = document.querySelector('#comments,ytd-comments');
    if (comm) comm.style.setProperty('display','none','important');
  }
};

YF.keepPlayer = function() {
  if (document.getElementById('yf-ps')) return;
  var s = document.createElement('style');
  s.id = 'yf-ps';
  s.textContent =
    '.ytp-chrome-bottom{opacity:1!important;display:block!important;}' +
    '.ytp-progress-bar-container{display:block!important;}' +
    '.ytp-chrome-controls{display:flex!important;}';
  document.head.appendChild(s);
};

YF.disableAutoplay = function() {
  var run = function() {
    var b = document.querySelector('.ytp-autonav-toggle-button[aria-checked="true"]');
    if (b) { b.click(); return; }
    var b2 = document.querySelector('ytd-toggle-button-renderer.ytp-autonav-toggle-button');
    if (b2 && b2.getAttribute('aria-checked') === 'true') b2.click();
  };
  setTimeout(run, 1200); setTimeout(run, 2500);
};

YF.removeEndScreen = function() {
  document.querySelectorAll('.ytp-endscreen-content,.videowall-endscreen,.ytp-ce-element').forEach(function(el) {
    el.style.setProperty('display','none','important');
  });
};

YF.injectControls = function() {
  if (document.getElementById('yf-wctrl')) return;
  var tryIt = function() {
    var anchor = document.querySelector('#above-the-fold,ytd-video-primary-info-renderer,#info-contents');
    if (!anchor) { setTimeout(tryIt, 600); return; }

    var ctrl = document.createElement('div');
    ctrl.id = 'yf-wctrl';
    ctrl.innerHTML =
      '<button class="yf-wbtn" id="yf-btn-desc" title="Show / hide description">' +
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>' +
      '</button>' +
      '<button class="yf-wbtn" id="yf-btn-comm" title="Show / hide comments">' +
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
      '</button>' +
      '<span class="yf-wlabel">Best option \u2014 keep these hidden</span>';

    anchor.insertAdjacentElement('afterend', ctrl);

    document.getElementById('yf-btn-desc').addEventListener('click', function() {
      YF.descOn = !YF.descOn;
      var el = document.querySelector('ytd-video-secondary-info-renderer,#description-inner,ytd-expander');
      if (el) {
        if (YF.descOn) el.style.removeProperty('display');
        else el.style.setProperty('display','none','important');
      }
      this.classList.toggle('yf-wbtn-on', YF.descOn);
    });

    document.getElementById('yf-btn-comm').addEventListener('click', function() {
      YF.commOn = !YF.commOn;
      var el = document.querySelector('#comments,ytd-comments');
      if (el) {
        if (YF.commOn) el.style.removeProperty('display');
        else el.style.setProperty('display','none','important');
      }
      this.classList.toggle('yf-wbtn-on', YF.commOn);
    });
  };
  tryIt();
};

YF.handleChannel = function() {
  setTimeout(function() {
    if (document.getElementById('yf-ch-warn')) return;
    var anchor = document.querySelector('#channel-header,ytd-channel-tagline-renderer,#inner-header-container,ytd-channel-header-modal');
    if (!anchor) return;
    var warn = document.createElement('div');
    warn.id = 'yf-ch-warn';
    warn.innerHTML =
      '<span class="yf-ch-warn-icon">\uD83D\uDCA1</span>' +
      '<span class="yf-ch-warn-text">For the best experience, use the <b>Subscriptions</b> feed instead of browsing channels directly.</span>';
    anchor.insertAdjacentElement('afterend', warn);
  }, 800);
};

if (location.pathname.indexOf('/shorts/') === 0) { YF.killShorts(); }
if (location.pathname === '/' || location.pathname === '/feed/trending') { YF.killHome(); }
