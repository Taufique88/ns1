document.addEventListener('DOMContentLoaded', function () {

  /* ===== STICKY HEADER ===== */
  var header = document.getElementById('siteHeader');
  if (header) {
    window.addEventListener('scroll', function () {
      header.classList.toggle('scrolled', window.scrollY > 50);
    });
  }

  /* ===== MOBILE MENU ===== */
  var toggle = document.getElementById('menuToggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    function setMenuOpen(isOpen) {
      nav.classList.toggle('open', isOpen);
      document.body.classList.toggle('nav-open', isOpen);
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    }

    toggle.addEventListener('click', function () {
      setMenuOpen(!nav.classList.contains('open'));
    });
    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false);
      });
    });

    document.addEventListener('click', function (event) {
      if (nav.classList.contains('open') &&
          !nav.contains(event.target) &&
          !toggle.contains(event.target)) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        setMenuOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 820 && nav.classList.contains('open')) {
        setMenuOpen(false);
      }
    });
  }

  /* ===== SMOOTH SCROLL ===== */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var id = this.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* ===== BACK TO TOP ===== */
  var backBtn = document.getElementById('backToTop');
  if (backBtn) {
    window.addEventListener('scroll', function () {
      backBtn.classList.toggle('visible', window.scrollY > 500);
    });
    backBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ===== COUNTERS ===== */
  var counters = document.querySelectorAll('[data-count]');
  var countersStarted = false;

  function animateCounters() {
    if (countersStarted || !counters.length) return;
    var trigger = document.querySelector('.hero-stats');
    if (!trigger || trigger.getBoundingClientRect().top >= window.innerHeight - 40) return;

    countersStarted = true;
    counters.forEach(function (element) {
      var target = parseInt(element.getAttribute('data-count'), 10);
      var start = performance.now();
      function update(now) {
        var progress = Math.min((now - start) / 1800, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = Math.floor(eased * target);
        if (progress < 1) requestAnimationFrame(update);
        else element.textContent = target;
      }
      requestAnimationFrame(update);
    });
  }

  window.addEventListener('scroll', animateCounters);
  window.addEventListener('load', animateCounters);
  animateCounters();

  /* ===== FEATURED PROPERTIES ===== */
  var featuredBox = document.getElementById('featuredList');
  if (featuredBox) {
    var fallback = [
      { title: "500 sq ft Residential Plot", type: "Plot", location: "Bhopal", price: "8,00,000", image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80" },
      { title: "3BHK Independent House", type: "House", location: "Jabalpur", price: "45,00,000", image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80" },
      { title: "2BHK Premium Flat", type: "Flat", location: "Indore", price: "32,00,000", image: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80" }
    ];

    function renderFeatured(list) {
      featuredBox.innerHTML = '';
      var featured = list.slice(0, 3);
      if (!featured.length) {
        featuredBox.innerHTML = '<p class="featured-empty">There are no listings available to display right now. <a href="contact.html">Send us your requirements</a>.</p>';
        return;
      }
      featured.forEach(function (p, index) {
        var images = window.nsPropertyPhotos(p);
        var cover = images[0] || '';
        var controls = images.length > 1
          ? '<button type="button" class="gallery-control gallery-prev" data-gallery-index="' + index + '" data-gallery-direction="-1" aria-label="Previous photo">‹</button>' +
            '<span class="gallery-count" aria-live="polite">1 / ' + images.length + '</span>' +
            '<button type="button" class="gallery-control gallery-next" data-gallery-index="' + index + '" data-gallery-direction="1" aria-label="Next photo">›</button>'
          : '';
        var card = document.createElement('div');
        card.className = 'property-card reveal visible';
        card.innerHTML =
          '<div class="property-image" data-gallery-position="0"' + (cover ? ' style="background-image:url(&quot;' + cover + '&quot;)"' : '') + '>' +
            '<span class="property-tag">' + escapeHtml(p.type) + '</span>' + controls +
          '</div>' +
          '<div class="property-body">' +
            '<h3>' + escapeHtml(p.title) + '</h3>' +
            '<p class="property-location">📍 ' + escapeHtml(p.location) + '</p>' +
            '<p class="property-price">' + escapeHtml(window.nsFormatPrice(p.price)) + '</p>' +
          '</div>';
        featuredBox.appendChild(card);
      });
      window.nsBindPropertyGalleries(featuredBox, featured);
    }

    function escapeHtml(value) {
      return String(value || '').replace(/[&<>"']/g, function (char) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
      });
    }

    window.nsPropertyStore.load(fallback)
      .then(renderFeatured)
      .catch(function (error) {
        console.error('Unable to load featured properties:', error);
        renderFeatured(fallback);
      });
  }

});