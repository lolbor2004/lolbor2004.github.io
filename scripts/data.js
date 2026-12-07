(function (global) {
  'use strict';

  var BOUQUETS = [
    {
      id: 'utro-v-sadu',
      name: 'Утро в саду',
      category: 'romantic',
      categoryLabel: 'Романтика',
      badge: 'Хит продаж',
      price: 3200,
      popularRank: 1,
      image: 'assets/img/bouquet-utro.webp',
      composition: 'Пионовидные розы, эвкалипт, садовая гвоздика.',
      description: 'Воздушная романтичная композиция с тонким ароматом пионовидных роз и свежего эвкалипта. Бутоны полностью раскрываются на 2-й день.',
      careTip: 'Подрезайте стебли под углом 45° раз в 2 дня и держите в прохладной воде.',
      occasions: ['date', 'birthday'],
      stems: '15 стеблей',
      sizeNote: 'Высота 45 см'
    },
    {
      id: 'solnechniy-den',
      name: 'Солнечный день',
      category: 'bright',
      categoryLabel: 'Яркие',
      badge: 'Свежий завоз',
      price: 2600,
      popularRank: 3,
      image: 'assets/img/bouquet-solnce.webp',
      composition: 'Ранункулюсы, мимоза, пшеничные колосья.',
      description: 'Тёплый солнечный букет, который мгновенно поднимает настроение. Идеален для поздравления коллег, друзей или яркого сюрприза без повода.',
      careTip: 'Любит невысокий уровень чистой воды (до 10 см) и рассеянный свет.',
      occasions: ['just', 'birthday'],
      stems: '13 стеблей',
      sizeNote: 'Высота 40 см'
    },
    {
      id: 'tihaya-botanika',
      name: 'Тихая ботаника',
      category: 'gentle',
      categoryLabel: 'Нежные',
      badge: '',
      price: 2900,
      popularRank: 4,
      image: 'assets/img/bouquet-botanika.webp',
      composition: 'Белые тюльпаны, папоротник, веточки фисташки.',
      description: 'Скандинавский минимализм в современной флористике: чистые белые линии и сочная ботаническая зелень без лишней мишуры.',
      careTip: 'Тюльпаны любят ледяную воду и продолжают расти в вазе на 2–3 см.',
      occasions: ['just', 'date'],
      stems: '17 стеблей',
      sizeNote: 'Высота 42 см'
    },
    {
      id: 'vecherniy-barhat',
      name: 'Вечерний бархат',
      category: 'premium',
      categoryLabel: 'Премиум',
      badge: 'Выбор флориста',
      price: 4500,
      popularRank: 2,
      image: 'assets/img/bouquet-barhat.webp',
      composition: 'Лизиантус, анемоны, тёмные астильбы.',
      description: 'Глубокие винные и сливовые оттенки в дизайнерской матовой упаковке с золотой лентой. Выглядит статусно и запоминается с первого взгляда.',
      careTip: 'Используйте прилагаемую подкормку Chrysal — астильба и лизиантус простоят до 8 дней.',
      occasions: ['special', 'date'],
      stems: '19 стеблей',
      sizeNote: 'Высота 50 см'
    },
    {
      id: 'polevaya-pesnya',
      name: 'Полевая песня',
      category: 'bright',
      categoryLabel: 'Яркие',
      badge: 'Лёгкий букет',
      price: 2200,
      popularRank: 5,
      image: 'assets/img/bouquet-pole.webp',
      composition: 'Ромашки, васильки, клевер, душистый горошек.',
      description: 'Живая летняя композиция, словно только что собранная на утреннем лугу. Лёгкий медово-травяной аромат и искренняя нежность.',
      careTip: 'Меняйте воду каждый день и держите подальше от прямых лучей солнца.',
      occasions: ['just', 'birthday'],
      stems: '15 стеблей',
      sizeNote: 'Высота 38 см'
    },
    {
      id: 'belaya-gostinaya',
      name: 'Белая гостиная',
      category: 'premium',
      categoryLabel: 'Премиум',
      badge: 'Бесплатная доставка',
      price: 5400,
      popularRank: 6,
      image: 'assets/img/bouquet-belaya.webp',
      composition: 'Гортензия, белые розы, зелень оливы.',
      description: 'Пышный интерьерный букет с крупной шапкой гортензии и благородной оливой. Доставляется бесплатно в защитном транспортировочном боксе.',
      careTip: 'Гортензия пьёт много воды — подливайте свежую воду ежедневно и опрыскивайте соцветия.',
      occasions: ['special', 'birthday'],
      stems: '21 стебель',
      sizeNote: 'Высота 55 см'
    }
  ];

  var SIZE_MULTIPLIERS = {
    S: { label: 'S', factor: 0.85, note: 'Компактный' },
    M: { label: 'M', factor: 1, note: 'Стандарт' },
    L: { label: 'L', factor: 1.35, note: 'Пышный' }
  };

  var PROMO_CODES = {
    VESNA10: { type: 'percent', value: 10, label: '−10% по промокоду VESNA10' },
    FIRST10: { type: 'percent', value: 10, label: '−10% на первый заказ' },
    FREE: { type: 'free_delivery', value: 0, label: 'Бесплатная доставка по промокоду FREE' }
  };

  var REVIEWS = [
    {
      author: 'Алина Соколова',
      bouquet: 'Утро в саду (M)',
      rating: 5,
      text: 'Привезли примерно за час, перед отправкой скинули фото в телеграм. Розы полностью раскрылись на следующий день и простояли больше недели.'
    },
    {
      author: 'Дмитрий Волков',
      bouquet: 'Вечерний бархат (L)',
      rating: 5,
      text: 'Брал жене на годовщину. Букет вживую даже пышнее, чем на фото, аккуратно упакован, курьер не опоздал.'
    },
    {
      author: 'Екатерина Морозова',
      bouquet: 'Тихая ботаника (M)',
      rating: 5,
      text: 'Нравится, что букеты без лишней плёнки и блёсток — только живые цветы и зелень. Вложили памятку и пакетик с подкормкой.'
    },
    {
      author: 'Максим Лебедев',
      bouquet: 'Белая гостиная (M)',
      rating: 5,
      text: 'Сразу понятная итоговая цена и бесплатная доставка. Перезвонили через пять минут, привезли точно ко времени.'
    }
  ];

  var DELIVERY_CONFIG = {
    fee: 300,
    freeFrom: 4000
  };

  global.Pionovaya = global.Pionovaya || {};
  global.Pionovaya.data = {
    bouquets: BOUQUETS,
    sizes: SIZE_MULTIPLIERS,
    promos: PROMO_CODES,
    reviews: REVIEWS,
    delivery: DELIVERY_CONFIG
  };
})(window);
