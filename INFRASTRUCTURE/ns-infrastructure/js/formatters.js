(function (global) {
  global.nsFormatPrice = function (value) {
    var price = String(value == null ? '' : value).trim();
    if (!price) return '';

    var numericPrice = price.replace(/[₹,\s]/g, '');
    if (!/^\d+(?:\.\d+)?$/.test(numericPrice)) return price;

    var amount = Number(numericPrice);
    if (!Number.isFinite(amount)) return price;

    return '₹\u00a0' + new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 2
    }).format(amount);
  };
})(window);
