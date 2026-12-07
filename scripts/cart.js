(function (global) {
  'use strict';

  var STORAGE_KEY = 'pionovaya_cart_v1';
  var PROMO_KEY = 'pionovaya_promo_v1';
  var items = [];
  var promoCode = '';
  var listeners = [];

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) items = parsed;
      }
      var savedPromo = localStorage.getItem(PROMO_KEY);
      if (savedPromo && global.Pionovaya && global.Pionovaya.data && global.Pionovaya.data.promos[savedPromo]) {
        promoCode = savedPromo;
      }
    } catch (e) {
      items = [];
      promoCode = '';
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      if (promoCode) {
        localStorage.setItem(PROMO_KEY, promoCode);
      } else {
        localStorage.removeItem(PROMO_KEY);
      }
    } catch (e) {}
  }

  function notify() {
    save();
    var state = getState();
    listeners.forEach(function (fn) {
      fn(state);
    });
  }

  function getState() {
    var data = global.Pionovaya.data;
    var deliveryCfg = data.delivery;
    var count = items.reduce(function (sum, it) { return sum + it.qty; }, 0);
    var subtotal = items.reduce(function (sum, it) { return sum + it.price * it.qty; }, 0);

    var promoObj = promoCode && data.promos ? data.promos[promoCode] : null;
    var discount = 0;
    if (promoObj && promoObj.type === 'percent' && subtotal > 0) {
      discount = Math.round((subtotal * promoObj.value) / 100);
    }

    var afterDiscount = Math.max(0, subtotal - discount);
    var promoFreeDelivery = Boolean(promoObj && promoObj.type === 'free_delivery');
    var isFreeDelivery = afterDiscount >= deliveryCfg.freeFrom || subtotal === 0 || promoFreeDelivery;
    var remainingForFree = promoFreeDelivery ? 0 : Math.max(0, deliveryCfg.freeFrom - afterDiscount);
    var deliveryFee = isFreeDelivery ? 0 : deliveryCfg.fee;

    return {
      items: items.slice(),
      count: count,
      subtotal: subtotal,
      discount: discount,
      promoCode: promoObj ? promoCode : '',
      promoLabel: promoObj ? promoObj.label : '',
      promoFreeDelivery: promoFreeDelivery,
      deliveryFee: deliveryFee,
      total: afterDiscount + deliveryFee,
      isFreeDelivery: isFreeDelivery,
      remainingForFree: remainingForFree,
      freeFrom: deliveryCfg.freeFrom
    };
  }

  var SECRET_PROMOS = ['FREE100', 'SKIDKA100', '100%', 'RICK', 'FREEALL'];

  function applyPromo(rawCode) {
    var code = String(rawCode || '').trim().toUpperCase();
    var promos = global.Pionovaya.data.promos || {};
    if (!code) {
      promoCode = '';
      notify();
      return { ok: true, cleared: true, message: 'Промокод сброшен' };
    }
    if (SECRET_PROMOS.indexOf(code) !== -1) {
      if (global.Pionovaya.ui && global.Pionovaya.ui.openEasterEgg) {
        global.Pionovaya.ui.openEasterEgg();
      }
      return { ok: true, message: 'Скидка 100% активирована ;)' };
    }
    if (!promos[code]) {
      return { ok: false, message: 'Промокод не найден. Попробуйте VESNA10 или FREE' };
    }
    promoCode = code;
    notify();
    if (code === 'FREE' && global.Pionovaya.ui && global.Pionovaya.ui.openEasterEgg) {
      global.Pionovaya.ui.openEasterEgg();
    }
    if (global.Pionovaya.analytics) {
      global.Pionovaya.analytics.reachGoal('apply_promo', { code: code });
    }
    return { ok: true, message: promos[code].label };
  }

  function addItem(bouquet, size) {
    var safeSize = size && global.Pionovaya.data.sizes[size] ? size : 'M';
    var key = bouquet.id + '_' + safeSize;
    var mult = global.Pionovaya.data.sizes[safeSize].factor;
    var unitPrice = Math.round((bouquet.price * mult) / 50) * 50;
    var existing = items.find(function (it) { return it.key === key; });

    if (existing) {
      existing.qty += 1;
    } else {
      items.push({
        key: key,
        id: bouquet.id,
        name: bouquet.name,
        size: safeSize,
        price: unitPrice,
        image: bouquet.image,
        qty: 1
      });
    }

    if (global.Pionovaya.analytics) {
      global.Pionovaya.analytics.reachGoal('add_to_cart', {
        bouquet: bouquet.name,
        size: safeSize,
        price: unitPrice
      });
      global.Pionovaya.analytics.pushEcommerce('add', [{
        id: bouquet.id,
        name: bouquet.name + ' (' + safeSize + ')',
        price: unitPrice,
        category: bouquet.categoryLabel,
        quantity: 1
      }]);
    }

    notify();
    if (global.Pionovaya.ui && global.Pionovaya.ui.toast) {
      global.Pionovaya.ui.toast('«' + bouquet.name + '» (' + safeSize + ') добавлен в корзину');
    }
  }

  function updateQty(key, delta) {
    var idx = items.findIndex(function (it) { return it.key === key; });
    if (idx === -1) return;
    var target = items[idx];
    target.qty += delta;

    if (delta < 0 && global.Pionovaya.analytics) {
      global.Pionovaya.analytics.pushEcommerce('remove', [{
        id: target.id,
        name: target.name + ' (' + target.size + ')',
        price: target.price,
        quantity: Math.abs(delta)
      }]);
    } else if (delta > 0 && global.Pionovaya.analytics) {
      global.Pionovaya.analytics.pushEcommerce('add', [{
        id: target.id,
        name: target.name + ' (' + target.size + ')',
        price: target.price,
        quantity: delta
      }]);
    }

    if (target.qty <= 0) {
      items.splice(idx, 1);
    }
    notify();
  }

  function clear() {
    items = [];
    promoCode = '';
    notify();
  }

  function subscribe(fn) {
    listeners.push(fn);
    fn(getState());
  }

  function formatPrice(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
  }

  function initDrawer() {
    var drawer = document.getElementById('cartDrawer');
    var backdrop = document.getElementById('cartBackdrop');
    var listEl = document.getElementById('cartItems');
    var emptyEl = document.getElementById('cartEmpty');
    var footerEl = document.getElementById('cartFooter');
    var subtotalEl = document.getElementById('cartSubtotal');
    var discountRow = document.getElementById('cartDiscountRow');
    var discountEl = document.getElementById('cartDiscount');
    var deliveryEl = document.getElementById('cartDelivery');
    var totalEl = document.getElementById('cartTotal');
    var progressFill = document.getElementById('deliveryProgressFill');
    var progressText = document.getElementById('deliveryProgressText');
    var badges = document.querySelectorAll('.cart-count');
    var promoForm = document.getElementById('promoForm');
    var promoInput = document.getElementById('promoInput');
    var promoStatus = document.getElementById('promoStatus');

    function openDrawer() {
      if (!drawer || !backdrop) return;
      drawer.classList.add('open');
      backdrop.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.classList.add('no-scroll');
      if (global.Pionovaya.analytics) {
        global.Pionovaya.analytics.reachGoal('open_cart');
      }
    }

    function closeDrawer() {
      if (!drawer || !backdrop) return;
      drawer.classList.remove('open');
      backdrop.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('no-scroll');
    }

    document.querySelectorAll('[data-open-cart]').forEach(function (btn) {
      btn.addEventListener('click', openDrawer);
    });
    document.querySelectorAll('[data-close-cart]').forEach(function (btn) {
      btn.addEventListener('click', closeDrawer);
    });
    if (backdrop) {
      backdrop.addEventListener('click', closeDrawer);
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer && drawer.classList.contains('open')) {
        closeDrawer();
      }
    });

    var checkoutBtn = document.getElementById('cartCheckoutBtn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', function () {
        closeDrawer();
        var orderEl = document.getElementById('order');
        if (orderEl) orderEl.scrollIntoView({ behavior: 'smooth' });
      });
    }

    if (promoForm && promoInput) {
      promoForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = applyPromo(promoInput.value);
        if (promoStatus) {
          promoStatus.textContent = res.message;
          promoStatus.className = 'promo-status ' + (res.ok ? 'is-ok' : 'is-err');
        }
      });
    }

    document.querySelectorAll('[data-quick-promo]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var code = chip.getAttribute('data-quick-promo');
        if (promoInput) promoInput.value = code;
        var res = applyPromo(code);
        if (promoStatus) {
          promoStatus.textContent = res.message;
          promoStatus.className = 'promo-status ' + (res.ok ? 'is-ok' : 'is-err');
        }
      });
    });

    if (listEl) {
      listEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-qty-delta]');
        if (!btn) return;
        updateQty(btn.getAttribute('data-key'), Number(btn.getAttribute('data-qty-delta')));
      });
    }

    subscribe(function (state) {
      badges.forEach(function (b) {
        b.textContent = String(state.count);
        b.classList.toggle('has-items', state.count > 0);
      });

      if (progressFill && progressText) {
        var netSubtotal = Math.max(0, state.subtotal - state.discount);
        var pct = state.promoFreeDelivery ? 100 : Math.min(100, Math.round((netSubtotal / state.freeFrom) * 100));
        progressFill.style.width = pct + '%';
        if (state.subtotal === 0) {
          progressText.textContent = 'Бесплатная доставка при заказе от ' + formatPrice(state.freeFrom);
        } else if (state.remainingForFree > 0) {
          progressText.textContent = 'До бесплатной доставки осталось ' + formatPrice(state.remainingForFree);
        } else {
          progressText.textContent = 'Бесплатная доставка активирована!';
        }
      }

      if (promoInput && state.promoCode && promoInput.value !== state.promoCode) {
        promoInput.value = state.promoCode;
      }
      if (promoStatus && state.promoLabel && !promoStatus.textContent) {
        promoStatus.textContent = state.promoLabel;
        promoStatus.className = 'promo-status is-ok';
      }

      if (!listEl || !emptyEl || !footerEl) return;

      if (state.items.length === 0) {
        listEl.innerHTML = '';
        emptyEl.hidden = false;
        footerEl.hidden = true;
        return;
      }

      emptyEl.hidden = true;
      footerEl.hidden = false;

      listEl.innerHTML = state.items.map(function (it) {
        return (
          '<li class="cart-item">' +
            '<img src="' + it.image + '" alt="' + it.name + '" width="64" height="55" loading="lazy">' +
            '<div class="cart-item-info">' +
              '<div class="cart-item-title">' + it.name + ' <span class="size-pill">' + it.size + '</span></div>' +
              '<div class="cart-item-price">' + formatPrice(it.price * it.qty) + '</div>' +
            '</div>' +
            '<div class="qty-ctrl">' +
              '<button type="button" aria-label="Уменьшить" data-key="' + it.key + '" data-qty-delta="-1">−</button>' +
              '<span>' + it.qty + '</span>' +
              '<button type="button" aria-label="Увеличить" data-key="' + it.key + '" data-qty-delta="1">+</button>' +
            '</div>' +
          '</li>'
        );
      }).join('');

      if (subtotalEl) subtotalEl.textContent = formatPrice(state.subtotal);
      if (discountRow && discountEl) {
        discountRow.hidden = state.discount <= 0;
        discountEl.textContent = '−' + formatPrice(state.discount);
      }
      if (deliveryEl) deliveryEl.textContent = state.deliveryFee === 0 ? 'Бесплатно' : formatPrice(state.deliveryFee);
      if (totalEl) totalEl.textContent = formatPrice(state.total);
    });
  }

  load();

  global.Pionovaya = global.Pionovaya || {};
  global.Pionovaya.cart = {
    addItem: addItem,
    updateQty: updateQty,
    applyPromo: applyPromo,
    clear: clear,
    getState: getState,
    subscribe: subscribe,
    formatPrice: formatPrice,
    initDrawer: initDrawer
  };
})(window);
