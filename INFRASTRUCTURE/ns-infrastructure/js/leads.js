(function () {
  var sourceName = 'ns-infrastructure-leads';
  var config = window.NS_GOOGLE_SHEETS_CONFIG || {};

  window.nsSendLead = function (lead) {
    var endpoint = typeof config.webAppUrl === 'string' ? config.webAppUrl.trim() : '';
    if (!endpoint) {
      return Promise.reject(new Error('Google Sheets is not connected yet. Add the Apps Script Web App URL first.'));
    }

    return new Promise(function (resolve, reject) {
      var requestId = 'lead-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      var frameName = 'ns-lead-frame-' + requestId;
      var iframe = document.createElement('iframe');
      iframe.name = frameName;
      iframe.title = 'Lead submission response';
      iframe.hidden = true;

      var form = document.createElement('form');
      form.method = 'POST';
      form.action = endpoint;
      form.target = frameName;
      form.hidden = true;

      var payload = Object.assign({}, lead, {
        requestId: requestId,
        website: ''
      });
      Object.keys(payload).forEach(function (key) {
        var input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = String(payload[key] == null ? '' : payload[key]);
        form.appendChild(input);
      });

      var timeoutId = window.setTimeout(function () {
        finish(new Error('Google Sheets did not respond. Please try again.'));
      }, 30000);

      function cleanup() {
        window.clearTimeout(timeoutId);
        window.removeEventListener('message', onMessage);
        form.remove();
        iframe.remove();
      }

      function finish(error) {
        cleanup();
        if (error) reject(error);
        else resolve();
      }

      function onMessage(event) {
        var trustedOrigin = event.origin === 'https://script.google.com' ||
          (event.origin.indexOf('https://') === 0 && event.origin.slice(8).endsWith('.googleusercontent.com'));
        var response = event.data;
        if (!trustedOrigin || !response || response.source !== sourceName || response.requestId !== requestId) return;
        if (response.ok) finish();
        else finish(new Error('The inquiry could not be saved to Google Sheets. Please try again.'));
      }

      window.addEventListener('message', onMessage);
      document.body.appendChild(iframe);
      document.body.appendChild(form);
      try {
        form.submit();
      } catch (error) {
        finish(new Error('Could not send the inquiry. Please try again.'));
      }
    });
  };
})();
