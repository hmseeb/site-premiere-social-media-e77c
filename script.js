/* Premiere Social Media — Mesa, AZ
   Progressive enhancement only: the page and the form work without JS. */
(function () {
  'use strict';

  var FORM_ENDPOINT = 'https://vision.leadrai.com/api/forms/a03e7f69596678d1af7954e2847d0dfc';

  /* ---------- Current year in footer ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Hidden _page field = current URL ---------- */
  var pageField = document.getElementById('pageField');
  if (pageField) pageField.value = window.location.href;

  /* ---------- Header shadow on scroll ---------- */
  var header = document.getElementById('siteHeader');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 8) header.classList.add('is-scrolled');
      else header.classList.remove('is-scrolled');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Subtle reveal on scroll (respects reduced motion) ---------- */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var targets = document.querySelectorAll('.service-feature, .service-row, .steps li, .split-aside, .inline-cta, .form-card');
    if (targets.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add('reveal');
        io.observe(el);
      });
    }
  }

  /* ---------- Form handling ---------- */
  var form = document.getElementById('quoteForm');
  var statusBox = document.getElementById('formStatus');

  function showStatus(title, detail, isError) {
    if (!statusBox) return;
    statusBox.hidden = false;
    statusBox.classList.toggle('is-error', !!isError);
    var strong = statusBox.querySelector('strong');
    var span = statusBox.querySelector('span');
    if (strong) strong.textContent = title;
    if (span) span.textContent = detail;
  }

  function clearErrors() {
    if (!form) return;
    Array.prototype.forEach.call(form.querySelectorAll('.field-error'), function (el) {
      el.parentNode.removeChild(el);
    });
    Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid="true"]'), function (el) {
      el.removeAttribute('aria-invalid');
    });
  }

  function addError(field, message) {
    field.setAttribute('aria-invalid', 'true');
    var msg = document.createElement('span');
    msg.className = 'field-error';
    msg.textContent = message;
    field.parentNode.appendChild(msg);
  }

  function validate() {
    clearErrors();
    var firstBad = null;
    var required = [
      { id: 'name', label: 'Please enter your name.' },
      { id: 'business', label: 'Please enter your business name.' },
      { id: 'phone', label: 'Please enter a phone number we can reach you on.' },
      { id: 'email', label: 'Please enter your email address.' }
    ];

    required.forEach(function (item) {
      var field = document.getElementById(item.id);
      if (!field) return;
      var value = field.value.trim();
      if (!value) {
        addError(field, item.label);
        if (!firstBad) firstBad = field;
        return;
      }
      if (item.id === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        addError(field, 'Please check this email address.');
        if (!firstBad) firstBad = field;
      }
      if (item.id === 'phone' && value.replace(/[^0-9]/g, '').length < 7) {
        addError(field, 'Please enter a phone number with at least 7 digits.');
        if (!firstBad) firstBad = field;
      }
    });

    if (firstBad) {
      firstBad.focus();
      return false;
    }
    return true;
  }

  if (form) {
    // With JS available we show our own inline messages; without JS the browser's
    // native required-field validation stays in effect.
    form.noValidate = true;

    form.addEventListener('submit', function (event) {
      if (pageField) pageField.value = window.location.href;

      if (!validate()) {
        event.preventDefault();
        return;
      }

      // No fetch support: let the browser post the form normally.
      if (typeof window.fetch !== 'function' || typeof FormData !== 'function') return;

      event.preventDefault();

      var submitBtn = form.querySelector('button[type="submit"]');
      var originalLabel = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
      }

      var payload = {};
      new FormData(form).forEach(function (value, key) {
        payload[key] = typeof value === 'string' ? value : String(value);
      });
      payload._page = window.location.href;

      window.fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (response) {
          if (!response.ok) throw new Error('Request failed with status ' + response.status);
          return response.json().catch(function () { return { ok: true }; });
        })
        .then(function (data) {
          if (data && data.ok === false) throw new Error('Submission rejected');
          form.reset();
          if (pageField) pageField.value = window.location.href;
          clearErrors();
          showStatus(
            'Thanks, your message was sent.',
            'We have your request and will be in touch shortly about your walkthrough call.',
            false
          );
          if (statusBox && typeof statusBox.scrollIntoView === 'function') {
            statusBox.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          }
          if (statusBox) statusBox.setAttribute('tabindex', '-1');
          if (statusBox && statusBox.focus) statusBox.focus();
        })
        .catch(function () {
          // Fall back to a normal, non-JavaScript form post.
          showStatus('Sending your request…', 'One moment while we submit your details.', false);
          form.submit();
        })
        .then(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
          }
        });
    });
  }

  /* ---------- Confirmation after a plain HTML submission ---------- */
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get('submitted') === '1') {
      showStatus(
        'Thanks, your message was sent.',
        'We have your request and will be in touch shortly about your walkthrough call.',
        false
      );
      if (statusBox) {
        statusBox.setAttribute('tabindex', '-1');
        statusBox.focus();
        statusBox.scrollIntoView({ behavior: 'auto', block: 'center' });
      }
    }
  } catch (err) {
    /* URLSearchParams unsupported — confirmation is non-critical. */
  }
})();
