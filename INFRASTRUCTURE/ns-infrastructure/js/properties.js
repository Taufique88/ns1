document.addEventListener('DOMContentLoaded', function () {
  var box = document.getElementById('propertyList');
  if (!box) return;

  var fallbackData = [
    { title: "500 sq ft Residential Plot", type: "Plot", location: "Bhopal", price: "8,00,000", size: "500 sq ft", image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80" },
    { title: "3BHK Independent House", type: "House", location: "Jabalpur", price: "45,00,000", size: "1800 sq ft", image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80" },
    { title: "2BHK Premium Flat", type: "Flat", location: "Indore", price: "32,00,000", size: "1050 sq ft", image: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80" },
    { title: "1200 sq ft Commercial Plot", type: "Plot", location: "Bhopal", price: "25,00,000", size: "1200 sq ft", image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80" },
    { title: "4BHK Luxury Villa", type: "House", location: "Indore", price: "85,00,000", size: "3200 sq ft", image: "https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=800&q=80" },
    { title: "3BHK Modern Flat", type: "Flat", location: "Bhopal", price: "48,00,000", size: "1500 sq ft", image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80" }
  ];

  var allData = fallbackData;
  var params = new URLSearchParams(window.location.search);
  var currentType = (params.get('type') || 'all').toLowerCase();

  var heading = document.getElementById('listTitle');
  var subtitle = document.getElementById('listSubtitle');
  var filterBar = document.getElementById('filterBar');
  var listingInfo = document.getElementById('listingInfo');
  var emptyState = document.getElementById('emptyState');

  var typeLabels = { all: 'Properties', plot: 'Plots', house: 'Houses', flat: 'Flats' };

  /* ===== MODAL ELEMENTS ===== */
  var modal = document.getElementById('callbackModal');
  var modalClose = document.getElementById('modalClose');
  var modalSuccessClose = document.getElementById('modalSuccessClose');
  var modalPropertyImg = document.getElementById('modalPropertyImg');
  var modalPropertyTag = document.getElementById('modalPropertyTag');
  var modalPropertyTitle = document.getElementById('modalPropertyTitle');
  var modalPropertyLocation = document.getElementById('modalPropertyLocation');
  var modalPropertyPrice = document.getElementById('modalPropertyPrice');
  var callbackForm = document.getElementById('callbackForm');
  var callbackProperty = document.getElementById('callbackProperty');
  var callbackPropertyType = document.getElementById('callbackPropertyType');
  var callbackLocation = document.getElementById('callbackLocation');
  var callbackBudget = document.getElementById('callbackBudget');
  var callbackSize = document.getElementById('callbackSize');
  var modalSuccess = document.getElementById('modalSuccess');
  var modalForm = document.querySelector('.modal-form');
  var modalHeader = document.querySelector('.modal-header');
  var modalPropertyBox = document.querySelector('.modal-property');

  function openModal(property) {
    if (!modal) return;

    // Fill property info
    var propertyPhotos = window.nsPropertyPhotos(property);
    if (modalPropertyImg) modalPropertyImg.style.backgroundImage = propertyPhotos.length
      ? 'url(' + JSON.stringify(propertyPhotos[0]) + ')'
      : '';
    if (modalPropertyTag) modalPropertyTag.textContent = property.type;
    if (modalPropertyTitle) modalPropertyTitle.textContent = property.title;
    if (modalPropertyLocation) modalPropertyLocation.textContent = '📍 ' + property.location;
    if (modalPropertyPrice) modalPropertyPrice.textContent = window.nsFormatPrice(property.price);

    // Reset form and success state
    if (modalSuccess) modalSuccess.style.display = 'none';
    if (modalForm) modalForm.style.display = '';
    if (modalHeader) modalHeader.style.display = '';
    if (modalPropertyBox) modalPropertyBox.style.display = '';
    if (callbackForm) callbackForm.reset();
    if (callbackProperty) callbackProperty.value = property.title + ' (' + property.type + ')';
    if (callbackPropertyType) callbackPropertyType.value = property.type || '';
    if (callbackLocation) callbackLocation.value = property.location || '';
    if (callbackBudget) callbackBudget.value = property.price || '';
    if (callbackSize) callbackSize.value = property.size || '';

    // Show modal
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalSuccessClose) modalSuccessClose.addEventListener('click', closeModal);

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal && modal.classList.contains('open')) {
      closeModal();
    }
  });

  /* ===== CALLBACK FORM SUBMIT ===== */
  if (callbackForm) {
    callbackForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      var firstName = callbackForm.firstName.value.trim();
      var lastName = callbackForm.lastName.value.trim();
      var phone = callbackForm.phone.value.trim();

      if (!firstName || !lastName || !phone) {
        alert('Please fill your first name, last name and mobile number.');
        return;
      }

      var digits = phone.replace(/\D/g, '');
      if (digits.length !== 10) {
        alert('Please enter a valid 10-digit mobile number.');
        return;
      }

      var data = {
        formType: 'Property callback',
        property: callbackProperty ? callbackProperty.value : '',
        firstName: firstName,
        lastName: lastName,
        phone: phone,
        email: callbackForm.email.value.trim(),
        type: callbackPropertyType ? callbackPropertyType.value : '',
        location: callbackLocation ? callbackLocation.value : '',
        address: '',
        budget: callbackBudget ? callbackBudget.value : '',
        size: callbackSize ? callbackSize.value : '',
        timeframe: 'Selected property inquiry',
        bestTime: callbackForm.bestTime.value,
        message: callbackForm.message.value.trim(),
        consent: callbackForm.consent.checked ? 'Yes' : 'No',
        page: window.location.href
      };

      var submitButton = callbackForm.querySelector('[type="submit"]');
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Sending…';
      }
      try {
        await window.nsSendLead(data);
        if (modalForm) modalForm.style.display = 'none';
        if (modalHeader) modalHeader.style.display = 'none';
        if (modalPropertyBox) modalPropertyBox.style.display = 'none';
        if (modalSuccess) modalSuccess.style.display = 'block';
      } catch (error) {
        console.error('Unable to send property callback request:', error);
        alert(error.message || 'Your callback request could not be sent. Please try again.');
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = 'Request Callback →';
        }
      }
    });
  }

  /* ===== FILTER / RENDER ===== */
  function updateHeading() {
    if (!heading) return;
    if (currentType === 'all') {
      heading.textContent = 'Available Properties';
      if (subtitle) subtitle.textContent = 'Review the listing details and contact us with questions.';
    } else {
      var label = typeLabels[currentType] || 'Properties';
      heading.textContent = label + ' Available';
      if (subtitle) subtitle.textContent = 'Explore our verified ' + label.toLowerCase() + ' listings';
    }
  }

  function updateCounts() {
    var counts = { all: allData.length, Plot: 0, House: 0, Flat: 0 };
    allData.forEach(function (p) {
      if (counts[p.type] !== undefined) counts[p.type]++;
    });
    Object.keys(counts).forEach(function (key) {
      var el = filterBar && filterBar.querySelector('[data-count-for="' + key + '"]');
      if (el) el.textContent = counts[key];
    });
  }

  function markActiveTab() {
    if (!filterBar) return;
    filterBar.querySelectorAll('.filter-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.type.toLowerCase() === currentType);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function render(list) {
    var items = currentType === 'all'
      ? list
      : list.filter(function (p) { return p.type.toLowerCase() === currentType; });

    box.innerHTML = '';

    if (!items.length) {
      box.style.display = 'none';
      if (emptyState) emptyState.style.display = 'block';
      if (emptyState) {
        var emptyHeading = emptyState.querySelector('h3');
        var emptyMessage = emptyState.querySelector('p');
        if (emptyHeading) emptyHeading.textContent = currentType === 'all' ? 'No listings available' : 'No matching listings';
        if (emptyMessage) emptyMessage.textContent = currentType === 'all'
          ? 'There are no current listings to display. Contact us with your requirements.'
          : 'No listings match this property type. Contact us with your requirements.';
      }
      if (listingInfo) listingInfo.textContent = currentType === 'all'
        ? 'There are no current listings.'
        : 'There are no current ' + (typeLabels[currentType] || 'property') + ' listings.';
      return;
    }

    box.style.display = '';
    if (emptyState) emptyState.style.display = 'none';

    if (listingInfo) {
      var label = typeLabels[currentType] || 'properties';
      listingInfo.innerHTML = 'Showing <strong>' + items.length + '</strong> ' + label.toLowerCase();
    }

    items.forEach(function (p, index) {
      var card = document.createElement('div');
      card.className = 'property-card reveal visible';
      card.dataset.type = p.type;

      var sizeMeta = p.size ? '<span>📐 ' + escapeHtml(p.size) + '</span>' : '';
      var images = window.nsPropertyPhotos(p);
      var cover = images[0] || '';
      var controls = images.length > 1
        ? '<button type="button" class="gallery-control gallery-prev" data-gallery-index="' + index + '" data-gallery-direction="-1" aria-label="Previous photo">‹</button>' +
          '<span class="gallery-count" aria-live="polite">1 / ' + images.length + '</span>' +
          '<button type="button" class="gallery-control gallery-next" data-gallery-index="' + index + '" data-gallery-direction="1" aria-label="Next photo">›</button>'
        : '';

      card.innerHTML =
        '<div class="property-image" data-gallery-position="0"' + (cover ? ' style="background-image:url(&quot;' + escapeHtml(cover) + '&quot;)"' : '') + '>' +
          '<span class="property-tag">' + escapeHtml(p.type) + '</span>' +
          '<span class="property-badge-verified">Verified</span>' +
          controls +
        '</div>' +
        '<div class="property-body">' +
          '<h3>' + escapeHtml(p.title) + '</h3>' +
          '<p class="property-location">' + escapeHtml(p.location) + '</p>' +
          '<div class="property-meta">' +
            sizeMeta +
            '<span>🏷️ ' + escapeHtml(p.type) + '</span>' +
          '</div>' +
          '<p class="property-price">' + escapeHtml(window.nsFormatPrice(p.price)) + '</p>' +
          '<div class="property-actions">' +
            '<button type="button" class="btn-inquire" data-index="' + index + '">Inquire →</button>' +
          '</div>' +
        '</div>';

      box.appendChild(card);
    });

    window.nsBindPropertyGalleries(box, items);

    // Attach click handlers to Inquire buttons
    box.querySelectorAll('.btn-inquire').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(this.getAttribute('data-index'), 10);
        if (!isNaN(idx) && items[idx]) {
          openModal(items[idx]);
        }
      });
    });
  }

  function applyFilter(type) {
    currentType = type;
    updateHeading();
    markActiveTab();
    render(allData);

    try {
      var url = new URL(window.location.href);
      if (type === 'all') url.searchParams.delete('type');
      else url.searchParams.set('type', type.charAt(0).toUpperCase() + type.slice(1));
      window.history.replaceState({}, '', url);
    } catch (e) {}
  }

  if (filterBar) {
    filterBar.addEventListener('click', function (e) {
      var tab = e.target.closest('.filter-tab');
      if (!tab) return;
      applyFilter(tab.dataset.type.toLowerCase());
    });
  }

  updateCounts();
  updateHeading();
  markActiveTab();
  render(allData);

  window.nsPropertyStore.load(fallbackData)
    .then(function (list) {
      if (Array.isArray(list)) {
        allData = list;
        updateCounts();
        render(allData);
      }
    })
    .catch(function (error) {
      console.error('Unable to load property listings:', error);
    });
});