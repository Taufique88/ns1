# Google Sheets lead collection

The website's home, contact, and property callback forms can write submitted leads to a Google Sheet through a bound Apps Script Web App. The browser does not need Google account credentials.

## Create and deploy the receiver

1. Create a Google Sheet for website inquiries.
2. In that Sheet, open **Extensions > Apps Script**.
3. Replace the editor contents with `google-apps-script/Code.gs` from this project, then save.
4. Choose **Deploy > New deployment > Web app**.
5. Set **Execute as** to your account and **Who has access** to **Anyone**, then deploy and authorize the script.
6. The deployed Web App URL is configured in `js/google-sheets-config.js`. If you create a new deployment with a different URL, update `webAppUrl` there.
7. Publish the website. A `Leads` tab is created automatically when the first valid form is submitted.

The receiver appends the submission time, form name, first and last name, contact details, address, property type, preferred location, budget, required/selected area in sq ft, timeframe, selected property, callback time (for callback requests), message, consent, and page URL. Phone and both name fields are checked server-side, formula-like text is escaped, and a hidden honeypot rejects simple bot submissions.

The home and contact forms require first name, last name, 10-digit phone, email, address, property type, location, that property's budget range, exact required area in sq ft, buying timeframe, a short requirement message, and contact consent. A property callback requires first name, last name, phone, email, callback time, a short message, and consent; the selected listing details are added automatically.

The Web App endpoint must be publicly reachable and deployed with the current `google-apps-script/Code.gs` receiver to accept the website's full inquiry and callback payloads. Keep the spreadsheet private, do not add Google account credentials or service-account keys to website code, and review submissions for spam. Test with a real submission after deployment; Apps Script and Google Sheets quotas apply.

Until the `/exec` URL is configured, forms show a setup error instead of pretending that a lead was delivered.
