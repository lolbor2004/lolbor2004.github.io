(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var app = global.Pionovaya || {};

    if (app.analytics) app.analytics.bindGoalTriggers();
    if (app.cart) app.cart.initDrawer();
    if (app.initCatalog) app.initCatalog();
    if (app.initOrder) app.initOrder();
    if (app.ui) {
      app.ui.initTheme();
      app.ui.initMenu();
      app.ui.initScrollSpy();
      app.ui.initScrollProgress();
      app.ui.initCounters();
      app.ui.initReveal();
      app.ui.initReviews();
      app.ui.initMapPicker();
    }
  });
})(window);
