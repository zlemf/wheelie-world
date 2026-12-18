/* =========================================================
   WHEELIE WORLD — данные магазина
   Здесь меняются контакты, категории и товары.
   ========================================================= */

window.STORE_CONFIG = {
  name: 'WHEELIE WORLD',
  telegram: 'wheelie_world',              // ник без @ → https://t.me/wheelie_world
  orderTelegram: 'w0rld_st0re',         // сюда приходят заказы (корзина, «Заказать в Telegram»)
  // Оплата переводом по СБП (клиент платит до отправки заказа)
  payment: {
    phone: '',
    bank: '',                             // например 'Т-Банк' — покажется клиенту
    name: ''                              // имя получателя, как его видно при переводе
  },
  instagram: 'https://instagram.com/world_store5',
  tiktok: 'https://www.tiktok.com/@wheelie_world1',
  currency: '₽',
  // Одно фото для ВСЕХ всплывающих окон. Замените файл — поменяется везде.
  popupImage: 'assets/img/popup.jpg'
};

/* Категории: id используется в товарах (поле category).
   soon: true → в категории написано «Скоро появится» (уберите, когда добавите товары) */
window.CATEGORIES = [
  { id: 'hoodies',     name: 'Кофты / лонгсливы', icon: 'hoodie' },
  { id: 'jeans',       name: 'Джинсы / штаны',   icon: 'jeans',  soon: true },
  { id: 'tshirts',     name: 'Футболки',          icon: 'tshirt', soon: true },
  { id: 'stickers',    name: 'Наклейки',          icon: 'sticker' },
  { id: 'keychains',   name: 'Брелки',            icon: 'keychain', soon: true }
];

/* Наборы размеров */
const CLOTH = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const PANTS = ['28', '30', '32', '34', '36'];
const ONE   = ['One Size'];

/* Товары
   img: путь к фото товара для карточки каталога (например 'assets/img/products/jeans-1.jpg').
   images: (необязательно) список фото для окна товара — листаются миниатюрами.
        Пусто → красивая заглушка с иконкой категории.
   addedAt: дата добавления — для сортировки «Новинки». */
window.PRODUCTS = [
  // Кофты / лонгсливы
  { id: 206, category: 'hoodies', name: 'Белые лонгсливы Wheelie World', price: 2290, oldPrice: null, sizes: ['S', 'M'], isNew: true, addedAt: '2026-12-17',
    img: 'assets/img/products/longsleeve-white-card.jpg',
    images: ['assets/img/products/longsleeve-white-front.jpg', 'assets/img/products/longsleeve-white-back.jpg', 'assets/img/products/longsleeve-white-both.jpg', 'assets/img/products/longsleeve-size-chart.jpg'],
    desc: 'Лонгслив Wheelie World создан для тех, кто держит точку баланса дольше, чем оба колеса на асфальте. Вещь для спотов, ночных стриткилов по городу и повседневной жизни внутри стрит-культуры — без лишнего пафоса, но с характером.\nСвободная посадка и длинный рукав не сковывают плечи и корпус, когда нужно ехать на заднем.\n\nСостав: 100% хлопок — натуральная ткань, которая отводит лишнее тепло и держит форму.\nКрой: удобная посадка для активных движений на байке\nРукава: длинные рукава с манжетами — не задираются при езде и защищают кожу от ветра и мелких царапин.' },

  // Наклейки
  { id: 404, category: 'stickers', name: 'Наклейка Wheelie World', price: 100, oldPrice: null, sizes: ONE, isNew: true, addedAt: '2026-12-17',
    img: 'assets/img/products/sticker-card.jpg',
    images: ['assets/img/products/sticker-main.jpg', 'assets/img/products/sticker-bike-1.jpg', 'assets/img/products/sticker-bike-2.jpg', 'assets/img/products/sticker-bike-3.jpg'],
    desc: 'Вышли новые глянцевые наклейки, которые реально помогают стантить. Закажи их и проверь сам. Цена за 1 наклейку. Доставка только от 5 наклеек.' }
];
