/* ==========================================================================
   Sou. S.M. Lohia Junior College — front-end behaviour
   No dependencies. Everything degrades gracefully without JavaScript.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var data = window.SITE_DATA || {};
  var site = data.site || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  /* ---------------------------------------------------------------- *
   * Toast
   * ---------------------------------------------------------------- */
  var toastEl = null;
  var toastTimer = null;
  function toast(message) {
    if (!toastEl) {
      toastEl = doc.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      doc.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-shown'); }, 2600);
  }

  /* ---------------------------------------------------------------- *
   * 1. Menu drawer
   * ---------------------------------------------------------------- */
  (function drawer() {
    var panel = $('#drawer');
    var openBtn = $('[data-menu-open]');
    if (!panel || !openBtn) return;

    var closers = $$('[data-menu-close]', panel);
    var lastFocus = null;
    var closeTimer = null;

    function focusables() {
      return $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', panel)
        .filter(function (el) { return el.offsetParent !== null; });
    }

    function open() {
      clearTimeout(closeTimer);
      lastFocus = doc.activeElement;
      panel.hidden = false;
      doc.documentElement.style.overflow = 'hidden';
      openBtn.setAttribute('aria-expanded', 'true');
      // Force a style flush, then add the class so the panel is never left off-screen
      // if requestAnimationFrame is throttled (background tab, reduced motion, etc.).
      void panel.offsetWidth;
      panel.classList.add('is-open');
      var first = focusables()[0];
      if (first) setTimeout(function () { first.focus(); }, 120);
    }

    function close() {
      panel.classList.remove('is-open');
      openBtn.setAttribute('aria-expanded', 'false');
      doc.documentElement.style.overflow = '';
      closeTimer = setTimeout(function () { panel.hidden = true; }, reduceMotion ? 0 : 420);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
      openBtn.focus();
    }

    openBtn.addEventListener('click', function () {
      if (openBtn.getAttribute('aria-expanded') === 'true') close(); else open();
    });
    closers.forEach(function (btn) { btn.addEventListener('click', close); });

    panel.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (event.key !== 'Tab') return;
      var items = focusables();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
    });
  })();

  /* ---------------------------------------------------------------- *
   * 2. Header state + reading progress
   * ---------------------------------------------------------------- */
  (function header() {
    var head = $('.site-head');
    if (!head) return;
    var overlay = head.classList.contains('site-head--over');
    var bar = $('[data-progress]');

    function onScroll() {
      var y = window.pageYOffset || doc.documentElement.scrollTop;
      if (overlay) head.classList.toggle('is-stuck', y > 48);
      if (bar) {
        var max = doc.documentElement.scrollHeight - window.innerHeight;
        var pct = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
        bar.style.width = pct.toFixed(2) + '%';
      }
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  })();

  /* ---------------------------------------------------------------- *
   * 2b. Floating WhatsApp: reveal once the reader has left the cover
   * ---------------------------------------------------------------- */
  (function floatingAction() {
    var stack = $('.float-stack');
    if (!stack) return;
    var update = function () {
      stack.classList.toggle('is-visible', (window.pageYOffset || doc.documentElement.scrollTop) > 260);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
  })();

  /* ---------------------------------------------------------------- *
   * 3. Site search (client-side, index generated at build time)
   * ---------------------------------------------------------------- */
  (function search() {
    var dialog = $('#site-search');
    var input = $('#search-input');
    var list = $('[data-search-results]');
    var hint = $('[data-search-hint]');
    if (!dialog || !input || !list) return;

    var index = window.SEARCH_INDEX ? window.SEARCH_INDEX.slice() : null;
    var indexLoading = false;
    var indexQueue = null;
    var openers = $$('[data-search-open]');

    /* The search index is ~60 KB, so it is fetched on first use instead of on load. */
    function ensureIndex(done) {
      if (index) { done(); return; }
      if (indexLoading) { indexQueue = done; return; }
      indexLoading = true;
      indexQueue = done;
      var script = doc.createElement('script');
      script.src = 'assets/js/search-index.js';
      script.onload = function () {
        index = window.SEARCH_INDEX || [];
        indexLoading = false;
        var queued = indexQueue; indexQueue = null;
        if (queued) queued();
      };
      script.onerror = function () {
        index = [];
        indexLoading = false;
        var queued = indexQueue; indexQueue = null;
        if (queued) queued();
      };
      doc.head.appendChild(script);
    }

    function esc(str) {
      return String(str).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    function snippet(text, query) {
      var lower = text.toLowerCase();
      var pos = lower.indexOf(query);
      if (pos < 0) return esc(text.slice(0, 130)) + '…';
      var start = Math.max(0, pos - 55);
      var end = Math.min(text.length, pos + query.length + 90);
      return (start > 0 ? '…' : '') + esc(text.slice(start, end)) + (end < text.length ? '…' : '');
    }

    function highlight(html, query) {
      if (!query) return html;
      var safe = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return html.replace(new RegExp('(' + safe + ')', 'gi'), '<mark>$1</mark>');
    }

    function render(raw) {
      if (!index) { hint.textContent = 'Loading the index…'; return; }
      var query = raw.trim().toLowerCase();
      var matches;

      if (!query) {
        matches = index.filter(function (p) {
          return ['index.html', 'admissions.html', 'notices.html', 'results.html', 'contact.html'].indexOf(p.url) > -1;
        });
        hint.textContent = 'Popular pages. Search ' + index.length + ' pages — try “cut-off”, “hockey”, “MCVC”.';
      } else {
        var terms = query.split(/\s+/).filter(Boolean);
        matches = index
          .map(function (page) {
            var score = 0;
            var title = page.title.toLowerCase();
            terms.forEach(function (t) {
              if (title.indexOf(t) > -1) score += 30;
              if (page.headings.join(' ').toLowerCase().indexOf(t) > -1) score += 12;
              if (page.search.indexOf(t) > -1) score += 4;
            });
            return { page: page, score: score };
          })
          .filter(function (r) { return r.score > 0; })
          .sort(function (a, b) { return b.score - a.score; })
          .slice(0, 8)
          .map(function (r) { return r.page; });
        hint.textContent = matches.length
          ? matches.length + ' result' + (matches.length === 1 ? '' : 's') + ' for “' + raw.trim() + '”'
          : 'No matches for “' + raw.trim() + '”.';
      }

      if (!matches.length) {
        list.innerHTML = '<li class="search__empty">Nothing matched. Try a broader word, or call the office on ' +
          esc(site.phone || '') + '.</li>';
        return;
      }

      list.innerHTML = matches.map(function (page) {
        var body = query ? highlight(snippet(page.excerpt, query), query) : esc(page.excerpt.slice(0, 130)) + '…';
        var badge = page.mode === 'info' ? '<span class="tag tag--general">Info</span>' : '';
        return '<li><a href="' + page.url + '">' +
          '<span class="search__title">' + highlight(esc(page.title), query) + badge + '</span>' +
          '<span class="search__excerpt">' + body + '</span>' +
          '</a></li>';
      }).join('');
    }

    function open() {
      if (!dialog.open) dialog.showModal();
      ensureIndex(function () { render(input.value); });
      setTimeout(function () { input.focus(); input.select(); }, 40);
    }

    openers.forEach(function (btn) { btn.addEventListener('click', open); });

    $$('[data-search-close]', dialog).forEach(function (btn) {
      btn.addEventListener('click', function () { dialog.close(); });
    });

    dialog.addEventListener('click', function (event) {
      var rect = dialog.getBoundingClientRect();
      var outside = event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom;
      if (outside) dialog.close();
    });

    input.addEventListener('input', function () { render(input.value); });

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        var first = list.querySelector('a');
        if (first) { window.location.href = first.getAttribute('href'); }
      }
      if (event.key === 'ArrowDown') {
        var firstLink = list.querySelector('a');
        if (firstLink) { event.preventDefault(); firstLink.focus(); }
      }
    });

    doc.addEventListener('keydown', function (event) {
      var tag = (event.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || event.target.isContentEditable;
      if ((event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey)) {
        event.preventDefault(); open();
      } else if (event.key === '/' && !typing) {
        event.preventDefault(); open();
      }
    });
  })();

  /* ---------------------------------------------------------------- *
   * 4. Reveal on scroll
   * ---------------------------------------------------------------- */
  (function reveal() {
    var items = $$('.reveal');
    if (!items.length || reduceMotion || !('IntersectionObserver' in window)) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { observer.observe(el); });
  })();

  /* ---------------------------------------------------------------- *
   * 5. Notice board filter
   * ---------------------------------------------------------------- */
  (function noticeFilter() {
    var list = $('[data-notice-list]');
    if (!list) return;
    var chips = $$('[data-notice-filter]');
    var input = $('#notice-search');
    var count = $('[data-notice-count]');
    var empty = $('[data-notice-empty]');
    var items = $$('.notice', list);
    var current = 'all';

    function apply() {
      var query = (input && input.value || '').trim().toLowerCase();
      var shown = 0;
      items.forEach(function (item) {
        var category = (item.getAttribute('data-category') || '').toLowerCase();
        var haystack = (item.getAttribute('data-text') || '').toLowerCase();
        var categoryOk = current === 'all' || category === current;
        var queryOk = !query || haystack.indexOf(query) > -1;
        var show = categoryOk && queryOk;
        item.classList.toggle('is-hidden', !show);
        if (show) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
      if (count) count.textContent = shown + (shown === 1 ? ' notice' : ' notices');
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        current = chip.getAttribute('data-notice-filter');
        chips.forEach(function (other) {
          other.setAttribute('aria-pressed', String(other === chip));
        });
        apply();
      });
    });

    if (input) input.addEventListener('input', apply);
    apply();
  })();

  /* ---------------------------------------------------------------- *
   * 6. Results archive filter
   * ---------------------------------------------------------------- */
  (function resultsFilter() {
    var table = $('[data-results-table]');
    if (!table) return;
    var yearSelect = $('#filter-year');
    var streamSelect = $('#filter-stream');
    var nameInput = $('#filter-name');
    var count = $('[data-results-count]');
    var empty = $('[data-results-empty]');
    var rows = $$('tbody tr', table);

    function apply() {
      var year = yearSelect ? yearSelect.value : 'all';
      var stream = streamSelect ? streamSelect.value : 'all';
      var query = nameInput ? nameInput.value.trim().toLowerCase() : '';
      var shown = 0;

      rows.forEach(function (row) {
        var okYear = year === 'all' || row.getAttribute('data-year') === year;
        var okStream = stream === 'all' || row.getAttribute('data-stream') === stream;
        var okName = !query || (row.getAttribute('data-name') || '').toLowerCase().indexOf(query) > -1;
        var show = okYear && okStream && okName;
        row.classList.toggle('is-hidden', !show);
        if (show) shown++;
      });

      if (count) count.textContent = shown + (shown === 1 ? ' record' : ' records');
      if (empty) empty.hidden = shown !== 0;
    }

    [yearSelect, streamSelect].forEach(function (el) { if (el) el.addEventListener('change', apply); });
    if (nameInput) nameInput.addEventListener('input', apply);
    var reset = $('[data-results-reset]');
    if (reset) {
      reset.addEventListener('click', function () {
        if (yearSelect) yearSelect.value = 'all';
        if (streamSelect) streamSelect.value = 'all';
        if (nameInput) nameInput.value = '';
        apply();
      });
    }
    apply();
  })();

  /* ---------------------------------------------------------------- *
   * 7. Events filter
   * ---------------------------------------------------------------- */
  (function eventFilter() {
    var calendar = $('[data-calendar]');
    if (!calendar) return;
    var chips = $$('[data-event-filter]');
    var months = $$('.month', calendar);
    var empty = $('[data-events-empty]');
    var current = 'all';

    function apply() {
      var anyVisible = false;
      months.forEach(function (month) {
        var visible = 0;
        $$('[data-kind]', month).forEach(function (event) {
          var show = current === 'all' || event.getAttribute('data-kind') === current;
          event.hidden = !show;
          if (show) visible++;
        });
        var monthCount = $('.month__count', month);
        if (monthCount) monthCount.textContent = visible + (visible === 1 ? ' date' : ' dates');
        month.hidden = visible === 0;
        if (visible > 0) anyVisible = true;
      });
      if (empty) empty.hidden = anyVisible;
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        current = chip.getAttribute('data-event-filter');
        chips.forEach(function (other) { other.setAttribute('aria-pressed', String(other === chip)); });
        apply();
      });
    });
    apply();
  })();

  /* ---------------------------------------------------------------- *
   * 8. Form utilities
   * ---------------------------------------------------------------- */
  function setError(field, message) {
    var error = $('[data-error-for="' + field.id + '"]', field.form || field.closest('form'));
    field.setAttribute('aria-invalid', 'true');
    if (error) { error.textContent = message; error.classList.add('is-shown'); }
  }

  function clearError(field) {
    var error = $('[data-error-for="' + field.id + '"]', field.form || field.closest('form'));
    field.removeAttribute('aria-invalid');
    if (error) { error.textContent = ''; error.classList.remove('is-shown'); }
  }

  function validateFields(fields) {
    var firstInvalid = null;
    fields.forEach(function (field) {
      clearError(field);
      var value = (field.value || '').trim();
      var valid = true;
      var message = '';

      if (field.required && !value) {
        valid = false;
        message = field.getAttribute('data-required-message') || 'This field is required.';
      } else if (field.type === 'tel' && value) {
        var digits = value.replace(/[^0-9]/g, '');
        if (digits.length < 10 || digits.length > 13) {
          valid = false;
          message = 'Enter a 10-digit mobile number.';
        }
      } else if (field.type === 'email' && value) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
          valid = false;
          message = 'Enter a valid email address.';
        }
      } else if (field.getAttribute('data-percentage') !== null && value) {
        var num = parseFloat(value);
        if (isNaN(num) || num < 0 || num > 100) {
          valid = false;
          message = 'Enter a percentage between 0 and 100.';
        }
      }

      if (!valid) {
        setError(field, message);
        if (!firstInvalid) firstInvalid = field;
      }
    });
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  }

  function postToFormspree(form, endpoint) {
    var payload = new FormData(form);
    payload.append('_subject', form.getAttribute('data-subject') || 'Website enquiry');
    return fetch(endpoint, {
      method: 'POST',
      body: payload,
      headers: { Accept: 'application/json' }
    }).then(function (response) {
      if (!response.ok) throw new Error('Request failed with ' + response.status);
      return response;
    });
  }

  /* ---------------------------------------------------------------- *
   * 9. Multi-step admission enquiry
   * ---------------------------------------------------------------- */
  (function enquiry() {
    var form = $('#enquiry-form');
    if (!form) return;

    var steps = $$('.form-step', form);
    var progressItems = $$('[data-step-marker]', form);
    var nextBtns = $$('[data-next]', form);
    var prevBtns = $$('[data-prev]', form);
    var submitBtn = $('[data-submit]', form);
    var success = $('#enquiry-success');
    var errorBox = $('[data-form-error]', form);
    var prospectus = $('[data-prospectus]');
    var current = 0;

    function fieldsFor(index) {
      return $$('input, select, textarea', steps[index]).filter(function (el) {
        return el.type !== 'button' && el.type !== 'submit';
      });
    }

    function paint(moveFocus) {
      steps.forEach(function (step, i) {
        step.classList.toggle('is-active', i === current);
      });
      progressItems.forEach(function (item, i) {
        item.classList.toggle('is-done', i < current);
        if (i === current) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      });
      if (prevBtns[0]) prevBtns[0].hidden = current === 0;
      if (nextBtns[0]) nextBtns[0].hidden = current === steps.length - 1;
      if (submitBtn) submitBtn.hidden = current !== steps.length - 1;
      var firstField = fieldsFor(current)[0];
      if (moveFocus && firstField && window.innerWidth < 768) firstField.focus({ preventScroll: true });
    }

    nextBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!validateFields(fieldsFor(current))) return;
        if (current < steps.length - 1) { current++; paint(true); }
      });
    });

    prevBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (current > 0) { current--; paint(true); }
      });
    });

    steps.forEach(function (step) {
      $$('input, select, textarea', step).forEach(function (field) {
        field.addEventListener('input', function () { if (field.getAttribute('aria-invalid')) clearError(field); });
      });
      step.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
          event.preventDefault();
          if (current < steps.length - 1) {
            if (validateFields(fieldsFor(current))) { current++; paint(true); }
          } else if (submitBtn) {
            submitBtn.click();
          }
        }
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var allFields = $$('input, select, textarea', form).filter(function (el) {
        return el.type !== 'button' && el.type !== 'submit';
      });
      if (!validateFields(allFields)) {
        var invalidStep = allFields.findIndex(function (f) { return f.getAttribute('aria-invalid'); });
        if (invalidStep > -1) {
          var owner = allFields[invalidStep].closest('.form-step');
          var index = steps.indexOf(owner);
          if (index > -1) { current = index; paint(); }
        }
        return;
      }

      if (errorBox) errorBox.classList.remove('is-shown');
      submitBtn.setAttribute('aria-busy', 'true');
      submitBtn.textContent = 'Sending…';

      var endpoint = site.formspreeEndpoint ? site.formspreeEndpoint : '';
      var request = endpoint ? postToFormspree(form, endpoint) : new Promise(function (resolve) {
        setTimeout(resolve, 600);
      });

      request.then(function () {
        form.hidden = true;
        if (success) {
          success.classList.add('is-shown');
          success.setAttribute('tabindex', '-1');
          success.focus();
          var name = ($('#student-name') || {}).value || '';
          var nameTarget = $('[data-success-name]', success);
          if (nameTarget && name) nameTarget.textContent = name.trim();
          var modeNote = $('[data-demo-note]', success);
          if (modeNote) modeNote.hidden = Boolean(endpoint);
          var emailNote = $('[data-email-note]', success);
          if (emailNote) emailNote.hidden = !endpoint;
        }
        if (prospectus) {
          prospectus.hidden = false;
          var link = $('a', prospectus);
          if (link) setTimeout(function () { link.focus({ preventScroll: true }); }, 200);
        }
        toast('Enquiry form submitted.');
      }).catch(function () {
        submitBtn.removeAttribute('aria-busy');
        submitBtn.textContent = 'Send enquiry';
        if (errorBox) {
          errorBox.textContent = 'Something went wrong sending the form. Please call the college office on ' +
            (site.phone || '') + ' or try again.';
          errorBox.classList.add('is-shown');
          errorBox.setAttribute('tabindex', '-1');
          errorBox.focus();
        }
      });
    });

    paint();
  })();

  /* ---------------------------------------------------------------- *
   * 10. Contact form
   * ---------------------------------------------------------------- */
  (function contactForm() {
    var form = $('#contact-form');
    if (!form) return;
    var success = $('#contact-success');
    var errorBox = $('[data-form-error]', form);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var fields = $$('input, textarea', form);
      if (!validateFields(fields)) return;

      var submitBtn = $('[data-submit]', form);
      submitBtn.setAttribute('aria-busy', 'true');
      submitBtn.textContent = 'Sending…';
      var endpoint = site.formspreeEndpoint || '';
      var request = endpoint ? postToFormspree(form, endpoint) : new Promise(function (r) { setTimeout(r, 500); });

      request.then(function () {
        form.hidden = true;
        if (success) {
          success.classList.add('is-shown');
          success.setAttribute('tabindex', '-1');
          success.focus();
        }
      }).catch(function () {
        submitBtn.removeAttribute('aria-busy');
        submitBtn.textContent = 'Send message';
        if (errorBox) {
          errorBox.textContent = 'The message could not be sent. Please email or call the office instead.';
          errorBox.classList.add('is-shown');
        }
      });
    });
  })();

  /* ---------------------------------------------------------------- *
   * 11. Info bar current page
   * ---------------------------------------------------------------- */
  (function infoBar() {
    var here = window.location.pathname.split('/').pop() || 'index.html';
    $$('.info-bar a').forEach(function (link) {
      var target = link.getAttribute('href');
      if (target === here) link.setAttribute('aria-current', 'page');
    });
  })();

  /* ---------------------------------------------------------------- *
   * 12. Copy helpers (share the WhatsApp message on desktop)
   * ---------------------------------------------------------------- */
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          toast('Message copied — paste it into WhatsApp.');
        }).catch(function () { toast('Copy failed. Please copy the message manually.'); });
      } else {
        toast('Please copy the message manually.');
      }
    });
  });
})();
