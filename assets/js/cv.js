/**
 * cv.js — renders the online CV page entirely from assets/data/portfolio.json.
 * Update the JSON, refresh the page, done. No build step.
 */
(function () {
  'use strict';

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

  /* ── renderers ───────────────────────────────────── */
  function renderHeader(data) {
    var home = data.home || {};
    var cv = data.cv || {};
    var footer = data.footer || {};
    var name = footer.name || home.name || '';
    var title = cv.title || home.role || '';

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

  function renderSummary(data) {
    var cv = data.cv || {};
    var html = '';
    if (cv.summary) html += '<p class="cv-summary">' + esc(cv.summary) + '</p>';
    if (cv.highlights && cv.highlights.length) {
      html += '<ul class="cv-highlights">' + cv.highlights.map(function (h) {
        return '<li>' + esc(h) + '</li>';
      }).join('') + '</ul>';
    }
    return section('Summary', html);
  }

  function renderSkills(data) {
    var cats = data.homeTechStack || [];
    if (!cats.length) return '';
    var rows = cats.map(function (cat) {
      var pills = (cat.techs || []).map(function (t) {
        return '<span class="cv-pill' + (t.primary ? ' cv-pill--primary' : '') + '">' + esc(t.name) + '</span>';
      }).join('');
      return '<div class="cv-skill-row">' +
        '<span class="cv-skill-label">' + esc(cat.label || '') + '</span>' +
        '<span class="cv-skill-pills">' + pills + '</span>' +
        '</div>';
    }).join('');
    return section('Core Skills', rows);
  }

  function renderExperience(data) {
    var jobs = data.experience || [];
    if (!jobs.length) return '';
    var items = jobs.map(function (e) {
      var tech = ['be', 'fe', 'db', 'clound'].map(function (key) {
        return chips(e[key]);
      }).filter(Boolean).map(function (line) {
        return '<div class="cv-tech-line">' + line + '</div>';
      }).join('');

      var points = (e.points || []).map(function (p) {
        return '<li>' + esc(p) + '</li>';
      }).join('');

      return '<article class="cv-job">' +
        '<div class="cv-job-head">' +
          '<span class="cv-job-company">' + esc(e.title) + '</span>' +
          '<span class="cv-job-date">' + esc(e.date) + '</span>' +
        '</div>' +
        '<div class="cv-job-role">' + esc(e.company) +
          (e.projectName ? ' — <em>' + esc(e.projectName) + '</em>' : '') +
        '</div>' +
        (e.desc ? '<p class="cv-job-desc">' + esc(e.desc) + '</p>' : '') +
        (points ? '<ul class="cv-job-points">' + points + '</ul>' : '') +
        (tech ? '<div class="cv-job-tech">' + tech + '</div>' : '') +
        '</article>';
    }).join('');
    return section('Work Experience', items);
  }

  function renderEducation(data) {
    var edu = data.education || [];
    if (!edu.length) return '';
    var items = edu.map(function (e) {
      return '<article class="cv-edu">' +
        '<div class="cv-job-head">' +
          '<span class="cv-job-company">' + esc(e.title) + '</span>' +
          '<span class="cv-job-date">' + esc(e.date) + '</span>' +
        '</div>' +
        '<div class="cv-job-role">' + esc(e.unv || '') + '</div>' +
        '</article>';
    }).join('');
    return section('Education', items);
  }

  function renderExtras(data) {
    var langs = personalValue(data, 'Languages');
    var hobbies = (data.hobbies || []).map(function (h) { return h.label; }).filter(Boolean);
    var rows = '';
    if (langs) {
      rows += '<div class="cv-extra-row"><span class="cv-skill-label">Languages</span><span>' + esc(langs) + '</span></div>';
    }
    if (hobbies.length) {
      rows += '<div class="cv-extra-row"><span class="cv-skill-label">Interests</span><span>' + esc(hobbies.join(' · ')) + '</span></div>';
    }
    return section('Additional', rows);
  }

  /* ── boot ────────────────────────────────────────── */
  function render(data) {
    var root = document.getElementById('cv');
    root.innerHTML =
      renderHeader(data) +
      renderSummary(data) +
      renderSkills(data) +
      renderExperience(data) +
      renderEducation(data) +
      renderExtras(data);
    root.setAttribute('aria-busy', 'false');

    var name = (data.footer && data.footer.name) || (data.home && data.home.name);
    if (name) document.title = 'CV — ' + name;
  }

  function fail() {
    var root = document.getElementById('cv');
    root.innerHTML = '<p class="cv-loading">Could not load assets/data/portfolio.json — ' +
      'serve the site over HTTP (e.g. <code>npm start</code>) and reload.</p>';
    root.setAttribute('aria-busy', 'false');
  }

  document.getElementById('btn-print').addEventListener('click', function () {
    window.print();
  });

  fetch('assets/data/portfolio.json')
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(render)
    .catch(fail);
})();
