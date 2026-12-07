(function (global) {
  'use strict';

  var METRIKA_ID = 114933119;
  global.dataLayer = global.dataLayer || [];

  function reachGoal(name, params) {
    if (!name) return;
    try {
      if (typeof global.ym === 'function') {
        if (params) {
          global.ym(METRIKA_ID, 'reachGoal', name, params);
        } else {
          global.ym(METRIKA_ID, 'reachGoal', name);
        }
      }
    } catch (e) {}
  }

  function pushEcommerce(actionType, products, actionField) {
    try {
      var payload = { ecommerce: { currencyCode: 'RUB' } };
      payload.ecommerce[actionType] = { products: products };
      if (actionField) {
        payload.ecommerce[actionType].actionField = actionField;
      }
      global.dataLayer.push(payload);
    } catch (e) {}
  }

  function bindGoalTriggers() {
    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-goal]');
      if (!trigger) return;
      reachGoal(trigger.getAttribute('data-goal'));
    });
  }

  global.Pionovaya = global.Pionovaya || {};
  global.Pionovaya.analytics = {
    id: METRIKA_ID,
    reachGoal: reachGoal,
    pushEcommerce: pushEcommerce,
    bindGoalTriggers: bindGoalTriggers
  };
})(window);
