(function (global) {
  var requiredConfigKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];

  function isFirebaseConfigured(config) {
    return requiredConfigKeys.every(function (key) {
      return typeof config[key] === 'string' &&
        config[key].trim() &&
        !config[key].includes('YOUR_');
    });
  }

  function getPhotos(property) {
    if (!property) return [];

    var photos = [];
    if (typeof property.image === 'string' && property.image.trim()) {
      photos.push(property.image.trim());
    }

    var images = Array.isArray(property.images) ? property.images : [];
    images.forEach(function (image) {
      var url = typeof image === 'string' ? image : image && image.url;
      if (typeof url === 'string' && url.trim() && photos.indexOf(url.trim()) === -1) {
        photos.push(url.trim());
      }
    });

    return photos;
  }

  function bindGalleries(container, properties) {
    if (!container) return;

    container.addEventListener('click', function (event) {
      var button = event.target.closest('.gallery-control');
      if (!button || !container.contains(button)) return;

      var index = Number(button.dataset.galleryIndex);
      var property = properties[index];
      var image = button.closest('.property-image');
      var photos = getPhotos(property);
      if (!image || photos.length < 2) return;

      var current = Number(image.dataset.galleryPosition) || 0;
      var direction = Number(button.dataset.galleryDirection) || 1;
      var next = (current + direction + photos.length) % photos.length;
      image.style.backgroundImage = 'url(' + JSON.stringify(photos[next]) + ')';
      image.dataset.galleryPosition = String(next);

      var count = image.querySelector('.gallery-count');
      if (count) count.textContent = (next + 1) + ' / ' + photos.length;
    });
  }

  function loadLocalProperties(fallback) {
    if (global.location.protocol === 'file:') {
      return Promise.resolve(fallback);
    }

    return fetch('data/properties.json', { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('Property data request failed with status ' + response.status + '.');
        }
        return response.json();
      })
      .then(function (properties) {
        if (!Array.isArray(properties)) {
          throw new Error('Property data must be a JSON array.');
        }
        return properties;
      })
      .catch(function (error) {
        console.warn('Could not load data/properties.json; showing the page fallback listings.', error);
        return fallback;
      });
  }

  function load(fallback) {
    fallback = Array.isArray(fallback) ? fallback : [];

    var config = global.NS_FIREBASE_CONFIG || {};
    if (!isFirebaseConfigured(config)) {
      return loadLocalProperties(fallback);
    }

    if (!global.firebase || typeof global.firebase.firestore !== 'function') {
      console.warn('Firebase is configured but its SDK is unavailable; showing local property data.');
      return loadLocalProperties(fallback);
    }

    try {
      if (!global.firebase.apps.length) global.firebase.initializeApp(config);
      return global.firebase.firestore().collection('properties').get()
        .then(function (snapshot) {
          return snapshot.docs
            .map(function (doc) {
              return Object.assign({ id: doc.id }, doc.data());
            })
            .filter(function (property) {
              return (property.status || 'Available') === 'Available';
            })
            .sort(function (a, b) {
              return String(a.title || '').localeCompare(String(b.title || ''));
            });
        })
        .catch(function (error) {
          console.error('Unable to load properties from Firebase; trying local property data.', error);
          return loadLocalProperties(fallback);
        });
    } catch (error) {
      console.error('Unable to initialize Firebase; trying local property data.', error);
      return loadLocalProperties(fallback);
    }
  }

  global.nsPropertyStore = { load: load };
  global.nsPropertyPhotos = getPhotos;
  global.nsBindPropertyGalleries = bindGalleries;
})(window);
