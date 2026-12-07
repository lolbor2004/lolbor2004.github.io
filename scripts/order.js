(function (global) {
  'use strict';

  function formatPhone(raw) {
    var digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    if (digits[0] === '8') digits = '7' + digits.slice(1);
    if (digits[0] !== '7') digits = '7' + digits;
    digits = digits.slice(0, 11);

    var out = '+7';
    if (digits.length > 1) out += ' (' + digits.slice(1, 4);
    if (digits.length >= 4) out += ') ' + digits.slice(4, 7);
    if (digits.length >= 7) out += '-' + digits.slice(7, 9);
    if (digits.length >= 9) out += '-' + digits.slice(9, 11);
    return out;
  }

  function getSizePrice(bouquet, size) {
    var sizes = global.Pionovaya.data.sizes;
    var factor = sizes[size] ? sizes[size].factor : 1;
    return Math.round((bouquet.price * factor) / 50) * 50;
  }

  function initOrder() {
    var select = document.getElementById('bouquetSelect');
    var sizeSelect = document.getElementById('bouquetSizeSelect');
    var pickRow = document.getElementById('bouquetPickRow');
    var form = document.getElementById('orderForm');
    var nameInput = document.getElementById('orderName');
    var phoneInput = document.getElementById('orderPhone');
    var errorBox = document.getElementById('orderError');
    var okBox = document.getElementById('orderSuccess');
    var okNumber = document.getElementById('orderNumber');
    var okDetails = document.getElementById('orderSuccessDetails');
    var orderSection = document.getElementById('order');
    var summaryBox = document.getElementById('orderSummary');
    var summaryItems = document.getElementById('orderSummaryItems');
    var summaryTotal = document.getElementById('orderSummaryTotal');
    var deliveryRadios = document.querySelectorAll('input[name="deliveryType"]');
    var slotRadios = document.querySelectorAll('input[name="deliverySlot"]');
    var slotGroup = document.getElementById('deliverySlotGroup');
    var addressRow = document.getElementById('addressField');
    var commentInput = document.getElementById('orderComment');
    var cardPreview = document.getElementById('cardPreview');
    var cardPreviewText = document.getElementById('cardPreviewText');

    var analytics = global.Pionovaya.analytics;
    var cart = global.Pionovaya.cart;

    if (select && global.Pionovaya.data) {
      var opts = ['<option value="">Выберите букет (или добавьте в корзину)</option>'];
      global.Pionovaya.data.bouquets.forEach(function (b) {
        opts.push('<option value="' + b.name + '">' + b.name + ' — от ' + cart.formatPrice(getSizePrice(b, 'S')) + '</option>');
      });
      select.innerHTML = opts.join('');
    }

    function showError(msg) {
      if (!errorBox) return;
      errorBox.textContent = msg;
      errorBox.hidden = !msg;
    }

    function getDeliveryType() {
      var checked = document.querySelector('input[name="deliveryType"]:checked');
      return checked ? checked.value : 'courier';
    }

    function getDeliverySlot() {
      var checked = document.querySelector('input[name="deliverySlot"]:checked');
      return checked ? checked.value : 'Ближайшие 90 мин';
    }

    function updateSummary() {
      if (!summaryBox || !summaryItems || !summaryTotal) return;
      var cartState = cart.getState();
      var deliveryType = getDeliveryType();
      var deliveryCfg = global.Pionovaya.data.delivery;

      if (addressRow) addressRow.hidden = deliveryType === 'pickup';
      if (slotGroup) slotGroup.hidden = deliveryType === 'pickup';

      var hasCart = cartState.items.length > 0;
      if (pickRow) pickRow.hidden = hasCart;

      var subtotal = 0;
      var discount = 0;
      var lines = [];

      if (hasCart) {
        if (select) select.required = false;
        subtotal = cartState.subtotal;
        discount = cartState.discount;
        lines = cartState.items.map(function (it) {
          return it.name + ' (' + it.size + ') × ' + it.qty + ' — ' + cart.formatPrice(it.price * it.qty);
        });
      } else {
        if (select) select.required = true;
        var chosenName = select ? select.value : '';
        var chosenSize = sizeSelect ? sizeSelect.value : 'M';
        var found = global.Pionovaya.data.bouquets.find(function (b) { return b.name === chosenName; });
        if (found) {
          var unitPrice = getSizePrice(found, chosenSize);
          subtotal = unitPrice;
          if (cartState.promoCode && global.Pionovaya.data.promos[cartState.promoCode]) {
            var pr = global.Pionovaya.data.promos[cartState.promoCode];
            if (pr.type === 'percent') discount = Math.round((subtotal * pr.value) / 100);
          }
          lines = [found.name + ' (' + chosenSize + ') — ' + cart.formatPrice(unitPrice)];
        }
      }

      if (lines.length === 0) {
        summaryBox.hidden = true;
        return;
      }

      var afterDiscount = Math.max(0, subtotal - discount);
      var deliveryFee = 0;
      if (deliveryType === 'courier' && !cartState.promoFreeDelivery && afterDiscount < deliveryCfg.freeFrom) {
        deliveryFee = deliveryCfg.fee;
      }

      summaryBox.hidden = false;
      var discountHtml = discount > 0
        ? '<li class="summary-discount">Скидка (' + cartState.promoCode + '): −' + cart.formatPrice(discount) + '</li>'
        : '';

      summaryItems.innerHTML = lines.map(function (l) {
        return '<li>' + l + '</li>';
      }).join('') +
        discountHtml +
        '<li class="summary-delivery">Получение (' +
          (deliveryType === 'pickup' ? 'самовывоз' : 'курьер · ' + getDeliverySlot()) +
        '): ' + (deliveryFee === 0 ? 'Бесплатно' : cart.formatPrice(deliveryFee)) + '</li>';

      summaryTotal.textContent = cart.formatPrice(afterDiscount + deliveryFee);
    }

    if (cart) cart.subscribe(updateSummary);
    if (select) select.addEventListener('change', updateSummary);
    if (sizeSelect) sizeSelect.addEventListener('change', updateSummary);
    deliveryRadios.forEach(function (r) { r.addEventListener('change', updateSummary); });
    slotRadios.forEach(function (r) { r.addEventListener('change', updateSummary); });

    if (phoneInput) {
      phoneInput.addEventListener('input', function () {
        phoneInput.value = formatPhone(phoneInput.value);
      });
    }

    if (commentInput && cardPreview && cardPreviewText) {
      commentInput.addEventListener('input', function () {
        var val = commentInput.value.trim();
        cardPreview.hidden = !val;
        cardPreviewText.textContent = val;
      });
    }

    function selectBouquet(name, size) {
      if (select) select.value = name;
      if (sizeSelect && size) sizeSelect.value = size;
      updateSummary();
      if (analytics) {
        analytics.reachGoal('choose_bouquet', { bouquet: name, size: size || 'M' });
      }
      if (orderSection) {
        orderSection.scrollIntoView({ behavior: 'smooth' });
      }
      if (okBox) okBox.hidden = true;
      showError('');
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        showError('');

        var cartState = cart.getState();
        var hasCart = cartState.items.length > 0;
        var chosenName = select ? select.value : '';
        var nameVal = nameInput ? nameInput.value.trim() : '';
        var phoneDigits = phoneInput ? phoneInput.value.replace(/\D/g, '') : '';

        if (!hasCart && !chosenName) {
          showError('Выберите букет из списка или добавьте его в корзину.');
          if (select) select.focus();
          return;
        }
        if (!nameVal) {
          showError('Укажите ваше имя, чтобы мы знали, как к вам обратиться.');
          if (nameInput) nameInput.focus();
          return;
        }
        if (phoneDigits.length < 11) {
          showError('Введите корректный номер телефона полностью (+7 XXX XXX-XX-XX).');
          if (phoneInput) phoneInput.focus();
          return;
        }

        var orderId = 'PN-' + Math.floor(1000 + Math.random() * 9000);
        var products = [];

        if (hasCart) {
          products = cartState.items.map(function (it) {
            return { id: it.id, name: it.name + ' (' + it.size + ')', price: it.price, quantity: it.qty };
          });
        } else {
          var chosenSize = sizeSelect ? sizeSelect.value : 'M';
          var single = global.Pionovaya.data.bouquets.find(function (b) { return b.name === chosenName; });
          if (single) {
            products = [{
              id: single.id,
              name: single.name + ' (' + chosenSize + ')',
              price: getSizePrice(single, chosenSize),
              quantity: 1
            }];
          }
        }

        var revenue = products.reduce(function (s, p) { return s + p.price * p.quantity; }, 0);
        if (cartState.discount > 0) revenue = Math.max(0, revenue - cartState.discount);

        if (analytics) {
          analytics.reachGoal('send_order', { order_id: orderId, revenue: revenue });
          if (products.length > 0) {
            analytics.pushEcommerce('purchase', products, { id: orderId, revenue: revenue });
          }
        }

        if (okNumber) okNumber.textContent = '#' + orderId;
        if (okDetails) {
          okDetails.textContent = nameVal + ', мы получили заявку и перезвоним в течение 10 минут для подтверждения.';
        }
        if (okBox) okBox.hidden = false;
        if (cardPreview) cardPreview.hidden = true;

        form.reset();
        cart.clear();
        updateSummary();
      });

      form.addEventListener('input', function () {
        if (okBox && !okBox.hidden) okBox.hidden = true;
        if (errorBox && !errorBox.hidden) showError('');
      });
    }

    global.Pionovaya.order = {
      selectBouquet: selectBouquet
    };
  }

  global.Pionovaya = global.Pionovaya || {};
  global.Pionovaya.initOrder = initOrder;
})(window);
