(function (global) {
  'use strict';

  var FAV_KEY = 'pionovaya_favs_v1';
  var activeCategory = 'all';
  var activeSort = 'popular';
  var searchQuery = '';
  var selectedSizes = {};
  var favorites = [];
  var modalBouquetId = null;

  function loadFavs() {
    try {
      var raw = localStorage.getItem(FAV_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) favorites = parsed;
      }
    } catch (e) {
      favorites = [];
    }
  }

  function saveFavs() {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
    } catch (e) {}
  }

  function isFav(id) {
    return favorites.indexOf(id) !== -1;
  }

  function toggleFav(id) {
    var idx = favorites.indexOf(id);
    if (idx === -1) {
      favorites.push(id);
      if (global.Pionovaya.ui) global.Pionovaya.ui.toast('Добавлено в избранное ♥');
    } else {
      favorites.splice(idx, 1);
      if (global.Pionovaya.ui) global.Pionovaya.ui.toast('Удалено из избранного');
    }
    saveFavs();
    updateFavBadge();
    renderCards();
    if (modalBouquetId === id) renderModalContent(id);
  }

  function updateFavBadge() {
    var el = document.getElementById('favCount');
    if (el) el.textContent = favorites.length ? ' (' + favorites.length + ')' : '';
  }

  function getPrice(bouquet, size) {
    var safeSize = size && global.Pionovaya.data.sizes[size] ? size : 'M';
    var factor = global.Pionovaya.data.sizes[safeSize].factor;
    return Math.round((bouquet.price * factor) / 50) * 50;
  }

  function formatPrice(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
  }

  function renderCards() {
    var grid = document.getElementById('catalogGrid');
    if (!grid) return;

    var q = searchQuery.trim().toLowerCase();
    var list = global.Pionovaya.data.bouquets.filter(function (b) {
      var catMatch =
        activeCategory === 'all' ||
        (activeCategory === 'favorites' ? isFav(b.id) : b.category === activeCategory);
      if (!catMatch) return false;
      if (!q) return true;
      var haystack = (b.name + ' ' + b.composition + ' ' + b.categoryLabel + ' ' + (b.badge || '')).toLowerCase();
      return haystack.indexOf(q) !== -1;
    });

    list.sort(function (a, b) {
      var priceA = getPrice(a, selectedSizes[a.id] || 'M');
      var priceB = getPrice(b, selectedSizes[b.id] || 'M');
      if (activeSort === 'price-asc') return priceA - priceB;
      if (activeSort === 'price-desc') return priceB - priceA;
      return a.popularRank - b.popularRank;
    });

    if (list.length === 0) {
      grid.innerHTML =
        '<div class="catalog-empty">' +
          '<p>' + (activeCategory === 'favorites'
            ? 'В избранном пока нет букетов. Нажмите ♥ на понравившейся композиции.'
            : 'По вашему запросу ничего не найдено. Попробуйте сбросить фильтр или изменить поиск.') + '</p>' +
          '<button type="button" class="btn btn-sm alt" id="resetCatalogBtn">Показать все букеты</button>' +
        '</div>';
      return;
    }

    grid.innerHTML = list.map(function (b) {
      var size = selectedSizes[b.id] || 'M';
      var price = getPrice(b, size);
      var fav = isFav(b.id);
      var badgeHtml = b.badge ? '<span class="card-badge">' + b.badge + '</span>' : '';

      var sizeBtns = ['S', 'M', 'L'].map(function (sz) {
        var activeCls = sz === size ? ' is-active' : '';
        return '<button type="button" class="size-btn' + activeCls + '" data-size-pick="' + sz + '" data-id="' + b.id + '">' + sz + '</button>';
      }).join('');

      return (
        '<article class="card" data-bouquet-id="' + b.id + '">' +
          '<div class="pic">' +
            badgeHtml +
            '<button type="button" class="fav-btn' + (fav ? ' is-fav' : '') + '" data-fav-id="' + b.id + '" aria-label="' + (fav ? 'Убрать из избранного' : 'В избранное') + '" aria-pressed="' + fav + '">' + (fav ? '♥' : '♡') + '</button>' +
            '<img src="' + b.image + '" alt="Букет «' + b.name + '»" width="700" height="600" decoding="async" data-quick-view="' + b.id + '">' +
            '<button type="button" class="pic-zoom-hint" data-quick-view="' + b.id + '">Подробнее</button>' +
          '</div>' +
          '<div class="body">' +
            '<div class="card-meta">' +
              '<span class="card-cat">' + b.categoryLabel + '</span>' +
              '<span class="card-specs">' + b.stems + ' · ' + b.sizeNote + '</span>' +
            '</div>' +
            '<h3><button type="button" class="card-title-btn" data-quick-view="' + b.id + '">' + b.name + '</button></h3>' +
            '<p>' + b.composition + '</p>' +
            '<div class="card-size-row">' +
              '<span class="size-label">Размер:</span>' +
              '<div class="size-group" role="group" aria-label="Размер букета">' + sizeBtns + '</div>' +
            '</div>' +
            '<div class="card-foot">' +
              '<div class="price">' + formatPrice(price) + '</div>' +
              '<div class="card-actions">' +
                '<button type="button" class="btn btn-sm add-cart" data-id="' + b.id + '">В корзину</button>' +
                '<button type="button" class="btn btn-sm alt quick-pick" data-id="' + b.id + '">В 1 клик</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function renderModalContent(id) {
    var modal = document.getElementById('bouquetModal');
    var body = document.getElementById('modalBody');
    if (!modal || !body) return;

    var b = global.Pionovaya.data.bouquets.find(function (item) { return item.id === id; });
    if (!b) return;

    var size = selectedSizes[b.id] || 'M';
    var price = getPrice(b, size);
    var sizeInfo = global.Pionovaya.data.sizes[size];
    var fav = isFav(b.id);

    var sizeBtns = ['S', 'M', 'L'].map(function (sz) {
      var info = global.Pionovaya.data.sizes[sz];
      var activeCls = sz === size ? ' is-active' : '';
      return '<button type="button" class="size-btn size-btn-wide' + activeCls + '" data-modal-size="' + sz + '">' + sz + ' · ' + info.note + '</button>';
    }).join('');

    body.innerHTML =
      '<div class="modal-grid">' +
        '<div class="modal-media">' +
          (b.badge ? '<span class="card-badge">' + b.badge + '</span>' : '') +
          '<img src="' + b.image + '" alt="Букет «' + b.name + '»" width="700" height="600">' +
        '</div>' +
        '<div class="modal-info">' +
          '<div class="card-meta">' +
            '<span class="card-cat">' + b.categoryLabel + '</span>' +
            '<span class="card-specs">' + b.stems + ' · ' + b.sizeNote + '</span>' +
          '</div>' +
          '<h3>' + b.name + '</h3>' +
          '<p class="modal-desc">' + b.description + '</p>' +
          '<div class="modal-box"><strong>Состав:</strong> ' + b.composition + '</div>' +
          '<div class="modal-box modal-care"><strong>Совет флориста:</strong> ' + b.careTip + '</div>' +
          '<div class="modal-sizes">' +
            '<span class="size-label">Выберите размер (' + sizeInfo.note + '):</span>' +
            '<div class="size-group">' + sizeBtns + '</div>' +
          '</div>' +
          '<div class="modal-foot">' +
            '<div class="price">' + formatPrice(price) + '</div>' +
            '<div class="modal-actions">' +
              '<button type="button" class="btn" data-modal-add="' + b.id + '">В корзину</button>' +
              '<button type="button" class="btn alt" data-modal-quick="' + b.id + '">В 1 клик</button>' +
              '<button type="button" class="icon-btn' + (fav ? ' is-fav' : '') + '" data-modal-fav="' + b.id + '" aria-label="В избранное">' + (fav ? '♥' : '♡') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function openQuickView(id) {
    var modal = document.getElementById('bouquetModal');
    if (!modal) return;
    var b = global.Pionovaya.data.bouquets.find(function (item) { return item.id === id; });
    if (!b) return;

    modalBouquetId = id;
    renderModalContent(id);

    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }
    document.body.classList.add('no-scroll');

    if (global.Pionovaya.analytics) {
      global.Pionovaya.analytics.reachGoal('quick_view', { bouquet: b.name });
      global.Pionovaya.analytics.pushEcommerce('detail', [{
        id: b.id,
        name: b.name,
        price: getPrice(b, selectedSizes[b.id] || 'M'),
        category: b.categoryLabel
      }]);
    }
  }

  function closeQuickView() {
    var modal = document.getElementById('bouquetModal');
    if (!modal) return;
    if (typeof modal.close === 'function' && modal.open) {
      modal.close();
    } else {
      modal.removeAttribute('open');
    }
    modalBouquetId = null;
    document.body.classList.remove('no-scroll');
  }

  function initQuiz() {
    var occasionWrap = document.getElementById('quizOccasion');
    var budgetWrap = document.getElementById('quizBudget');
    var resultBox = document.getElementById('quizResult');
    if (!occasionWrap || !budgetWrap || !resultBox) return;

    var occasion = 'date';
    var budget = 'mid';

    function pickBest() {
      var list = global.Pionovaya.data.bouquets;
      var scored = list.map(function (b) {
        var score = 0;
        if (b.occasions && b.occasions.indexOf(occasion) !== -1) score += 3;
        if (budget === 'low' && b.price <= 3000) score += 2;
        if (budget === 'mid' && b.price >= 2800 && b.price <= 4500) score += 2;
        if (budget === 'high' && b.price >= 4000) score += 2;
        return { bouquet: b, score: score };
      });
      scored.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.bouquet.popularRank - b.bouquet.popularRank;
      });
      return scored[0].bouquet;
    }

    function renderRecommendation() {
      var best = pickBest();
      var size = budget === 'high' && best.price < 4000 ? 'L' : 'M';
      var price = getPrice(best, size);

      resultBox.innerHTML =
        '<img src="' + best.image + '" alt="' + best.name + '" width="88" height="76">' +
        '<div class="quiz-rec-info">' +
          '<span class="quiz-rec-tag">Рекомендуем · Размер ' + size + '</span>' +
          '<strong>' + best.name + ' — ' + formatPrice(price) + '</strong>' +
          '<p>' + best.composition + '</p>' +
        '</div>' +
        '<div class="quiz-rec-actions">' +
          '<button type="button" class="btn btn-sm" data-quiz-add="' + best.id + '" data-quiz-size="' + size + '">В корзину</button>' +
          '<button type="button" class="btn btn-sm alt" data-quick-view="' + best.id + '">Подробнее</button>' +
        '</div>';
    }

    occasionWrap.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-occasion]');
      if (!btn) return;
      occasion = btn.getAttribute('data-occasion');
      occasionWrap.querySelectorAll('[data-occasion]').forEach(function (el) {
        el.classList.toggle('is-active', el === btn);
      });
      renderRecommendation();
    });

    budgetWrap.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-budget]');
      if (!btn) return;
      budget = btn.getAttribute('data-budget');
      budgetWrap.querySelectorAll('[data-budget]').forEach(function (el) {
        el.classList.toggle('is-active', el === btn);
      });
      renderRecommendation();
    });

    resultBox.addEventListener('click', function (e) {
      var addBtn = e.target.closest('[data-quiz-add]');
      if (addBtn) {
        var bId = addBtn.getAttribute('data-quiz-add');
        var sz = addBtn.getAttribute('data-quiz-size') || 'M';
        var b = global.Pionovaya.data.bouquets.find(function (item) { return item.id === bId; });
        if (b && global.Pionovaya.cart) {
          global.Pionovaya.cart.addItem(b, sz);
        }
        return;
      }
      var viewBtn = e.target.closest('[data-quick-view]');
      if (viewBtn) {
        openQuickView(viewBtn.getAttribute('data-quick-view'));
      }
    });

    renderRecommendation();
  }

  function initCatalog() {
    var grid = document.getElementById('catalogGrid');
    var filters = document.getElementById('catalogFilters');
    var sortSelect = document.getElementById('catalogSort');
    var searchInput = document.getElementById('catalogSearch');
    var modal = document.getElementById('bouquetModal');

    loadFavs();
    updateFavBadge();
    renderCards();
    initQuiz();

    if (filters) {
      filters.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-filter]');
        if (!btn) return;
        activeCategory = btn.getAttribute('data-filter');
        filters.querySelectorAll('[data-filter]').forEach(function (el) {
          el.classList.toggle('is-active', el === btn);
          el.setAttribute('aria-pressed', String(el === btn));
        });
        renderCards();
        if (global.Pionovaya.analytics) {
          global.Pionovaya.analytics.reachGoal('filter_catalog', { category: activeCategory });
        }
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        activeSort = sortSelect.value;
        renderCards();
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        searchQuery = searchInput.value;
        renderCards();
      });
    }

    if (grid) {
      grid.addEventListener('click', function (e) {
        if (e.target.closest('#resetCatalogBtn')) {
          activeCategory = 'all';
          searchQuery = '';
          if (searchInput) searchInput.value = '';
          if (filters) {
            filters.querySelectorAll('[data-filter]').forEach(function (el) {
              var isAll = el.getAttribute('data-filter') === 'all';
              el.classList.toggle('is-active', isAll);
              el.setAttribute('aria-pressed', String(isAll));
            });
          }
          renderCards();
          return;
        }

        var favBtn = e.target.closest('[data-fav-id]');
        if (favBtn) {
          toggleFav(favBtn.getAttribute('data-fav-id'));
          return;
        }

        var viewBtn = e.target.closest('[data-quick-view]');
        if (viewBtn) {
          openQuickView(viewBtn.getAttribute('data-quick-view'));
          return;
        }

        var sizeBtn = e.target.closest('[data-size-pick]');
        if (sizeBtn) {
          var id = sizeBtn.getAttribute('data-id');
          selectedSizes[id] = sizeBtn.getAttribute('data-size-pick');
          renderCards();
          return;
        }

        var addBtn = e.target.closest('.add-cart');
        if (addBtn) {
          var bId = addBtn.getAttribute('data-id');
          var bouquet = global.Pionovaya.data.bouquets.find(function (item) { return item.id === bId; });
          if (bouquet && global.Pionovaya.cart) {
            global.Pionovaya.cart.addItem(bouquet, selectedSizes[bId] || 'M');
          }
          return;
        }

        var quickBtn = e.target.closest('.quick-pick');
        if (quickBtn) {
          var qId = quickBtn.getAttribute('data-id');
          var qBouquet = global.Pionovaya.data.bouquets.find(function (item) { return item.id === qId; });
          if (qBouquet && global.Pionovaya.order && global.Pionovaya.order.selectBouquet) {
            global.Pionovaya.order.selectBouquet(qBouquet.name, selectedSizes[qId] || 'M');
          }
        }
      });
    }

    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal || e.target.closest('[data-close-modal]')) {
          closeQuickView();
          return;
        }
        var sizeBtn = e.target.closest('[data-modal-size]');
        if (sizeBtn && modalBouquetId) {
          selectedSizes[modalBouquetId] = sizeBtn.getAttribute('data-modal-size');
          renderModalContent(modalBouquetId);
          renderCards();
          return;
        }
        var addBtn = e.target.closest('[data-modal-add]');
        if (addBtn) {
          var id = addBtn.getAttribute('data-modal-add');
          var b = global.Pionovaya.data.bouquets.find(function (item) { return item.id === id; });
          if (b && global.Pionovaya.cart) {
            global.Pionovaya.cart.addItem(b, selectedSizes[id] || 'M');
          }
          closeQuickView();
          return;
        }
        var quickBtn = e.target.closest('[data-modal-quick]');
        if (quickBtn) {
          var qId = quickBtn.getAttribute('data-modal-quick');
          var qb = global.Pionovaya.data.bouquets.find(function (item) { return item.id === qId; });
          closeQuickView();
          if (qb && global.Pionovaya.order && global.Pionovaya.order.selectBouquet) {
            global.Pionovaya.order.selectBouquet(qb.name, selectedSizes[qId] || 'M');
          }
          return;
        }
        var favBtn = e.target.closest('[data-modal-fav]');
        if (favBtn) {
          toggleFav(favBtn.getAttribute('data-modal-fav'));
        }
      });

      modal.addEventListener('cancel', function () {
        document.body.classList.remove('no-scroll');
        modalBouquetId = null;
      });
    }
  }

  global.Pionovaya = global.Pionovaya || {};
  global.Pionovaya.initCatalog = initCatalog;
})(window);
