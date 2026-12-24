var LEADS_SHEET_NAME = 'Leads';
var LEADS_HEADERS = [
  'Submitted At',
  'Form',
  'First Name',
  'Last Name',
  'Phone',
  'Email',
  'Address',
  'Property Type',
  'Preferred Location',
  'Budget',
  'Required / Selected Area (sq ft)',
  'Timeframe',
  'Property',
  'Best Time to Call',
  'Message',
  'Contact Consent',
  'Page'
];

function doPost(event) {
  var parameters = event && event.parameter ? event.parameter : {};
  var requestId = String(parameters.requestId || '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 100);

  try {
    if (parameters.website) throw new Error('Rejected automated submission.');

    var formType = cleanText_(parameters.formType, 60);
    var firstName = cleanText_(parameters.firstName, 60);
    var lastName = cleanText_(parameters.lastName, 60);
    var phone = cleanText_(parameters.phone, 40);
    var email = cleanText_(parameters.email, 160);
    var address = cleanText_(parameters.address, 300);
    var type = cleanText_(parameters.type, 60);
    var location = cleanText_(parameters.location, 120);
    var budget = cleanText_(parameters.budget, 80);
    var size = cleanText_(parameters.size, 80);
    var timeframe = cleanText_(parameters.timeframe, 80);
    var property = cleanText_(parameters.property, 180);
    var bestTime = cleanText_(parameters.bestTime, 80);
    var message = cleanText_(parameters.message, 2000);
    var consent = cleanText_(parameters.consent, 10);

    if (!firstName || !lastName || phone.replace(/\D/g, '').length !== 10) {
      throw new Error('First name, last name, or phone number is invalid.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || consent !== 'Yes' || message.length < 10) {
      throw new Error('Contact details, message, or consent is missing.');
    }
    if (formType === 'Website inquiry') {
      var area = Number(size);
      if (!address || !type || !location || !budget || !/^\d+$/.test(size) ||
          area < 1 || area > 1000000 || !timeframe) {
        throw new Error('Property requirement details are incomplete.');
      }
    } else if (formType === 'Property callback') {
      if (!property || !bestTime) throw new Error('A property and callback time are required.');
    } else {
      throw new Error('Unknown lead form.');
    }

    var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    if (!spreadsheet) throw new Error('This Apps Script must be bound to a Google Sheet.');
    var sheet = spreadsheet.getSheetByName(LEADS_SHEET_NAME);
    if (!sheet) sheet = spreadsheet.insertSheet(LEADS_SHEET_NAME);
    if (sheet.getLastRow() === 0) sheet.appendRow(LEADS_HEADERS);

    sheet.appendRow([
      new Date(),
      safeCell_(formType, 60),
      safeCell_(firstName, 60),
      safeCell_(lastName, 60),
      safeCell_(phone, 40),
      safeCell_(email, 160),
      safeCell_(address, 300),
      safeCell_(type, 60),
      safeCell_(location, 120),
      safeCell_(budget, 80),
      safeCell_(size, 80),
      safeCell_(timeframe, 80),
      safeCell_(property, 180),
      safeCell_(bestTime, 80),
      safeCell_(message, 2000),
      safeCell_(consent, 10),
      safeCell_(parameters.page, 500)
    ]);

    return responsePage_(requestId, true);
  } catch (error) {
    console.error('Unable to save website lead:', error);
    return responsePage_(requestId, false);
  }
}

function cleanText_(value, maxLength) {
  return String(value || '').replace(/\u0000/g, '').trim().slice(0, maxLength);
}

function safeCell_(value, maxLength) {
  var text = cleanText_(value, maxLength);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function responsePage_(requestId, ok) {
  var message = JSON.stringify({
    source: 'ns-infrastructure-leads',
    requestId: requestId,
    ok: ok
  });
  var html = '<!doctype html><html><body><script>window.parent.postMessage(' +
    message +
    ', "*");</script></body></html>';

  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
