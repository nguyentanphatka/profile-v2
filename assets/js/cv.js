/**
 * cv.js — renders the online CV page entirely from assets/data/portfolio.json.
 * Two variants share one page:
 *   cv.html            → Developer CV   (data.cv + shared sections)
 *   cv.html?role=pm    → Project Manager CV (data.cvPm)
 * Each variant is bilingual (EN default, VI). Vietnamese overrides live under
 * data.i18n.vi (parallel to the English arrays, matched by index); any missing
 * VI value falls back to English. Tech keywords / proper nouns stay English in
 * both languages. No build step — edit the JSON and refresh.
 */
(function () {
  'use strict';

  /* PM variant when ?role=pm (or ?cv=pm) is present */
  var IS_PM = /[?&](?:role|cv)=pm(?:&|$)/i.test(location.search || '');

  /* Current language (persisted). 'en' default. */
  function readLang() {
    try { return localStorage.getItem('cvLang') === 'vi' ? 'vi' : 'en'; }
    catch (e) { return 'en'; }
  }
  var L = readLang();
  var DATA = null;

  /* Section titles + UI labels per language */
  var STR = {
    en: {
      objective: 'Objective', summary: 'Summary', coreSkills: 'Core Skills',
      workExp: 'Work Experience', education: 'Education', certs: 'Certifications',
      competencies: 'Core Competencies', softSkills: 'Soft Skills', experience: 'Experience',
      additional: 'Additional', languages: 'Languages', interests: 'Interests',
      langBtn: 'Tiếng Việt'
    },
    vi: {
      objective: 'Mục tiêu nghề nghiệp', summary: 'Tóm tắt', coreSkills: 'Kỹ năng chính',
      workExp: 'Kinh nghiệm làm việc', education: 'Học vấn', certs: 'Chứng chỉ',
      competencies: 'Năng lực chính', softSkills: 'Kỹ năng mềm', experience: 'Kinh nghiệm',
      additional: 'Thông tin thêm', languages: 'Ngôn ngữ', interests: 'Sở thích',
      langBtn: 'English'
    }
  };
  function T(key) { return (STR[L] && STR[L][key]) || STR.en[key] || key; }

  /* Vietnamese overrides root (null unless VI is active) */
  function VI() { return (L === 'vi' && DATA && DATA.i18n && DATA.i18n.vi) ? DATA.i18n.vi : null; }

  /* Localise a few date tokens for VI; keep month/year as-is */
  function locDate(s) {
    if (L !== 'vi' || !s) return s || '';
    return String(s)
      .replace(/\bNow\b/g, 'Hiện tại')
      .replace(/In progress/gi, 'Đang học')
      .replace(/Planned/gi, 'Dự kiến');
  }

  /* ── helpers ─────────────────────────────────────── */
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isMeaningful(raw) {
    return raw && raw.trim() && raw.trim().toLowerCase() !== 'none';
  }

  /* Split a comma-separated tech string into chip spans */
  function chips(raw) {
    if (!isMeaningful(raw)) return '';
    return raw.split(/[,，]/).map(function (t) {
      var s = t.trim();
      return s ? '<span class="cv-chip">' + esc(s) + '</span>' : '';
    }).join('');
  }

  function section(title, bodyHtml) {
    if (!bodyHtml) return '';
    return '<section class="cv-section">' +
      '<h2 class="cv-section-title">' + esc(title) + '</h2>' +
      bodyHtml +
      '</section>';
  }

  /* A label + pill-cloud row (reused by skills & competencies) */
  function skillRow(label, items) {
    var pills = (items || []).map(function (t) {
      var name = typeof t === 'string' ? t : t.name;
      var isPrimary = typeof t === 'object' && t.primary;
      return '<span class="cv-pill' + (isPrimary ? ' cv-pill--primary' : '') + '">' + esc(name) + '</span>';
    }).join('');
    return '<div class="cv-skill-row">' +
      '<span class="cv-skill-label">' + esc(label || '') + '</span>' +
      '<span class="cv-skill-pills">' + pills + '</span>' +
      '</div>';
  }

  /* Look up a personalInfo value by its label (e.g. "Languages") */
  function personalValue(data, type) {
    var groups = data.personalInfo || [];
    for (var i = 0; i < groups.length; i++) {
      var rows = groups[i].data || [];
      for (var j = 0; j < rows.length; j++) {
        if (rows[j].type === type) return rows[j].value;
      }
    }
    return '';
  }

  /* Company/date + role + points block (jobs, certs, education) */
  function entry(headline, meta, sub, points) {
    var lis = (points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
    return '<article class="cv-job">' +
      '<div class="cv-job-head">' +
        '<span class="cv-job-company">' + esc(headline) + '</span>' +
        '<span class="cv-job-date">' + esc(meta) + '</span>' +
      '</div>' +
      (sub ? '<div class="cv-job-role">' + sub + '</div>' : '') +
      (lis ? '<ul class="cv-job-points">' + lis + '</ul>' : '') +
      '</article>';
  }

  /* Pick VI element at index i from a parallel array, else null */
  function at(arr, i) { return (arr && arr[i]) ? arr[i] : null; }

  /* ── shared renderers ────────────────────────────── */
  function renderHeader(data, title) {
    var home = data.home || {};
    var footer = data.footer || {};
    var name = footer.name || home.name || '';

    var contacts = [];
    if (footer.email)  contacts.push('<a class="cv-contact" href="mailto:' + esc(footer.email) + '">' + esc(footer.email) + '</a>');
    if (footer.phone)  contacts.push('<a class="cv-contact" href="tel:' + esc(footer.phone.replace(/[^+\d]/g, '')) + '">' + esc(footer.phone) + '</a>');
    if (home.location) contacts.push('<span class="cv-contact">' + esc(home.location) + '</span>');
    (data.socialLinks || []).forEach(function (s) {
      if (!s.link) return;
      var label = s.link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
      contacts.push('<a class="cv-contact" href="' + esc(s.link) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a>');
    });

    return '<header class="cv-header">' +
      '<h1 class="cv-name">' + esc(name) + '</h1>' +
      '<p class="cv-role">' + esc(title) + '</p>' +
      '<div class="cv-contacts">' + contacts.join('<span class="cv-dot" aria-hidden="true">·</span>') + '</div>' +
      '</header>';
  }

  /* summary + highlights, with a VI-override object */
  function renderSummary(enObj, viObj) {
    enObj = enObj || {};
    var summary = (viObj && viObj.summary) || enObj.summary;
    var highlights = (viObj && viObj.highlights) || enObj.highlights || [];
    var html = '';
    if (summary) html += '<p class="cv-summary">' + esc(summary) + '</p>';
    if (highlights.length) {
      html += '<ul class="cv-highlights">' + highlights.map(function (h) {
        return '<li>' + esc(h) + '</li>';
      }).join('') + '</ul>';
    }
    return section(T('summary'), html);
  }

  function renderEducationList(list, viList) {
    var edu = list || [];
    if (!edu.length) return '';
    var items = edu.map(function (e, i) {
      var v = at(viList, i);
      var unv = (v && v.unv) || e.unv || '';
      var title = (v && v.title) || e.title;
      return entry(title, locDate(e.date), esc(unv), null);
    }).join('');
    return section(T('education'), items);
  }

  function renderExtras(data, langValue) {
    var langs = langValue || personalValue(data, 'Languages');
    var hobbies = (data.hobbies || []).map(function (h) { return h.label; }).filter(Boolean);
    var rows = '';
    if (langs) {
      rows += '<div class="cv-extra-row"><span class="cv-skill-label">' + esc(T('languages')) + '</span><span>' + esc(langs) + '</span></div>';
    }
    if (hobbies.length) {
      rows += '<div class="cv-extra-row"><span class="cv-skill-label">' + esc(T('interests')) + '</span><span>' + esc(hobbies.join(' · ')) + '</span></div>';
    }
    return section(T('additional'), rows);
  }

  /* ── developer-CV renderers ──────────────────────── */
  function renderSkills(data) {
    var cats = data.homeTechStack || [];
    if (!cats.length) return '';
    var viLabels = (VI() && VI().homeTechStack) || null;
    var rows = cats.map(function (cat, i) {
      return skillRow((viLabels && viLabels[i]) || cat.label, cat.techs);
    }).join('');
    return section(T('coreSkills'), rows);
  }

  function renderExperience(data) {
    var jobs = data.experience || [];
    if (!jobs.length) return '';
    var viJobs = (VI() && VI().experience) || null;
    var items = jobs.map(function (e, i) {
      var v = at(viJobs, i);
      var desc = (v && v.desc) || e.desc;
      var points = (v && v.points) || e.points || [];

      var tech = ['be', 'fe', 'db', 'clound'].map(function (key) {
        return chips(e[key]);
      }).filter(Boolean).map(function (line) {
        return '<div class="cv-tech-line">' + line + '</div>';
      }).join('');

      var lis = points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
      var sub = esc(e.company) + (e.projectName ? ' — <em>' + esc(e.projectName) + '</em>' : '');

      return '<article class="cv-job">' +
        '<div class="cv-job-head">' +
          '<span class="cv-job-company">' + esc(e.title) + '</span>' +
          '<span class="cv-job-date">' + esc(locDate(e.date)) + '</span>' +
        '</div>' +
        '<div class="cv-job-role">' + sub + '</div>' +
        (desc ? '<p class="cv-job-desc">' + esc(desc) + '</p>' : '') +
        (lis ? '<ul class="cv-job-points">' + lis + '</ul>' : '') +
        (tech ? '<div class="cv-job-tech">' + tech + '</div>' : '') +
        '</article>';
    }).join('');
    return section(T('workExp'), items);
  }

  /* ── project-manager-CV renderers ────────────────── */
  function renderObjective(pm, viPm) {
    var obj = (viPm && viPm.objective) || pm.objective;
    if (!obj) return '';
    return section(T('objective'), '<p class="cv-summary">' + esc(obj) + '</p>');
  }

  function renderCompetencies(pm, viPm) {
    var cats = pm.competencies || [];
    if (!cats.length) return '';
    var viLabels = (viPm && viPm.competencyLabels) || null;
    var rows = cats.map(function (cat, i) {
      return skillRow((viLabels && viLabels[i]) || cat.label, cat.items);
    }).join('');
    return section(T('competencies'), rows);
  }

  function renderSoftSkills(pm, viPm) {
    var skills = (viPm && viPm.softSkills) || pm.softSkills || [];
    if (!skills.length) return '';
    var pills = skills.map(function (s) {
      return '<span class="cv-pill">' + esc(s) + '</span>';
    }).join('');
    return section(T('softSkills'), '<div class="cv-skill-pills">' + pills + '</div>');
  }

  function renderPmExperience(pm, viPm) {
    var jobs = pm.experience || [];
    if (!jobs.length) return '';
    var viJobs = (viPm && viPm.experience) || null;
    var items = jobs.map(function (e, i) {
      var v = at(viJobs, i);
      var role = (v && v.role) || e.role;
      var points = (v && v.points) || e.points;
      return entry(e.title, locDate(e.date), role ? esc(role) : '', points);
    }).join('');
    return section(T('experience'), items);
  }

  function renderCerts(pm) {
    var certs = pm.certs || [];
    if (!certs.length) return '';
    var items = certs.map(function (c) {
      return entry(c.title, locDate(c.date), esc(c.unv || ''), null);
    }).join('');
    return section(T('certs'), items);
  }

  /* ── boot / render ───────────────────────────────── */
  function updateToggle() {
    var t = document.getElementById('btn-cv-toggle');
    if (t) {
      if (IS_PM) { t.textContent = '← Developer CV'; t.setAttribute('href', 'cv.html'); }
      else { t.textContent = 'PM CV →'; t.setAttribute('href', 'cv.html?role=pm'); }
    }
    var lang = document.getElementById('btn-lang');
    if (lang) lang.textContent = T('langBtn');
  }

  function draw() {
    var data = DATA;
    var root = document.getElementById('cv');
    if (!root) return;
    var name = (data.footer && data.footer.name) || (data.home && data.home.name) || '';

    if (IS_PM && data.cvPm) {
      var pm = data.cvPm;
      var viPm = (VI() && VI().cvPm) || null;
      root.innerHTML =
        renderHeader(data, (viPm && viPm.title) || pm.title) +
        renderObjective(pm, viPm) +
        renderSummary(pm, viPm) +
        renderCompetencies(pm, viPm) +
        renderSoftSkills(pm, viPm) +
        renderPmExperience(pm, viPm) +
        renderCerts(pm) +
        renderEducationList(pm.education, viPm && viPm.education) +
        renderExtras(data, (viPm && viPm.languages) || pm.languages);
      if (name) document.title = 'CV — ' + name + ' · Project Manager';
    } else {
      var cv = data.cv || {};
      var viCv = (VI() && VI().cv) || null;
      var devLang = L === 'vi' ? 'Tiếng Việt, Tiếng Anh' : '';
      root.innerHTML =
        renderHeader(data, (viCv && viCv.title) || cv.title || (data.home && data.home.role)) +
        renderSummary(cv, viCv) +
        renderSkills(data) +
        renderExperience(data) +
        renderEducationList(data.education, VI() && VI().education) +
        renderExtras(data, devLang);
      if (name) document.title = 'CV — ' + name;
    }

    root.setAttribute('aria-busy', 'false');
    updateToggle();
  }

  function fail() {
    var root = document.getElementById('cv');
    if (!root) return;
    root.innerHTML = '<p class="cv-loading">Could not load assets/data/portfolio.json — ' +
      'serve the site over HTTP (e.g. <code>npm start</code>) and reload.</p>';
    root.setAttribute('aria-busy', 'false');
    updateToggle();
  }

  var printBtn = document.getElementById('btn-print');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  var langBtn = document.getElementById('btn-lang');
  if (langBtn) langBtn.addEventListener('click', function () {
    L = L === 'vi' ? 'en' : 'vi';
    try { localStorage.setItem('cvLang', L); } catch (e) {}
    if (DATA) draw();
  });

  fetch('assets/data/portfolio.json')
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (data) { DATA = data; draw(); })
    .catch(fail);
})();
