(function () {
  var config = window.NS_FIREBASE_CONFIG || {};
  var requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];
  var configured = requiredKeys.every(function (key) {
    return typeof config[key] === 'string' && config[key].trim() && !config[key].includes('YOUR_');
  });

  var connectionLabel = document.getElementById('connectionLabel');
  var setupNotice = document.getElementById('setupNotice');
  var authError = document.getElementById('authError');
  var loginView = document.getElementById('loginView');
  var dashboardView = document.getElementById('dashboardView');
  var loginForm = document.getElementById('loginForm');
  var loginButton = document.getElementById('loginButton');
  var signOutButton = document.getElementById('signOutButton');
  var propertyRows = document.getElementById('propertyRows');
  var emptyState = document.getElementById('emptyState');
  var noFilteredProperties = document.getElementById('noFilteredProperties');
  var panelStatus = document.getElementById('panelStatus');
  var propertyDialog = document.getElementById('propertyDialog');
  var propertyForm = document.getElementById('propertyForm');
  var formError = document.getElementById('formError');
  var saveButton = document.getElementById('savePropertyButton');
  var imageFilesInput = propertyForm.elements.imageFiles;
  var imageUrlInput = propertyForm.elements.image;
  var photoPreviewGrid = document.getElementById('photoPreviewGrid');
  var properties = [];
  var activeType = 'all';
  var photos = [];
  var selectedPhotos = [];
  var urlDraft = '';
  var auth;
  var db;

  function showError(message) {
    authError.textContent = message;
    authError.hidden = false;
  }

  function clearError() {
    authError.textContent = '';
    authError.hidden = true;
  }

  function normalizePhotos(property) {
    var images = Array.isArray(property.images) ? property.images : [];
    var normalized = images.map(function (image) {
      if (typeof image === 'string') return { url: image, path: '' };
      if (!image || typeof image !== 'object') return null;
      return { url: image.url || '', path: image.path || '' };
    }).filter(function (image) {
      return image && image.url;
    });
    if (!normalized.length && property.image) {
      normalized.push({ url: property.image, path: property.imagePath || '' });
    } else if (normalized.length && property.imagePath && !normalized[0].path && normalized[0].url === property.image) {
      normalized[0].path = property.imagePath;
    }
    return normalized;
  }

  function clearSelectedPhotos() {
    selectedPhotos.forEach(function (photo) { URL.revokeObjectURL(photo.previewUrl); });
    selectedPhotos = [];
  }

  function renderPhotoPreviews() {
    var previews = photos.map(function (photo, index) {
      return { url: photo.url, source: 'existing', index: index };
    }).concat(selectedPhotos.map(function (photo, index) {
      return { url: photo.previewUrl, source: 'selected', index: index };
    }));
    if (urlDraft && !previews.some(function (photo) { return photo.url === urlDraft; })) {
      previews.push({ url: urlDraft, source: 'url', index: 0 });
    }

    photoPreviewGrid.innerHTML = '';
    photoPreviewGrid.hidden = previews.length === 0;
    previews.forEach(function (photo, index) {
      var item = document.createElement('div');
      item.className = 'photo-preview-item';
      var image = document.createElement('img');
      image.src = photo.url;
      image.alt = 'Property photo ' + (index + 1);
      item.appendChild(image);

      var cover = document.createElement('span');
      cover.className = 'photo-cover-label';
      cover.textContent = index === 0 ? 'Cover photo' : 'Photo ' + (index + 1);
      item.appendChild(cover);

      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'photo-remove-button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', 'Remove photo ' + (index + 1));
      remove.dataset.photoSource = photo.source;
      remove.dataset.photoIndex = photo.index;
      item.appendChild(remove);
      photoPreviewGrid.appendChild(item);
    });
  }

  function getStoragePaths(property) {
    var paths = normalizePhotos(property).map(function (photo) { return photo.path; }).filter(Boolean);
    if (property.imagePath && paths.indexOf(property.imagePath) === -1) paths.push(property.imagePath);
    return paths;
  }

  function isHttpUrl(value) {
    try {
      var url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (error) {
      return false;
    }
  }

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function setSignedIn(user) {
    loginView.hidden = Boolean(user);
    dashboardView.hidden = !user;
    signOutButton.hidden = !user;
    document.getElementById('accountName').textContent = user ? user.email : 'Admin workspace';
  }

  function updateStats() {
    document.getElementById('totalCount').textContent = properties.length;
    document.getElementById('availableCount').textContent = properties.filter(function (item) {
      return (item.status || 'Available') === 'Available';
    }).length;
    document.getElementById('typeCount').textContent = new Set(properties.map(function (item) {
      return item.type;
    })).size;
  }

  function updateFilters() {
    var counts = {
      all: properties.length,
      Plot: properties.filter(function (item) { return item.type === 'Plot'; }).length,
      House: properties.filter(function (item) { return item.type === 'House'; }).length,
      Flat: properties.filter(function (item) { return item.type === 'Flat'; }).length
    };
    document.getElementById('filterCountAll').textContent = counts.all;
    document.getElementById('filterCountPlot').textContent = counts.Plot;
    document.getElementById('filterCountHouse').textContent = counts.House;
    document.getElementById('filterCountFlat').textContent = counts.Flat;
    document.querySelectorAll('[data-filter-type]').forEach(function (button) {
      button.classList.toggle('active', button.dataset.filterType === activeType);
    });
  }

  function renderProperties() {
    var visibleProperties = activeType === 'all'
      ? properties
      : properties.filter(function (item) { return item.type === activeType; });
    updateStats();
    updateFilters();
    propertyRows.innerHTML = visibleProperties.map(function (property) {
      var id = escapeHtml(property.id);
      var title = escapeHtml(property.title);
      var image = escapeHtml(property.image);
      var status = property.status || 'Available';
      return '<tr>' +
        '<td><div class="property-cell"><span class="property-thumb" style="background-image:url(&quot;' + image + '&quot;)"></span><span>' + title + '</span></div></td>' +
        '<td><span class="type-pill">' + escapeHtml(property.type) + '</span></td>' +
        '<td>' + escapeHtml(property.location) + '</td>' +
        '<td>₹ ' + escapeHtml(property.price) + '</td>' +
        '<td><span class="status-pill' + (status === 'Sold' ? ' sold' : '') + '">' + escapeHtml(status) + '</span></td>' +
        '<td><div class="row-actions"><button type="button" data-edit="' + id + '">Edit</button><button type="button" class="delete-button" data-delete="' + id + '">Delete</button></div></td>' +
      '</tr>';
    }).join('');
    emptyState.hidden = properties.length > 0 || activeType !== 'all';
    noFilteredProperties.hidden = activeType === 'all' || visibleProperties.length > 0;
  }

  async function loadProperties() {
    panelStatus.textContent = 'Loading listings…';
    var snapshot = await db.collection('properties').get();
    properties = snapshot.docs.map(function (doc) {
      return Object.assign({ id: doc.id }, doc.data());
    }).sort(function (a, b) {
      return String(a.title || '').localeCompare(String(b.title || ''));
    });
    renderProperties();
    panelStatus.textContent = properties.length ? properties.length + ' listings synced with your website.' : 'No listings in Firebase yet.';
  }

  function openForm(property, selectedType) {
    propertyForm.reset();
    formError.hidden = true;
    clearSelectedPhotos();
    photos = property && property.id ? normalizePhotos(property) : [];
    urlDraft = '';
    var isEditing = Boolean(property && property.id);
    propertyForm.dataset.editId = isEditing ? property.id : '';
    document.getElementById('formTitle').textContent = isEditing ? 'Edit property' : 'Add property';
    saveButton.textContent = isEditing ? 'Save changes' : 'Save listing';
    if (isEditing) {
      ['title', 'type', 'status', 'location', 'price', 'size'].forEach(function (key) {
        propertyForm.elements[key].value = property[key] || (key === 'status' ? 'Available' : '');
      });
      propertyForm.elements.description.value = property.description || '';
    } else {
      if (selectedType) propertyForm.elements.type.value = selectedType;
    }
    renderPhotoPreviews();
    propertyDialog.showModal();
  }

  function listingFromForm() {
    return {
      title: propertyForm.elements.title.value.trim(),
      type: propertyForm.elements.type.value,
      status: propertyForm.elements.status.value,
      location: propertyForm.elements.location.value.trim(),
      price: propertyForm.elements.price.value.trim(),
      size: propertyForm.elements.size.value.trim(),
      description: propertyForm.elements.description.value.trim(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
  }

  function storageRef(path) {
    if (!firebase.storage || !config.storageBucket) {
      throw new Error('Firebase Storage is not configured. Add storageBucket and enable Storage.');
    }
    return firebase.storage().ref(path);
  }

  async function removeStoredPhoto(path) {
    if (path) await storageRef(path).delete();
  }

  async function saveProperty(event) {
    event.preventDefault();
    if (!propertyForm.reportValidity()) return;
    var invalidPhoto = selectedPhotos.some(function (photo) {
      return !/^image\/(jpeg|png|webp|gif)$/.test(photo.file.type) || photo.file.size > 5 * 1024 * 1024;
    });
    if (invalidPhoto) {
      formError.textContent = 'Each photo must be JPG, PNG, WebP or GIF and smaller than 5 MB.';
      formError.hidden = false;
      return;
    }
    var id = propertyForm.dataset.editId;
    var existing = id ? properties.find(function (item) { return item.id === id; }) : null;
    var photoUrl = imageUrlInput.value.trim();
    if (photoUrl && !isHttpUrl(photoUrl)) {
      formError.textContent = 'Photo URLs must start with http:// or https://.';
      formError.hidden = false;
      return;
    }
    if (!id && photos.length === 0 && selectedPhotos.length === 0 && !photoUrl) {
      formError.textContent = 'Add at least one property photo or photo URL.';
      formError.hidden = false;
      return;
    }

    saveButton.disabled = true;
    saveButton.textContent = 'Saving…';
    formError.hidden = true;
    var uploadedPaths = [];
    var saved = false;
    var oldPaths = existing ? getStoragePaths(existing) : [];
    var updatedPhotos = photos.slice();
    var docRef = id ? db.collection('properties').doc(id) : db.collection('properties').doc();
    try {
      var listing = listingFromForm();

      for (var index = 0; index < selectedPhotos.length; index++) {
        var photo = selectedPhotos[index];
        var safeName = photo.file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
        var path = 'properties/' + auth.currentUser.uid + '/' + docRef.id + '/' + Date.now() + '-' + index + '-' + safeName;
        var upload = await storageRef(path).put(photo.file, { contentType: photo.file.type });
        uploadedPaths.push(path);
        updatedPhotos.push({
          url: await upload.ref.getDownloadURL(),
          path: path,
          name: photo.file.name
        });
      }

      if (photoUrl && !updatedPhotos.some(function (photo) { return photo.url === photoUrl; })) {
        updatedPhotos.push({ url: photoUrl, path: '', name: '' });
      }

      listing.images = updatedPhotos;
      listing.image = updatedPhotos.length ? updatedPhotos[0].url : '';
      listing.imagePath = updatedPhotos.length ? (updatedPhotos[0].path || '') : '';
      if (id) await docRef.update(listing);
      else await docRef.set(listing);
      saved = true;
    } catch (error) {
      console.error('Unable to save property:', error);
      if (!saved) {
        for (var uploadedPath of uploadedPaths) {
          try {
            await removeStoredPhoto(uploadedPath);
          } catch (cleanupError) {
            console.error('Unable to clean up uploaded photo after save failure:', cleanupError);
          }
        }
      }
      formError.textContent = 'Could not save this listing or its photos. Check Firebase Storage/Firestore setup and permissions, then try again.';
      formError.hidden = false;
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = propertyForm.dataset.editId ? 'Save changes' : 'Save listing';
    }
    if (!saved) return;

    propertyDialog.close();
    try {
      await loadProperties();
    } catch (refreshError) {
      console.error('Listing saved but dashboard refresh failed:', refreshError);
      panelStatus.textContent = 'Listing saved, but the dashboard could not refresh. Reload the page to see it.';
    }
    var newPaths = updatedPhotos.map(function (photo) { return photo.path; }).filter(Boolean);
    var removedPaths = oldPaths.filter(function (path) { return newPaths.indexOf(path) === -1; });
    var photoCleanupFailed = false;
    for (var removedPath of removedPaths) {
      try {
        await removeStoredPhoto(removedPath);
      } catch (cleanupError) {
        photoCleanupFailed = true;
        console.error('Listing saved but old photo cleanup failed:', cleanupError);
      }
    }
    if (photoCleanupFailed) panelStatus.textContent = 'Listing saved, but one or more removed photos could not be deleted from Storage.';
  }

  async function importListings() {
    var importButton = document.getElementById('importListingsButton');
    importButton.disabled = true;
    panelStatus.textContent = 'Importing current listings…';
    try {
      var response = await fetch('../data/properties.json');
      if (!response.ok) throw new Error('Could not load the current property file.');
      var seed = await response.json();
      if (!Array.isArray(seed) || !seed.length) throw new Error('No current listings were found to import.');
      var batch = db.batch();
      seed.forEach(function (property) {
        var ref = db.collection('properties').doc();
        batch.set(ref, Object.assign({}, property, {
          status: property.status || 'Available',
          description: property.description || '',
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }));
      });
      await batch.commit();
      await loadProperties();
    } catch (error) {
      console.error('Unable to import current listings:', error);
      panelStatus.textContent = error.message || 'Import failed. Check Firebase permissions and try again.';
    } finally {
      importButton.disabled = false;
    }
  }

  if (!configured || !window.firebase) {
    connectionLabel.textContent = 'Firebase setup required';
    setupNotice.innerHTML = '<strong>Connect your Firebase project to activate admin access.</strong> Add the Firebase Web App config in <code>js/firebase-config.js</code>, enable Email/Password sign-in and Firestore, then follow <code>FIREBASE_ADMIN_SETUP.md</code>.';
    setupNotice.hidden = false;
    loginButton.disabled = true;
    return;
  }

  try {
    if (!firebase.apps.length) firebase.initializeApp(config);
    auth = firebase.auth();
    db = firebase.firestore();
    connectionLabel.textContent = 'Firebase connected';
    document.querySelector('.status-dot').classList.add('online');
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    connectionLabel.textContent = 'Firebase unavailable';
    showError('Firebase could not be initialized. Check the Web App config in js/firebase-config.js.');
    loginButton.disabled = true;
    return;
  }

  loginForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearError();
    loginButton.disabled = true;
    loginButton.textContent = 'Signing in…';
    try {
      await auth.signInWithEmailAndPassword(
        loginForm.elements.email.value.trim(),
        loginForm.elements.password.value
      );
    } catch (error) {
      console.error('Admin sign-in failed:', error);
      showError('Sign-in failed. Check your email and password, and confirm Email/Password sign-in is enabled in Firebase.');
    } finally {
      loginButton.disabled = false;
      loginButton.innerHTML = 'Continue to dashboard <span>→</span>';
    }
  });

  auth.onAuthStateChanged(async function (user) {
    clearError();
    if (!user) {
      setSignedIn(null);
      return;
    }
    try {
      var adminDoc = await db.collection('admins').doc(user.uid).get();
      if (!adminDoc.exists) {
        await auth.signOut();
        setSignedIn(null);
        showError('This account is not authorized for the admin panel. Add its UID to the admins collection in Firestore.');
        return;
      }
      setSignedIn(user);
      await loadProperties();
    } catch (error) {
      console.error('Unable to verify admin access:', error);
      await auth.signOut();
      setSignedIn(null);
      showError('Could not verify admin access. Check the Firestore security rules and try again.');
    }
  });

  signOutButton.addEventListener('click', function () {
    auth.signOut().catch(function (error) {
      console.error('Unable to sign out:', error);
      showError('Could not sign out. Please try again.');
    });
  });
  document.getElementById('addPropertyButton').addEventListener('click', function () { openForm(null); });
  document.getElementById('emptyAddButton').addEventListener('click', function () { openForm(null); });
  document.getElementById('filteredAddButton').addEventListener('click', function () {
    openForm(null, activeType === 'all' ? '' : activeType);
  });
  document.getElementById('importListingsButton').addEventListener('click', importListings);
  document.getElementById('closeDialogButton').addEventListener('click', function () { propertyDialog.close(); });
  document.getElementById('cancelDialogButton').addEventListener('click', function () { propertyDialog.close(); });
  propertyForm.addEventListener('submit', saveProperty);
  propertyDialog.addEventListener('close', function () {
    clearSelectedPhotos();
    imageFilesInput.value = '';
    urlDraft = '';
  });
  imageFilesInput.addEventListener('change', function () {
    var files = Array.from(imageFilesInput.files || []);
    if (!files.length) return;
    var invalidPhoto = files.some(function (file) {
      return !/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 5 * 1024 * 1024;
    });
    if (invalidPhoto) {
      imageFilesInput.value = '';
      formError.textContent = 'Each photo must be JPG, PNG, WebP or GIF and smaller than 5 MB.';
      formError.hidden = false;
      return;
    }
    formError.hidden = true;
    selectedPhotos = selectedPhotos.concat(files.map(function (file) {
      return { file: file, previewUrl: URL.createObjectURL(file) };
    }));
    imageFilesInput.value = '';
    imageUrlInput.value = '';
    urlDraft = '';
    renderPhotoPreviews();
  });
  imageUrlInput.addEventListener('input', function () {
    urlDraft = isHttpUrl(imageUrlInput.value.trim()) ? imageUrlInput.value.trim() : '';
    renderPhotoPreviews();
  });
  photoPreviewGrid.addEventListener('click', function (event) {
    var removeButton = event.target.closest('[data-photo-source]');
    if (!removeButton) return;
    var index = Number(removeButton.dataset.photoIndex);
    if (removeButton.dataset.photoSource === 'existing') {
      photos.splice(index, 1);
    } else if (removeButton.dataset.photoSource === 'selected') {
      URL.revokeObjectURL(selectedPhotos[index].previewUrl);
      selectedPhotos.splice(index, 1);
    } else if (removeButton.dataset.photoSource === 'url') {
      imageUrlInput.value = '';
      urlDraft = '';
    }
    renderPhotoPreviews();
  });

  propertyRows.addEventListener('click', async function (event) {
    var editId = event.target.getAttribute('data-edit');
    var deleteId = event.target.getAttribute('data-delete');
    if (editId) {
      var property = properties.find(function (item) { return item.id === editId; });
      if (property) openForm(property);
      return;
    }
    if (!deleteId || !window.confirm('Delete this property listing? This cannot be undone.')) return;
    panelStatus.textContent = 'Deleting listing…';
    var propertyToDelete = properties.find(function (item) { return item.id === deleteId; });
    try {
      await db.collection('properties').doc(deleteId).delete();
    } catch (error) {
      console.error('Unable to delete property:', error);
      panelStatus.textContent = 'Delete failed. Check your Firebase permissions and try again.';
      return;
    }
    try {
      await loadProperties();
    } catch (refreshError) {
      console.error('Listing deleted but dashboard refresh failed:', refreshError);
      panelStatus.textContent = 'Listing deleted, but the dashboard could not refresh. Reload the page to see the update.';
    }
    var photoCleanupFailed = false;
    var photoPaths = propertyToDelete ? getStoragePaths(propertyToDelete) : [];
    for (var photoPath of photoPaths) {
      try {
        await removeStoredPhoto(photoPath);
      } catch (cleanupError) {
        photoCleanupFailed = true;
        console.error('Listing deleted but photo cleanup failed:', cleanupError);
      }
    }
    if (photoCleanupFailed) panelStatus.textContent = 'Listing deleted, but one or more photos could not be removed from Storage.';
  });

  document.getElementById('propertyFilters').addEventListener('click', function (event) {
    var button = event.target.closest('[data-filter-type]');
    if (!button) return;
    activeType = button.dataset.filterType;
    renderProperties();
  });
})();
