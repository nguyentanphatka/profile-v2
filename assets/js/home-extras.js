/**
 * home-extras.js
 * Injects decorative UI blocks into the home section:
 *  1. Typewriter role cycling on the subtitle
 *  2. "Open to opportunities" floating badge
 *  3. Floating code card (≥1600 px only)
 *  4. Tech stack keyword grid
 *  5. Home layout restructure (intro + seek text)
 *  6. Mouse-proximity text spotlight effect
 *
 * Runs after a 900ms delay to let React hydrate first.
 */
(function () {
  'use strict';

  /* ── helpers ─────────────────────────────────────── */
  var REDUCED_MOTION = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function make(tag, cls, html) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (html) el.innerHTML = html;
    return el;
  }
  function jd() { return window.__portfolioJSON || {}; }

  /* Find a desktop nav item by its label text (e.g. 'contact') —
     replaces fragile hardcoded index lookups */
  function findNavElement(label) {
    var navs = document.querySelectorAll('.desktop-nav-element');
    for (var i = 0; i < navs.length; i++) {
      if (navs[i].textContent.toLowerCase().indexOf(label) !== -1) return navs[i];
    }
    return null;
  }
  function goToContact() {
    var nav = findNavElement('contact');
    if (nav) { nav.click(); return; }
    var mobile = document.querySelector('a[href="#contact"], [data-section="contact"]');
    if (mobile) mobile.click();
  }

  /* Shared drag-to-scroll: one document-level listener pair for all targets */
  var _dragCtx = null;
  document.addEventListener('mousemove', function (e) {
    if (!_dragCtx) return;
    _dragCtx.el.scrollLeft = _dragCtx.scrollLeft - (e.clientX - _dragCtx.startX);
  });
  document.addEventListener('mouseup', function () {
    if (!_dragCtx) return;
    _dragCtx.el.classList.remove('is-dragging');
    if (_dragCtx.cursor) _dragCtx.el.style.cursor = _dragCtx.cursor;
    _dragCtx = null;
  });
  function enableDragScroll(el, grabCursor) {
    if (grabCursor) el.style.cursor = 'grab';
    el.addEventListener('mousedown', function (e) {
      _dragCtx = {
        el: el,
        startX: e.clientX,
        scrollLeft: el.scrollLeft,
        cursor: grabCursor ? 'grab' : ''
      };
      if (grabCursor) el.style.cursor = 'grabbing';
      el.classList.add('is-dragging');
      e.preventDefault();
    });
  }

  /* Shared "+N more" toggle: one document-level listener handles every
     overflow button (tech-stack pills, timeline & portfolio chips). The
     hidden items are already in the DOM (class *--hidden); expanding just
     flips a class on the container and swaps the button label. Added once
     at load, so re-running the idempotent injectors never stacks it. */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.he-ts-pill--more, .he-tl-chip--more');
    if (!btn) return;
    var container = btn.closest('.he-ts-pills, .he-tl-tech');
    if (!container) return;
    var expanded = container.classList.toggle('he-more-expanded');
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    btn.textContent = expanded ? 'Less' : ('+' + (btn.getAttribute('data-more') || ''));
  });

  /* Dedupe + cap a set of comma-separated tech strings into chip HTML,
     e.g. ["C#, .NET8", "React"] -> up to `cap` <span> chips + a "+N" chip */
  function buildChips(rawParts, cap, chipClass) {
    var seen = {};
    var out = [];
    rawParts.forEach(function (raw) {
      if (!raw) return;
      raw.split(/[,，]/).forEach(function (t) {
        var s = t.trim();
        if (!s) return;
        var key = s.toLowerCase();
        if (seen[key]) return;
        seen[key] = true;
        out.push(s);
      });
    });
    /* Render ALL chips; overflow ones get a --hidden class (CSS hides them)
       so the "+N" button can reveal them in place on click. */
    var extra = (cap && out.length > cap) ? out.length - cap : 0;
    var html = out.map(function (s, i) {
      var hidden = (cap && i >= cap) ? ' ' + chipClass + '--hidden' : '';
      return '<span class="' + chipClass + hidden + '">' + s + '</span>';
    }).join('');
    if (extra > 0) {
      html += '<button type="button" class="' + chipClass + ' ' + chipClass +
        '--more" aria-expanded="false" data-more="' + extra + '">+' + extra + '</button>';
    }
    return html;
  }

  /* ═══════════════════════════════════════════════════
     1. TYPEWRITER — cycles role titles in the <span>
        inside the h1 on the home section
     ═══════════════════════════════════════════════════ */
  function initTypewriter() {
    var span = $('#home h1 span.block');
    if (!span) return;

    var _jh = jd().home || {};
    var roles = (_jh.roles && _jh.roles.length) ? _jh.roles : ['.NET Backend Developer'];
    var idx = 0;
    var charIdx = 0;
    var deleting = false;
    var pause = false;

    /* Wrap span content in a typewriter shell */
    span.innerHTML =
      '<span class="he-typewriter-text"></span>' +
      '<span class="he-typewriter-cursor">|</span>';

    var textEl = span.querySelector('.he-typewriter-text');

    function tick() {
      if (pause) return;
      var current = roles[idx];

      if (!deleting) {
        charIdx++;
        textEl.textContent = current.substring(0, charIdx);
        if (charIdx === current.length) {
          // finished typing — hold then delete
          pause = true;
          setTimeout(function () { deleting = true; pause = false; tick(); }, 2200);
          return;
        }
        setTimeout(tick, 68);
      } else {
        charIdx--;
        textEl.textContent = current.substring(0, charIdx);
        if (charIdx === 0) {
          deleting = false;
          idx = (idx + 1) % roles.length;
          setTimeout(tick, 420);
          return;
        }
        setTimeout(tick, 38);
      }
    }

    /* Pre-fill the first role, then start cycling after 2.8s.
       Reduced motion: show the first role statically, no cycling. */
    charIdx = roles[0].length;
    textEl.textContent = roles[0];
    if (REDUCED_MOTION || roles.length < 2) return;
    setTimeout(function () { deleting = true; tick(); }, 2800);
  }

  /* ═══════════════════════════════════════════════════
     3. "OPEN TO OPPORTUNITIES" FLOATING BADGE
     ═══════════════════════════════════════════════════ */
  function initAvailableBadge() {
    var badge = make('button', 'he-available-badge',
      '<span class="he-avail-dot"></span>' +
      '<span class="he-avail-text">Open to Opportunities</span>'
    );
    badge.setAttribute('type', 'button');
    document.body.appendChild(badge);

    /* Click → navigate to Contact section */
    badge.addEventListener('click', goToContact);

    /* Fade in after 1.6s */
    setTimeout(function () { badge.classList.add('he-available-badge--visible'); }, 1600);
  }

  /* ═══════════════════════════════════════════════════
     4. FLOATING CODE CARD (visible ≥1600px only)
        Always built so it appears when the window is
        resized up — visibility handled by
        updateCardVisibility() + CSS media query.
     ═══════════════════════════════════════════════════ */
  function initCodeCard() {
    var _jh = jd().home || {};
    var lines = [
      { type: 'kw',   txt: 'var developer = new ' },
      { type: 'type', txt: 'Developer' },
      { type: 'op',   txt: ' {' },
      null,
      { type: 'prop', txt: '  Name',        val: '"' + (_jh.name || 'Phat Nguyen Tan') + '"' },
      { type: 'prop', txt: '  Alias',        val: '"' + (_jh.alias || 'seeZ') + '"' },
      { type: 'prop', txt: '  Role',         val: '"' + (_jh.role || '.NET Web Developer') + '"' },
      { type: 'prop', txt: '  Experience',   val: '"' + (_jh.experience || '5.5 years') + '"' },
      { type: 'prop', txt: '  Stack',        val: JSON.stringify(_jh.stack || ['C#', 'ASP.NET', 'React']) },
      { type: 'prop', txt: '  Location',     val: '"' + (_jh.location || 'Ho Chi Minh City') + '"' },
      { type: 'prop', txt: '  Available',    val: String(_jh.available !== undefined ? _jh.available : true), last: true },
      null,
      { type: 'op',   txt: '};' }
    ];

    function buildLine(item) {
      if (!item) return '<div class="he-code-empty"></div>';
      if (item.type === 'prop') {
        return '<div class="he-code-line">' +
          '<span class="he-c-prop">' + item.txt + '</span>' +
          '<span class="he-c-op"> = </span>' +
          '<span class="he-c-val">' + item.val + '</span>' +
          (item.last ? '' : '<span class="he-c-op">,</span>') +
          '</div>';
      }
      var map = { kw: 'he-c-kw', name: 'he-c-name', op: 'he-c-op', type: 'he-c-type' };
      return '<div class="he-code-line"><span class="' + (map[item.type] || '') + '">' + item.txt + '</span></div>';
    }

    var bodyHtml = lines.map(buildLine).join('');

    var card = make('div', 'he-code-card',
      '<div class="he-code-titlebar">' +
        '<span class="he-dot he-dot--red"></span>' +
        '<span class="he-dot he-dot--yellow"></span>' +
        '<span class="he-dot he-dot--green"></span>' +
        '<span class="he-code-filename">' + (_jh.codeCardFilename || 'developer.cs') + '</span>' +
      '</div>' +
      '<div class="he-code-body">' + bodyHtml + '</div>'
    );

    document.body.appendChild(card);

    /* ── Minimize / restore on yellow dot click ── */
    /* ── Titlebar: click = minimize/restore · drag = reposition ── */
    var titlebar = card.querySelector('.he-code-titlebar');
    titlebar.style.cursor = 'pointer';

    var dragging = false, didDrag = false;
    var startX, startY, origLeft, origTop;

    /* Resolve initial CSS position to px so we can offset from it */
    function resolveInitialPos() {
      var r = card.getBoundingClientRect();
      card.style.animation  = 'none';
      card.style.transform  = 'none';
      card.style.right      = 'auto';
      card.style.bottom     = 'auto';
      card.style.left       = r.left + 'px';
      card.style.top        = r.top  + 'px';
    }
    var posResolved = false;

    titlebar.addEventListener('mousedown', function (e) {
      if (!posResolved) { resolveInitialPos(); posResolved = true; }
      dragging  = true;
      didDrag   = false;
      startX    = e.clientX;
      startY    = e.clientY;
      origLeft  = parseFloat(card.style.left);
      origTop   = parseFloat(card.style.top);
      card.style.userSelect = 'none';
      card.style.animation  = 'none';
      e.preventDefault();
    });

    document.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (!didDrag && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      didDrag = true;
      titlebar.style.cursor = 'grabbing';
      var newLeft = origLeft + dx;
      var newTop  = origTop  + dy;
      /* Clamp inside viewport */
      newLeft = Math.max(0, Math.min(newLeft, window.innerWidth  - card.offsetWidth));
      newTop  = Math.max(0, Math.min(newTop,  window.innerHeight - card.offsetHeight));
      card.style.left = newLeft + 'px';
      card.style.top  = newTop  + 'px';
    });

    document.addEventListener('mouseup', function () {
      if (!dragging) return;
      dragging = false;
      titlebar.style.cursor = 'pointer';
      card.style.userSelect = '';
      /* Pure click (no drag) → toggle minimize */
      if (!didDrag) {
        var isMini = card.classList.toggle('he-code-card--minimized');
        if (isMini) {
          /* Snap to bottom-left when minimizing */
          card.style.animation = 'none';
          card.style.transform = 'none';
          card.style.right  = 'auto';
          card.style.bottom = 'auto';
          card.style.left   = '32px';
          card.style.top    = (window.innerHeight - card.offsetHeight - 90) + 'px';
          posResolved = true;
        } else {
          /* Restore: reset to CSS default (bottom-right) */
          card.style.left = ''; card.style.top = '';
          card.style.right = ''; card.style.bottom = '';
          card.style.animation = ''; card.style.transform = '';
          posResolved = false;
        }
      }
    });

    /* Show only on Home section; hide on all other pages */
    function updateCardVisibility() {
      var homePage = document.querySelector('#home');
      var isHome   = homePage && homePage.classList.contains('page--current');
      if (isHome && window.innerWidth >= 1600) {
        /* Reset dragged position back to CSS default when returning to Home */
        if (card.style.left) {
          card.style.left = ''; card.style.top = ''; card.style.right = ''; card.style.bottom = '';
          card.style.animation = ''; card.style.transform = '';
          posResolved = false;
        }
        card.style.display = '';
      } else {
        card.style.display = 'none';
      }
    }

    var pageObserver = new MutationObserver(updateCardVisibility);
    document.querySelectorAll('.page').forEach(function (p) {
      pageObserver.observe(p, { attributes: true, attributeFilter: ['class'] });
    });
    window.addEventListener('resize', updateCardVisibility);
    updateCardVisibility();
  }

  /* ═══════════════════════════════════════════════════
     5. TECH STACK HIGHLIGHT — categorized keyword grid
     ═══════════════════════════════════════════════════ */
  function initTechStack() {
    /* Find the button — insert the grid just before it */
    var btn = $('#link-about');
    if (!btn) return;

    var categories = jd().homeTechStack;
    if (!categories || !categories.length) return;

    /* Keep every group to roughly one line on desktop so the home page
       still fits a single viewport — cap by total characters (long names
       like "Prompt Engineering" cost more room than "C#"), "+N" covers
       the rest. MIN_PILLS guards against a single huge name eating the
       whole budget. */
    var CHAR_BUDGET = 34;
    var MIN_PILLS = 3;

    function buildRow(cat) {
      /* Primary (key strength) techs lead the row */
      var ordered = cat.techs.slice().sort(function (a, b) {
        return (b.primary ? 1 : 0) - (a.primary ? 1 : 0);
      });

      /* Decide which pills fit the one-line budget; the rest render with a
         --hidden class (CSS hides them) so the "+N" button can reveal them
         in place on click, instead of dropping them from the DOM. */
      var chars = 0;
      var shownCount = 0;
      var pills = ordered.map(function (t) {
        var fits = (shownCount < MIN_PILLS) || (chars + t.name.length <= CHAR_BUDGET);
        var cls = 'he-ts-pill he-ts-pill--' + cat.color +
          (t.primary ? ' he-ts-pill--primary' : '') +
          (fits ? '' : ' he-ts-pill--hidden');
        if (fits) { chars += t.name.length; shownCount++; }
        return '<span class="' + cls + '">' + t.name + '</span>';
      }).join('');
      var extra = ordered.length - shownCount;
      if (extra > 0) {
        pills += '<button type="button" class="he-ts-pill he-ts-pill--more" ' +
          'aria-expanded="false" data-more="' + extra + '">+' + extra + '</button>';
      }

      var label = cat.label
        ? '<span class="he-ts-label he-ts-label--' + cat.color + '">' + cat.label + '</span>'
        : '';

      return '<div class="he-ts-row">' + label +
        '<span class="he-ts-pills">' + pills + '</span></div>';
    }

    var html = categories.map(buildRow).join('');
    var wrap = make('div', 'he-tech-stack', html);

    btn.parentNode.insertBefore(wrap, btn);
  }

  /* ═══════════════════════════════════════════════════
     6. HOME LAYOUT RESTRUCTURE
        - Replace 3 long paragraphs with 1 short intro
        - Insert "seeking" line after tech stack
        - Wrap all prose words in .he-word spans (for FX)
     ═══════════════════════════════════════════════════ */
  function initHomeLayout() {
    var contentWrap = $('#home .mx-auto.max-w-550, #home .mx-auto.max-w-450');
    if (!contentWrap) return;

    /* Validate ALL required anchors BEFORE touching the DOM —
       otherwise paragraphs would be destroyed with no replacement */
    var h1 = contentWrap.querySelector('h1');
    var techStack = contentWrap.querySelector('.he-tech-stack');
    var btn = $('#link-about');
    if (!h1 || !techStack || !btn) return;

    /* Capture old paragraph texts, then remove them */
    var savedParaTexts = [];
    contentWrap.querySelectorAll('p').forEach(function (p) {
      savedParaTexts.push(p.innerHTML);
      p.parentNode.removeChild(p);
    });

    /* ── Short intro paragraph ── */
    var _homeData = jd().home || {};
    var introText = _homeData.intro || savedParaTexts.join(' ');
    var intro = make('p', 'he-intro');
    intro.innerHTML = wrapWords(introText);

    /* ── Seeking line ── */
    var seekText = _homeData.seek || 'Open to opportunities';
    var seek = make('p', 'he-seek');
    seek.innerHTML = '<span class="he-seek-dot"></span>' + wrapWords(seekText);

    /* Drag-to-scroll on seek line */
    enableDragScroll(seek, false);

    /* Insert: intro after h1, seek after tech stack, before button */
    h1.parentNode.insertBefore(intro, h1.nextSibling);

    /* ── Proof strip — "trusted at" line, builds credibility before
       the reader even reaches the tech-stack pills ── */
    var proof = _homeData.proof;
    var anchorAfterIntro = intro;
    if (proof && proof.length) {
      var proofEl = make('div', 'he-proof',
        '<span class="he-proof-label">Trusted at</span>' +
        '<span class="he-proof-orgs">' + proof.join(' <span class="he-proof-dot">&middot;</span> ') + '</span>'
      );
      intro.parentNode.insertBefore(proofEl, intro.nextSibling);
      anchorAfterIntro = proofEl;
    }

    /* Move tech stack immediately after intro/proof (it may already be before btn) */
    anchorAfterIntro.parentNode.insertBefore(techStack, anchorAfterIntro.nextSibling);

    /* Seek goes between tech stack and button */
    btn.parentNode.insertBefore(seek, btn);

    return savedParaTexts;
  }

  /* Wrap each word in a <span class="he-word"> */
  function wrapWords(text) {
    return text.split(/(\s+)/).map(function (chunk) {
      if (/^\s+$/.test(chunk)) return chunk;
      return '<span class="he-word">' + chunk + '</span>';
    }).join('');
  }

  /* ═══════════════════════════════════════════════════
     6b. ABOUT BIO — inject old home paragraphs after CV button
     ═══════════════════════════════════════════════════ */
  function initAboutBio(texts) {
    /* Prefer the curated bio from portfolio.json; fall back to the template
       paragraphs moved over from the home section when it's absent. */
    var jsonBio = jd().aboutBio;
    var paras = (jsonBio && jsonBio.length) ? jsonBio : texts;
    if (!paras || !paras.length) return;
    var about = $('#about');
    if (!about) return;

    var cvBtn = about.querySelector('a[href*="cv-dev.pdf"]');
    if (!cvBtn) return;

    var bio = make('div', 'he-about-bio');
    paras.forEach(function (html) {
      var p = make('p', 'he-about-para');
      p.innerHTML = html;
      bio.appendChild(p);
    });

    /* Insert BEFORE the CV button so bio appears above download */
    cvBtn.parentNode.insertBefore(bio, cvBtn);
  }

  /* ═══════════════════════════════════════════════════
     7. TITLE SPLIT — separate "Phat Nguyen" and "seeZ"
        so each can have its own neon hover effect
     ═══════════════════════════════════════════════════ */
  function initTitleSplit() {
    var h1 = $('#home h1');
    if (!h1) return;

    /* The raw text node is the first child: "Phat Nguyen - seeZ" */
    var textNode = null;
    h1.childNodes.forEach(function (n) {
      if (n.nodeType === 3 && n.textContent.trim().length > 0) textNode = n;
    });
    if (!textNode) return;

    var raw = textNode.textContent; /* "Phat Nguyen - seeZ" */
    /* Split on " - " or " — " */
    var parts = raw.split(/ [-—] /);
    if (parts.length < 2) return;

    var _jh = jd().home || {};
    var frag = document.createDocumentFragment();
    var nameSpan  = make('span', 'he-name',  _jh.name  || parts[0].trim());
    var sepSpan   = make('span', 'he-sep',   ' — ');
    var aliasSpan = make('span', 'he-alias', _jh.alias || parts[1].trim());
    frag.appendChild(nameSpan);
    frag.appendChild(sepSpan);
    frag.appendChild(aliasSpan);

    h1.replaceChild(frag, textNode);
  }

  /* ═══════════════════════════════════════════════════
     8. MOUSE-PROXIMITY TEXT NEON GLOW
        - Words always stay bright (no dimming)
        - Words near cursor get additive neon text-shadow
        - Soft spotlight follows cursor
        - Disabled on touch devices
     ═══════════════════════════════════════════════════ */
  function initTextMouseFX() {
    /* Skip on touch-only devices and for reduced-motion users */
    if (REDUCED_MOTION) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    var home = $('#home');
    if (!home) return;

    /* Create spotlight overlay */
    var spotlight = make('div', 'he-spotlight');
    home.appendChild(spotlight);

    var RADIUS = 140;   /* px — words within this radius get neon */
    var active = false;
    var rafId  = null;
    var mouseX = -9999;
    var mouseY = -9999;

    function getWords() {
      return home.querySelectorAll('.he-word');
    }

    function applyFX(mx, my) {
      spotlight.style.left = mx + 'px';
      spotlight.style.top  = my + 'px';

      var words = getWords();
      words.forEach(function (w) {
        var r  = w.getBoundingClientRect();
        var cx = r.left + r.width  / 2;
        var cy = r.top  + r.height / 2;
        var dist = Math.sqrt((cx - mx) * (cx - mx) + (cy - my) * (cy - my));
        var t = Math.max(0, Math.min(1, 1 - dist / RADIUS));

        if (t > 0.05) {
          var intensity = t * 10;
          var alpha     = (t * 0.35).toFixed(2);
          w.style.textShadow =
            '0 0 ' + Math.round(intensity) + 'px rgba(110,180,255,' + alpha + '),' +
            '0 0 ' + Math.round(intensity * 2) + 'px rgba(10,132,255,' + (t * 0.18).toFixed(2) + ')';
          w.style.color = 'rgba(255,255,255,' + Math.min(1, 0.88 + t * 0.12).toFixed(2) + ')';
        } else {
          w.style.textShadow = '';
          w.style.color      = '';
        }
      });
    }

    function resetFX() {
      spotlight.style.opacity = '0';
      var words = getWords();
      words.forEach(function (w) {
        w.style.textShadow = '';
        w.style.color      = '';
      });
    }

    home.addEventListener('mousemove', function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!active) {
        active = true;
        spotlight.style.opacity = '1';
      }
      if (!rafId) {
        rafId = requestAnimationFrame(function () {
          rafId = null;
          applyFX(mouseX, mouseY);
        });
      }
    });

    home.addEventListener('mouseleave', function () {
      active = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      resetFX();
    });
  }

  /* ═══════════════════════════════════════════════════
     9. ABOUT INFO FIELD EFFECTS
        - Tag each info row with .he-info-row
        - Tag label/value spans
        - Stagger entrance animation
     ═══════════════════════════════════════════════════ */
  function initAboutInfoFX() {
    var about = $('#about');
    if (!about) return;

    /* Find the flex wrapper holding the two info columns */
    var infoWrap = about.querySelector('.flex.justify-between');
    if (!infoWrap) return;
    var cols = infoWrap.querySelectorAll(':scope > div');
    if (!cols.length) return;

    var delay = 0;
    cols.forEach(function (col) {
      /* Each direct child div is one info row */
      var rows = col.querySelectorAll(':scope > div');
      rows.forEach(function (row) {
        row.classList.add('he-info-row');
        var spans = row.querySelectorAll('span');
        /* Tag label — first span */
        if (spans.length >= 1) spans[0].classList.add('he-info-label');
        /* Tag value — last span */
        if (spans.length >= 2) spans[spans.length - 1].classList.add('he-info-val');
        /* Staggered entrance */
        row.style.animationDelay = delay + 'ms';
        row.classList.add('he-info-row--anim');
        delay += 55;
      });
    });
  }

  /* ═══════════════════════════════════════════════════
     10. ABOUT SECTION DIVIDERS — neon gradient lines
         between: heading/info · info/bio · bio/cv-btn
     ═══════════════════════════════════════════════════ */
  function initAboutDividers() {
    var about = $('#about');
    if (!about) return;
    var leftCol = about.querySelector('.xl\\:basis-1\\/2, [class*="basis-5/12"]');
    if (!leftCol) return;

    function neonLine() { return make('hr', 'he-neon-line'); }

    /* 1. Between H3 title and info grid */
    var infoGrid = leftCol.querySelector('.flex.justify-between');
    if (infoGrid) leftCol.insertBefore(neonLine(), infoGrid);

    /* 2. Between info grid and bio description */
    var bio = leftCol.querySelector('.he-about-bio');
    if (bio) leftCol.insertBefore(neonLine(), bio);

    /* 3. Between bio and CV download button */
    var cvBtn = leftCol.querySelector('a[href*="cv-dev.pdf"]');
    if (cvBtn) leftCol.insertBefore(neonLine(), cvBtn);
  }

  /* ═══════════════════════════════════════════════════
     11. SECTION TITLE WORD SPLIT
         Wraps each text-node word in the section h2s
         in a <span class="he-h2-word"> so CSS :hover
         can light individual words instead of the whole line.
         The .text-accent span (coloured word) is left intact.
     ═══════════════════════════════════════════════════ */
  function initSectionTitleWords() {
    var sections = ['about', 'portfolio', 'contact'];
    sections.forEach(function (id) {
      var h2 = document.querySelector('#' + id + ' h2.text-fs-56');
      if (!h2) return;

      /* Collect child nodes: mix of text nodes and the .text-accent span */
      var nodes = Array.prototype.slice.call(h2.childNodes);
      /* Clear h2, re-insert with text-node words wrapped */
      h2.innerHTML = '';
      nodes.forEach(function (node) {
        if (node.nodeType === 3) {
          /* Text node — split into words */
          var raw = node.textContent;
          raw.split(/( +)/).forEach(function (chunk) {
            if (/^ +$/.test(chunk)) {
              h2.appendChild(document.createTextNode(chunk));
            } else if (chunk.length) {
              var span = document.createElement('span');
              span.className = 'he-h2-word';
              span.textContent = chunk;
              h2.appendChild(span);
            }
          });
        } else {
          /* Element node (.text-accent etc.) — re-append as-is */
          var clone = node.cloneNode(true);
          /* Add he-h2-word class to the accent span too so it gets the same hover base */
          if (clone.nodeType === 1) clone.classList.add('he-h2-word', 'he-h2-word--accent');
          h2.appendChild(clone);
        }
      });
    });
  }

  /* ═══════════════════════════════════════════════════
     12. WORK EXPERIENCE TIMELINE
         Two tabbed panels (Work / Education) injected
         below the "my skills" section in #about.
         IntersectionObserver scroll-reveal per panel.
         Hover → card highlight glow.
     ═══════════════════════════════════════════════════ */
  function initWorkTimeline() {
    var about = $('#about');
    if (!about) return;

    var mainContainer = about.querySelector('[class*="max-w-1140"], [class*="max-w-960"]');
    if (!mainContainer) return;

    /* Remove any previously injected timeline (idempotent) */
    var existing = mainContainer.querySelector('.he-tl-tabbed, .he-timeline');
    if (existing) existing.parentNode.removeChild(existing);

    /* ── Build from JSON — no data, no timeline (template section stays) ── */
    var _jd = jd();
    if (!_jd.experience || !_jd.experience.length) return;
    var _defColors = ['blue', 'teal', 'purple', 'sky', 'orange', 'red'];

    function makeJobEntries(expArr) {
      return expArr.map(function (e, i) {
        var pts = (e.points && e.points.length) ? e.points : [];
        if (!pts.length) pts.push('See About section for full details');
        var feVal = (e.fe && e.fe.trim() && e.fe.trim().toLowerCase() !== 'none') ? e.fe.trim() : '';
        return {
          period:  e.date,
          company: e.title,    /* title   = company name */
          role:    e.company,  /* company = job role     */
          color:   e.color || _defColors[i % _defColors.length],
          project: e.projectName || '',
          summary: e.desc || '',
          be:      e.be    ? e.be.trim()    : '',
          fe:      feVal,
          db:      e.db    ? e.db.trim()    : '',
          cloud:   e.clound ? e.clound.trim() : '',
          desc:    pts
        };
      });
    }

    function makeEduEntries(eduArr) {
      return eduArr.map(function (e, i) {
        var pts = (e.points && e.points.length) ? e.points : (e.desc ? [e.desc] : ['—']);
        return {
          period:  e.date,
          company: e.title,
          role:    e.unv || '',
          color:   e.color || _defColors[i % _defColors.length],
          desc:    pts
        };
      });
    }

    var jobs = makeJobEntries(_jd.experience);
    var edu  = makeEduEntries(_jd.education || []);

    /* ── Build tabbed wrapper ── */
    var wrapper = make('div', 'he-tl-tabbed');

    /* Tab bar */
    var tabBar = make('div', 'he-tl-tabbar');
    var btnWork = make('button', 'he-tl-tab he-tl-tab--active');
    btnWork.setAttribute('data-tab', 'work');
    btnWork.innerHTML = '<span class="he-tl-tab-icon">&#9674;</span> Work Experience';
    var btnEdu = make('button', 'he-tl-tab');
    btnEdu.setAttribute('data-tab', 'edu');
    btnEdu.innerHTML = '<span class="he-tl-tab-icon">&#9675;</span> Education';
    tabBar.appendChild(btnWork);
    tabBar.appendChild(btnEdu);
    wrapper.appendChild(tabBar);

    /* Build one timeline panel */
    function buildPanel(panelId, entries, active) {
      var panel = make('div', 'he-tl-panel' + (active ? ' he-tl-panel--active' : ''));
      panel.setAttribute('data-panel', panelId);
      var tl = make('div', 'he-timeline');
      entries.forEach(function (entry, i) {
        var item = make('div', 'he-tl-item');
        item.setAttribute('data-tl-index', String(i));
        item.innerHTML = buildTlItemHTML(entry);
        tl.appendChild(item);
      });
      panel.appendChild(tl);
      return panel;
    }

    var workPanel = buildPanel('work', jobs, true);
    var eduPanel  = buildPanel('edu',  edu,  false);
    wrapper.appendChild(workPanel);
    wrapper.appendChild(eduPanel);

    /* Tab switching */
    function activateTab(tabName) {
      tabBar.querySelectorAll('.he-tl-tab').forEach(function (btn) {
        btn.classList.toggle('he-tl-tab--active', btn.getAttribute('data-tab') === tabName);
      });
      wrapper.querySelectorAll('.he-tl-panel').forEach(function (panel) {
        var isActive = panel.getAttribute('data-panel') === tabName;
        panel.classList.toggle('he-tl-panel--active', isActive);
        /* Reveal items in newly shown panel */
        if (isActive) {
          panel.querySelectorAll('.he-tl-item:not(.he-tl-item--visible)').forEach(function (el, idx) {
            setTimeout(function () { el.classList.add('he-tl-item--visible'); }, idx * 130);
          });
        }
      });
    }

    tabBar.addEventListener('click', function (e) {
      var btn = e.target.closest('.he-tl-tab');
      if (btn) activateTab(btn.getAttribute('data-tab'));
    });

    /* ── Remove the "my skills" percentage-circle section entirely —
       "html 50%" reads as a self-reported weakness for a senior profile,
       and the same ground is already covered by tech pills + timeline + CV.
       The new timeline wrapper takes its place in the layout. ── */
    var skillsH3 = null;
    Array.from(mainContainer.children).forEach(function (el) {
      if (el.tagName === 'H3' && /my skills/i.test(el.textContent)) skillsH3 = el;
    });

    var insertBeforeEl = null;
    if (skillsH3) {
      var circlesDiv = skillsH3.nextElementSibling;
      var precedingHr = skillsH3.previousElementSibling;
      insertBeforeEl = circlesDiv ? circlesDiv.nextElementSibling : skillsH3.nextElementSibling;
      if (precedingHr && precedingHr.tagName === 'HR') precedingHr.parentNode.removeChild(precedingHr);
      if (circlesDiv) circlesDiv.parentNode.removeChild(circlesDiv);
      skillsH3.parentNode.removeChild(skillsH3);
    }

    var hr = document.createElement('hr');
    hr.className = 'border-t border-solid border-t-black-3 mx-auto max-w-40prcent mt-35 mb-55';

    if (insertBeforeEl) {
      mainContainer.insertBefore(hr, insertBeforeEl);
      mainContainer.insertBefore(wrapper, insertBeforeEl);
    } else {
      mainContainer.appendChild(hr);
      mainContainer.appendChild(wrapper);
    }

    /* ── Remove old "experience & education" template section ── */
    Array.prototype.slice.call(mainContainer.children).forEach(function (el) {
      if (el.tagName === 'H3' && /experience|education/i.test(el.textContent)) {
        var prev = el.previousElementSibling;
        var next = el.nextElementSibling;
        if (prev && prev.tagName === 'HR') prev.parentNode.removeChild(prev);
        if (next && next.tagName === 'DIV') next.parentNode.removeChild(next);
        el.parentNode.removeChild(el);
      }
    });

    /* ── IntersectionObserver for the default (work) panel ── */
    revealOnScroll(workPanel.querySelectorAll('.he-tl-item'), 'he-tl-item--visible', 130);
  }

  /* Shared scroll-reveal: staggered class toggle via IntersectionObserver.
     Falls back to instant reveal (no observer support / reduced motion). */
  function revealOnScroll(items, className, staggerMs) {
    if (!('IntersectionObserver' in window) || REDUCED_MOTION) {
      items.forEach(function (el) { el.classList.add(className); });
      return;
    }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var idx = parseInt(entry.target.getAttribute('data-reveal-index') || '0', 10);
        setTimeout(function () { entry.target.classList.add(className); }, idx * staggerMs);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.10 });
    items.forEach(function (el, i) {
      el.setAttribute('data-reveal-index', String(i));
      obs.observe(el);
    });
  }

  /* Helper: build the inner HTML for a timeline item */
  function buildTlItemHTML(entry) {
    var descItems = entry.desc.map(function (d) { return '<li>' + d + '</li>'; }).join('');

    /* Project name row */
    var projectHtml = entry.project
      ? '<div class="he-tl-project"><span class="he-tl-project-icon">&#9670;</span>' + entry.project + '</div>'
      : '';

    /* Summary paragraph */
    var summaryHtml = entry.summary
      ? '<div class="he-tl-summary">' + entry.summary + '</div>'
      : '';

    /* Tech stack — one deduped, capped line of chip pills (was 4 separate
       lines per category; merging keeps the card scannable) */
    var chipsHtml = buildChips(
      [entry.be, entry.fe, entry.db, entry.cloud], 6, 'he-tl-chip'
    );
    var techHtml = chipsHtml ? '<div class="he-tl-tech">' + chipsHtml + '</div>' : '';

    return '<div class="he-tl-dot he-tl-dot--' + entry.color + '"></div>' +
      '<div class="he-tl-card">' +
        '<div class="he-tl-top">' +
          '<span class="he-tl-period">' + entry.period + '</span>' +
          '<span class="he-tl-company he-tl-company--' + entry.color + '">' + entry.company + '</span>' +
        '</div>' +
        '<div class="he-tl-role">' + entry.role + '</div>' +
        projectHtml +
        summaryHtml +
        techHtml +
        '<ul class="he-tl-desc">' + descItems + '</ul>' +
      '</div>';
  }

  /* ═══════════════════════════════════════════════════
     PORTFOLIO — replace the placeholder video gallery with
     real case-study cards built from work experience.
     A senior backend profile showing YouTube music videos
     as "portfolio" undermines the whole positioning.
     ═══════════════════════════════════════════════════ */
  function initProjects() {
    var portfolio = $('#portfolio');
    if (!portfolio) return;
    var jobs = jd().experience;
    if (!jobs || !jobs.length) return;

    /* Idempotent: drop any previously injected grid before re-adding */
    var already = portfolio.querySelector('.he-projects');
    if (already) already.parentNode.removeChild(already);

    /* Rewrite the filler intro paragraph ("...my favorite tracks...") */
    var paras = portfolio.querySelectorAll('p');
    var intro = Array.prototype.filter.call(paras, function (p) {
      return /portfolio|progress|tracks/i.test(p.textContent);
    })[0] || paras[0];
    if (intro) {
      intro.textContent = 'A selection of systems I have designed and shipped — architecture, stack and outcome for each.';
    }

    /* Hide the video gallery; keep it in the DOM in case selectors drift */
    var gallery = portfolio.querySelector('.portfolio');
    if (gallery) gallery.style.display = 'none';

    function buildCard(e) {
      var chipsHtml = buildChips([e.be, e.fe, e.db, e.clound], 6, 'he-tl-chip');
      return '<article class="he-project-card he-reveal">' +
        '<div class="he-project-top">' +
          '<span class="he-tl-period">' + e.date + '</span>' +
          '<span class="he-tl-company he-tl-company--' + (e.color || 'blue') + '">' + e.title + '</span>' +
        '</div>' +
        '<h3 class="he-project-name">' + (e.projectName || e.company) + '</h3>' +
        (e.desc ? '<p class="he-project-desc">' + e.desc + '</p>' : '') +
        (chipsHtml ? '<div class="he-tl-tech">' + chipsHtml + '</div>' : '') +
        '</article>';
    }

    var section = make('div', 'he-projects',
      '<div class="he-projects-grid">' + jobs.map(buildCard).join('') + '</div>'
    );

    if (gallery && gallery.parentNode) {
      gallery.parentNode.insertBefore(section, gallery.nextSibling);
    } else {
      portfolio.appendChild(section);
    }

    revealOnScroll(section.querySelectorAll('.he-project-card'), 'he-reveal--visible', 80);
  }

  /* ═══════════════════════════════════════════════════
     12b. LIVE WEBSITES — clickable cards for shipped
          personal products (screenshot · tech · URL).
          Injected into #portfolio, ABOVE the experience
          case-study cards, so live demos lead.
     ═══════════════════════════════════════════════════ */
  function initSites() {
    var portfolio = $('#portfolio');
    if (!portfolio) return;
    var sites = jd().sites;
    if (!sites || !sites.length) return;

    /* Idempotent: drop any previously injected block before re-adding */
    var already = portfolio.querySelector('.he-sites');
    if (already) already.parentNode.removeChild(already);

    function domain(url) {
      return String(url || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
    }

    function buildSiteCard(s) {
      var chips = (s.tech || []).map(function (t) {
        return '<span class="he-site-chip">' + t + '</span>';
      }).join('');
      return '<a class="he-site-card he-reveal" href="' + s.url + '" ' +
        'target="_blank" rel="noopener noreferrer">' +
        '<div class="he-site-thumb">' +
          '<img src="' + s.img + '" alt="' + s.name + ' screenshot" ' +
          'loading="lazy" width="1280" height="800">' +
        '</div>' +
        '<div class="he-site-body">' +
          '<div class="he-site-top">' +
            '<span class="he-site-name">' + s.name + '</span>' +
            '<span class="he-site-live"><span class="he-site-live-dot"></span>Live</span>' +
          '</div>' +
          (s.tagline ? '<p class="he-site-tagline">' + s.tagline + '</p>' : '') +
          (chips ? '<div class="he-site-tech">' + chips + '</div>' : '') +
          '<span class="he-site-url">' + domain(s.url) +
            '<span class="he-site-arrow">&#8599;</span></span>' +
        '</div>' +
      '</a>';
    }

    var block = make('div', 'he-sites',
      '<div class="he-sites-header">' +
        '<span class="he-sites-title">Live Websites</span>' +
        '<span class="he-sites-sub">Shipped personal products</span>' +
      '</div>' +
      '<div class="he-sites-grid">' + sites.map(buildSiteCard).join('') + '</div>'
    );

    /* Place above the experience case-study cards when present */
    var projects = portfolio.querySelector('.he-projects');
    if (projects && projects.parentNode) {
      projects.parentNode.insertBefore(block, projects);
    } else {
      portfolio.appendChild(block);
    }

    revealOnScroll(block.querySelectorAll('.he-site-card'), 'he-reveal--visible', 90);
  }

  /* ═══════════════════════════════════════════════════
     12c. PORTFOLIO TABS — split the section into two tabs:
          Experience (case-study cards) · Live Websites.
          Reuses the timeline tab styling. Runs AFTER
          initProjects + initSites so both blocks exist.
     ═══════════════════════════════════════════════════ */
  function initPortfolioTabs() {
    var portfolio = $('#portfolio');
    if (!portfolio) return;
    var projects = portfolio.querySelector('.he-projects');
    var sites    = portfolio.querySelector('.he-sites');
    /* Need at least one panel of content */
    if (!projects && !sites) return;

    /* Idempotent: unwrap any previous tab container first. Move its blocks
       back out so we can re-wrap the current (freshly rebuilt) ones. */
    var old = portfolio.querySelector('.he-pf-tabbed');
    if (old) old.parentNode.removeChild(old);

    /* The site block's own header duplicates the tab label — drop it */
    if (sites) {
      var sh = sites.querySelector('.he-sites-header');
      if (sh) sh.parentNode.removeChild(sh);
    }

    /* Anchor: insert the tab wrapper where the first block currently sits */
    var anchor = sites || projects;
    var wrapper = make('div', 'he-pf-tabbed');
    anchor.parentNode.insertBefore(wrapper, anchor);

    var tabBar = make('div', 'he-tl-tabbar');
    wrapper.appendChild(tabBar);

    /* Build a panel around an existing block; first added is active */
    function addPanel(tabName, label, icon, block, active) {
      if (!block) return;
      var btn = make('button', 'he-tl-tab' + (active ? ' he-tl-tab--active' : ''));
      btn.setAttribute('data-tab', tabName);
      btn.innerHTML = '<span class="he-tl-tab-icon">' + icon + '</span> ' + label;
      tabBar.appendChild(btn);

      var panel = make('div', 'he-tl-panel' + (active ? ' he-tl-panel--active' : ''));
      panel.setAttribute('data-panel', tabName);
      panel.appendChild(block);          /* moves the existing block in */
      wrapper.appendChild(panel);
    }

    /* Experience is the default (first) tab, Live Websites second */
    addPanel('exp',   'Experience',    '&#9674;', projects, true);
    addPanel('sites', 'Live Websites', '&#9675;', sites,    !projects);

    function activateTab(tabName) {
      tabBar.querySelectorAll('.he-tl-tab').forEach(function (b) {
        b.classList.toggle('he-tl-tab--active', b.getAttribute('data-tab') === tabName);
      });
      wrapper.querySelectorAll('.he-tl-panel').forEach(function (panel) {
        var on = panel.getAttribute('data-panel') === tabName;
        panel.classList.toggle('he-tl-panel--active', on);
        if (on) {
          /* Reveal any not-yet-shown cards in the panel we just opened */
          panel.querySelectorAll('.he-reveal:not(.he-reveal--visible)').forEach(function (el, i) {
            setTimeout(function () { el.classList.add('he-reveal--visible'); }, i * 80);
          });
        }
      });
    }

    tabBar.addEventListener('click', function (e) {
      var btn = e.target.closest('.he-tl-tab');
      if (btn) activateTab(btn.getAttribute('data-tab'));
    });
  }

  /* ═══════════════════════════════════════════════════
     13. CONTACT ME BUTTON — beside Download CV in About
         Clicking navigates to the Contact page
     ═══════════════════════════════════════════════════ */
  function initContactMeBtn() {
    var about = $('#about');
    if (!about) return;
    var cvBtn = about.querySelector('a[href*="cv-dev.pdf"]');
    if (!cvBtn) return;
    /* Downloading a PDF / viewing the CV are secondary actions —
       de-emphasise them so "contact me" reads as the one primary CTA */
    cvBtn.classList.add('he-btn-ghost');

    /* Mirror the exact DOM structure of the home "more about me" button */
    var btn = make('button',
      'he-contact-btn he-btn-primary button group cursor-pointer overflow-hidden inline-block leading-lh-1.4 rounded-30 ' +
      'text-ellipsis text-center align-middle select-none transition-all duration-250 ease-in-out uppercase ' +
      'no-underline relative z-10 py-16 pr-70 pl-35 text-fs-15 font-semibold text-white bg-transparent outline-0 ' +
      'before:absolute before:-z-10 before:left-0 before:right-0 before:top-0 before:bottom-0 ' +
      'before:translate-x-full hover:before:translate-x-0 before:transition before:duration-300 before:ease-out');
    btn.setAttribute('type', 'button');
    btn.innerHTML =
      '<span class="relative z-20 text-white">contact me</span>' +
      '<span class="absolute -right-px bottom-0 w-55 h-55 flex items-center justify-center rounded-full text-white text-fs-19 fa fa-arrow-right bg-accent"></span>';

    btn.addEventListener('click', goToContact);

    /* "View CV" — link to the JSON-driven online CV page */
    var cvLink = make('a',
      'he-view-cv he-btn-ghost button group cursor-pointer overflow-hidden inline-block leading-lh-1.4 rounded-30 ' +
      'text-ellipsis text-center align-middle select-none transition-all duration-250 ease-in-out uppercase ' +
      'no-underline relative z-10 py-16 pr-70 pl-35 text-fs-15 font-semibold text-white bg-transparent outline-0 ' +
      'before:absolute before:-z-10 before:left-0 before:right-0 before:top-0 before:bottom-0 ' +
      'before:translate-x-full hover:before:translate-x-0 before:transition before:duration-300 before:ease-out');
    cvLink.setAttribute('href', 'cv.html');
    cvLink.setAttribute('target', '_blank');
    cvLink.setAttribute('rel', 'noopener');
    cvLink.innerHTML =
      '<span class="relative z-20 text-white">view cv</span>' +
      '<span class="absolute -right-px bottom-0 w-55 h-55 flex items-center justify-center rounded-full text-white text-fs-19 fa fa-file-text-o bg-accent"></span>';

    /* "PM CV" — the Project Manager variant of the online CV */
    var cvPmLink = make('a',
      'he-view-cv he-btn-ghost button group cursor-pointer overflow-hidden inline-block leading-lh-1.4 rounded-30 ' +
      'text-ellipsis text-center align-middle select-none transition-all duration-250 ease-in-out uppercase ' +
      'no-underline relative z-10 py-16 pr-70 pl-35 text-fs-15 font-semibold text-white bg-transparent outline-0 ' +
      'before:absolute before:-z-10 before:left-0 before:right-0 before:top-0 before:bottom-0 ' +
      'before:translate-x-full hover:before:translate-x-0 before:transition before:duration-300 before:ease-out');
    cvPmLink.setAttribute('href', 'cv.html?role=pm');
    cvPmLink.setAttribute('target', '_blank');
    cvPmLink.setAttribute('rel', 'noopener');
    cvPmLink.innerHTML =
      '<span class="relative z-20 text-white">pm cv</span>' +
      '<span class="absolute -right-px bottom-0 w-55 h-55 flex items-center justify-center rounded-full text-white text-fs-19 fa fa-briefcase bg-accent"></span>';

    /* Wrap all action buttons in a flex row so they share one baseline */
    var row = make('div', 'he-btn-row');
    cvBtn.parentNode.insertBefore(row, cvBtn);
    row.appendChild(cvBtn);
    row.appendChild(cvLink);
    row.appendChild(cvPmLink);
    row.appendChild(btn);
  }

  /* ── About image layout ─────────────────────────────
     Large viewport  : photo sits LEFT of the info grid
     Narrow viewport : photo stacks above the info grid
     Threshold controlled by CSS (.he-about-imgrow breakpoint)
  ─────────────────────────────────────────────────── */
  function initAboutImageLayout() {
    var about = $('#about');
    if (!about) return;

    var leftCol = about.querySelector('.xl\\:basis-1\\/2');
    if (!leftCol) return;

    var img = leftCol.querySelector('img');
    var infoGrid = leftCol.querySelector('.flex.justify-between');
    if (!img || !infoGrid) return;

    /* Remove Tailwind sizing / centering classes — CSS will handle it */
    ['w-230', 'h-230', 'mb-25', 'mx-auto', 'rounded-full',
     'border-4', 'border-solid', 'border-black-3', 'hidden', 'xs:block']
      .forEach(function (cls) { img.classList.remove(cls); });

    /* Wrap image + infoGrid in a single flex container */
    var wrapper = make('div', 'he-about-imgrow');
    infoGrid.parentNode.insertBefore(wrapper, infoGrid);
    wrapper.appendChild(img);
    wrapper.appendChild(infoGrid);
  }

  /* ── Hobbies section ─────────────────────────────────
     Injected after the .he-tl-tabbed block at the bottom
     of the About left column.
  ─────────────────────────────────────────────────── */
  function initHobbies() {
    var tl = document.querySelector('.he-tl-tabbed');
    if (!tl) return;

    var hobbies = jd().hobbies;
    if (!hobbies || !hobbies.length) return;

    var cards = hobbies.map(function (h) {
      return (
        '<div class="he-hobby-card he-reveal">' +
          '<span class="he-hobby-icon">' + h.icon + '</span>' +
          '<span class="he-hobby-label">' + h.label + '</span>' +
          '<span class="he-hobby-desc">' + h.desc + '</span>' +
        '</div>'
      );
    }).join('');

    var section = make('div', 'he-hobbies');
    section.innerHTML =
      '<div class="he-hobbies-header">' +
        '<span class="he-hobbies-title">Hobbies &amp; Interests</span>' +
      '</div>' +
      '<div class="he-hobbies-grid">' + cards + '</div>';

    tl.parentNode.insertBefore(section, tl.nextSibling);

    revealOnScroll(section.querySelectorAll('.he-hobby-card'), 'he-reveal--visible', 90);
  }

  /* ── boot ─────────────────────────────────────────── */
  function boot() {
    /* Load portfolio.json once, then run all inits */
    fetch('assets/data/portfolio.json')
      .then(function (res) { return res.json(); })
      .then(function (data) { window.__portfolioJSON = data; bootInits(); })
      .catch(function () { bootInits(); });
  }

  function bootInits() {
    initTypewriter();
    initAvailableBadge();
    initCodeCard();
    initTechStack();
    var oldParaTexts = initHomeLayout();
    initAboutBio(oldParaTexts);
    initAboutDividers();
    initTitleSplit();
    initTextMouseFX();
    initAboutInfoFX();
    initSectionTitleWords();
    initAboutImageLayout();
    initContactMeBtn();
    initContactNeon();
    initWorkTimeline();
    initProjects();
    initSites();
    initPortfolioTabs();
    initHobbies();
    initFooter();
  }

  /* ═══════════════════════════════════════════════════
     Contact neon hover — tag each "via" item
     ═══════════════════════════════════════════════════ */
  function initContactNeon() {
    var heading = Array.from(document.querySelectorAll('#contact h3'))
      .find(function (h) { return h.textContent.includes('Contact to me'); });
    if (!heading) return;
    var el = heading.nextElementSibling;
    while (el && el.tagName !== 'UL') {
      el.classList.add('he-contact-item');
      el = el.nextElementSibling;
    }
  }

  /* ═══════════════════════════════════════════════════
     14. FOOTER — injected into every page (incl. #home)
         Contains: name, tagline, contact info, socials,
         copyright line
     ═══════════════════════════════════════════════════ */
  function initFooter() {
    var pages = document.querySelectorAll('.page');
    if (!pages.length) return;

    var _jd  = jd();
    var _jft = _jd.footer;
    if (!_jft) return;
    var _ftName  = _jft.name      || '';
    var _ftTag   = _jft.tagline   || '';
    var _ftEmail = _jft.email     || '';
    var _ftPhone = _jft.phone     || '';
    var _ftCopy  = _jft.copyright || '';

    var socials = (_jd.socialLinks || []).map(function (s) {
      var raw = s.icon.replace('fa fa-', '');
      var label = raw.charAt(0).toUpperCase() + raw.slice(1);
      return { href: s.link, icon: s.icon, label: label };
    });

    var socialHtml = socials.map(function (s) {
      return '<a href="' + s.href + '" target="_blank" rel="noopener noreferrer" ' +
             'class="he-ft-social" aria-label="' + s.label + '">' +
             '<i class="' + s.icon + '"></i></a>';
    }).join('');

    var _ftPhoneTel = _ftPhone.replace(/[^+\d]/g, '');
    var html =
      '<div class="he-ft-inner">' +
        '<div class="he-ft-left">' +
          '<span class="he-ft-name">' + _ftName + '</span>' +
          '<span class="he-ft-tagline">' + _ftTag + '</span>' +
        '</div>' +
        '<div class="he-ft-mid">' +
          '<a href="mailto:' + _ftEmail + '" class="he-ft-link">' +
            '<i class="fa fa-envelope-o"></i>' + _ftEmail + '</a>' +
          '<a href="tel:' + _ftPhoneTel + '" class="he-ft-link">' +
            '<i class="fa fa-phone"></i>' + _ftPhone + '</a>' +
        '</div>' +
        '<div class="he-ft-right">' +
          '<div class="he-ft-socials">' + socialHtml + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="he-ft-bottom">' +
        '<span>&copy; ' + _ftCopy + '</span>' +
      '</div>';

    pages.forEach(function (page) {
      /* Remove any previously injected footer (idempotent) */
      var old = page.querySelector('.he-footer');
      if (old) old.parentNode.removeChild(old);

      /* Injected into EVERY page, including #home. On mobile the hero column
         must keep flex-shrink:0 (see blue.css) so this footer sits BELOW the
         full hero instead of overlapping it. */
      var footer = make('footer', 'he-footer', html);
      page.appendChild(footer);
    });
  }

  /* Wait for React to finish mounting (hydration = ~800ms) */
  if (document.readyState === 'complete') {
    setTimeout(boot, 900);
  } else {
    window.addEventListener('load', function () { setTimeout(boot, 900); });
  }
})();
