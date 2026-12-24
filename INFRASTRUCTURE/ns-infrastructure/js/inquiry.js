document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('inquiryForm');
  if (!form) return;
  var propertyType = form.elements.type;
  var budgetLabel = form.querySelector('[data-budget-label]');

  function updateBudgetLabel() {
    if (!budgetLabel) return;
    budgetLabel.textContent = propertyType.value && propertyType.value !== 'Not sure yet'
      ? propertyType.value + ' budget range *'
      : 'Budget range *';
  }

  propertyType.addEventListener('change', updateBudgetLabel);
  updateBudgetLabel();

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    var firstName = form.firstName.value.trim();
    var lastName = form.lastName.value.trim();
    var phone = form.phone.value.trim();
    var type = form.type.value;
    var location = form.location.value.trim();
    var address = form.address.value.trim();
    var budget = form.budget.value;
    var size = form.size.value;
    var timeframe = form.timeframe.value;
    var message = form.message.value.trim();

    if (!firstName || !lastName || !phone || !form.email.value.trim() || !type || !location ||
        !address || !budget || !size || !timeframe || message.length < 10 || !form.consent.checked) {
      alert('Please complete every required field and agree to be contacted.');
      return;
    }

    var digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      alert('Please enter a valid 10-digit mobile number.');
      return;
    }

    var submitButton = form.querySelector('[type="submit"]');
    var originalLabel = submitButton ? submitButton.textContent : '';
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Sending…';
    }

    try {
      await window.nsSendLead({
        formType: 'Website inquiry',
        firstName: firstName,
        lastName: lastName,
        phone: phone,
        email: form.email.value.trim(),
        type: type,
        property: '',
        location: location,
        address: address,
        budget: budget,
        size: size,
        timeframe: timeframe,
        message: message,
        consent: form.consent.checked ? 'Yes' : 'No',
        page: window.location.href
      });
      window.location.href = 'thank-you.html';
    } catch (error) {
      console.error('Unable to send website inquiry:', error);
      alert(error.message || 'Your inquiry could not be sent. Please try again.');
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalLabel;
      }
    }
  });
});