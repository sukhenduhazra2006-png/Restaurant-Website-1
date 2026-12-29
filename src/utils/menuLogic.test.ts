import test from 'node:test';
import assert from 'node:assert/strict';
import { FULL_MENU_CATEGORIES, FULL_MENU_ITEMS } from '../data/menuCatalog';
import {
  calculateOrderSummary,
  filterCatalogDishes,
  formatInr,
  getCategoryCounts,
  pathForRoute,
  resolveBackTarget,
  resolveRouteFromPath,
  sortSectionDishes,
  updateDishQuantity,
} from './menuLogic';

test('catalog contains exactly 50 authentic dishes with 10 per category and INR pricing', () => {
  assert.equal(FULL_MENU_CATEGORIES.length, 5);
  assert.equal(FULL_MENU_ITEMS.length, 50);

  const counts = getCategoryCounts(FULL_MENU_ITEMS);
  assert.equal(counts.all, 50);
  assert.equal(counts.breakfast, 10);
  assert.equal(counts.tiffin, 10);
  assert.equal(counts.starters, 10);
  assert.equal(counts['main-course'], 10);
  assert.equal(counts.desserts, 10);

  const ids = new Set<string>();
  for (const dish of FULL_MENU_ITEMS) {
    assert.ok(!ids.has(dish.id), `Duplicate dish id: ${dish.id}`);
    ids.add(dish.id);
    assert.ok(dish.name.trim().length > 2);
    assert.ok(dish.shortDescription.trim().length > 8);
    assert.ok(dish.fullDescription.trim().length > 25);
    assert.ok(dish.priceValue > 0 && Number.isInteger(dish.priceValue));
    assert.ok(dish.price.startsWith('₹'), `Expected INR symbol for ${dish.id}, got ${dish.price}`);
    assert.ok(!/THB|Baht|฿/i.test(dish.price), `Unexpected THB currency in ${dish.id}`);
    assert.equal(dish.price, formatInr(dish.priceValue));
    assert.ok(dish.ingredients.length >= 3);
    assert.ok(dish.allergens.length >= 1);
    assert.ok(dish.prepTime.trim().length > 0);
    assert.ok(dish.pairing.trim().length > 0);
  }
});

test('formatInr applies Indian digit grouping and safe fallbacks', () => {
  assert.equal(formatInr(260), '₹260');
  assert.equal(formatInr(1240), '₹1,240');
  assert.equal(formatInr(100000), '₹1,00,000');
  assert.equal(formatInr(-50), '₹0');
  assert.equal(formatInr(Number.NaN), '₹0');
});

test('filterCatalogDishes filters by category, search query, and vegetarian flag', () => {
  const tiffins = filterCatalogDishes(FULL_MENU_ITEMS, { category: 'tiffin' });
  assert.equal(tiffins.length, 10);
  assert.ok(tiffins.every((d) => d.category === 'tiffin'));

  const dosaSearch = filterCatalogDishes(FULL_MENU_ITEMS, {
    category: 'all',
    query: 'dosa',
  });
  assert.ok(dosaSearch.some((d) => d.name === 'Crisp Masala Dosa'));

  const vegStarters = filterCatalogDishes(FULL_MENU_ITEMS, {
    category: 'starters',
    vegetarianOnly: true,
  });
  assert.ok(vegStarters.length >= 4);
  assert.ok(
    vegStarters.every((d) => d.dietary === 'Vegetarian' || d.dietary === 'Vegan')
  );

  const vegVeganAll = filterCatalogDishes(FULL_MENU_ITEMS, {
    category: 'all',
    dietaryFilter: 'veg-vegan',
  });
  assert.ok(vegVeganAll.length > 0);
  assert.ok(
    vegVeganAll.every((d) => d.dietary === 'Vegetarian' || d.dietary === 'Vegan')
  );

  const glutenFree = filterCatalogDishes(FULL_MENU_ITEMS, {
    category: 'all',
    dietaryFilter: 'gluten-free',
  });
  assert.equal(glutenFree.length, 10);
  assert.ok(glutenFree.every((d) => d.dietary === 'Gluten-Free'));

  const favorites = filterCatalogDishes(FULL_MENU_ITEMS, {
    category: 'all',
    dietaryFilter: 'favorites',
  });
  assert.equal(favorites.length, 5);
  assert.ok(favorites.every((d) => d.dietary === 'House Favorite'));
});

test('sortSectionDishes sorts prices ascending/descending without mutating input', () => {
  const breakfast = filterCatalogDishes(FULL_MENU_ITEMS, { category: 'breakfast' });
  const originalIds = breakfast.map((d) => d.id);

  const defaultSorted = sortSectionDishes(breakfast, 'default');
  assert.deepEqual(defaultSorted.map((d) => d.id), originalIds);
  assert.notEqual(defaultSorted, breakfast);

  const asc = sortSectionDishes(breakfast, 'price-asc');
  for (let i = 1; i < asc.length; i += 1) {
    assert.ok(asc[i].priceValue >= asc[i - 1].priceValue);
  }
  assert.deepEqual(breakfast.map((d) => d.id), originalIds);

  const desc = sortSectionDishes(breakfast, 'price-desc');
  for (let i = 1; i < desc.length; i += 1) {
    assert.ok(desc[i].priceValue <= desc[i - 1].priceValue);
  }
  assert.deepEqual(breakfast.map((d) => d.id), originalIds);
});

test('updateDishQuantity and calculateOrderSummary compute accurate INR totals', () => {
  const bf01 = FULL_MENU_ITEMS.find((d) => d.id === 'bf-01')!;
  const tf01 = FULL_MENU_ITEMS.find((d) => d.id === 'tf-01')!;
  const ds01 = FULL_MENU_ITEMS.find((d) => d.id === 'ds-01')!;

  let qtys: Record<string, number> = {};
  qtys = updateDishQuantity(qtys, 'bf-01', 2);
  qtys = updateDishQuantity(qtys, 'tf-01', 1);
  qtys = updateDishQuantity(qtys, 'ds-01', 1);

  const expectedSubtotal = bf01.priceValue * 2 + tf01.priceValue + ds01.priceValue;
  const expectedService = Math.round(expectedSubtotal * 0.1);
  const expectedTotal = expectedSubtotal + expectedService;

  const summary = calculateOrderSummary(FULL_MENU_ITEMS, qtys);
  assert.equal(summary.itemCount, 4);
  assert.equal(summary.subtotal, expectedSubtotal);
  assert.equal(summary.serviceCharge, expectedService);
  assert.equal(summary.total, expectedTotal);
  assert.equal(summary.items.length, 3);
  assert.equal(summary.items[0].lineTotal, bf01.priceValue * 2);
  assert.equal(formatInr(summary.total), `₹${expectedTotal.toLocaleString('en-IN')}`);

  // Decrementing to 0 removes key cleanly
  qtys = updateDishQuantity(qtys, 'ds-01', -1);
  assert.equal('ds-01' in qtys, false);

  const afterRemove = calculateOrderSummary(FULL_MENU_ITEMS, qtys);
  const remainingSubtotal = bf01.priceValue * 2 + tf01.priceValue;
  const remainingService = Math.round(remainingSubtotal * 0.1);
  assert.equal(afterRemove.itemCount, 3);
  assert.equal(afterRemove.subtotal, remainingSubtotal);
  assert.equal(afterRemove.serviceCharge, remainingService);
  assert.equal(afterRemove.total, remainingSubtotal + remainingService);

  // Preserves exact insertion order when added across different categories
  let ordered: Record<string, number> = {};
  ordered = updateDishQuantity(ordered, 'ds-01', 1);
  ordered = updateDishQuantity(ordered, 'tf-01', 1);
  ordered = updateDishQuantity(ordered, 'bf-01', 1);
  assert.deepEqual(
    calculateOrderSummary(FULL_MENU_ITEMS, ordered).items.map((item) => item.dish.id),
    ['ds-01', 'tf-01', 'bf-01']
  );
});

test('route mapping and resolveBackTarget step back one logical level cleanly', () => {
  assert.equal(resolveRouteFromPath('/'), 'home');
  assert.equal(resolveRouteFromPath('/claim'), 'claim');
  assert.equal(resolveRouteFromPath('/menu'), 'menu');
  assert.equal(resolveRouteFromPath('/menu/order'), 'menu-order');
  assert.equal(resolveRouteFromPath('/unknown'), 'home');

  assert.equal(pathForRoute('home'), '/');
  assert.equal(pathForRoute('claim'), '/claim');
  assert.equal(pathForRoute('menu'), '/menu');
  assert.equal(pathForRoute('menu-order'), '/menu/order');

  // Dish drawer closes before popping route
  assert.equal(resolveBackTarget({ route: 'menu', dishDetailOpen: true }), 'close-dish');
  assert.equal(resolveBackTarget({ route: 'menu-order', dishDetailOpen: true }), 'close-dish');

  // Single-level Back hierarchy
  assert.equal(resolveBackTarget({ route: 'menu-order' }), 'menu');
  assert.equal(resolveBackTarget({ route: 'menu' }), 'home');
  assert.equal(resolveBackTarget({ route: 'claim', previousRoute: 'menu' }), 'menu');
  assert.equal(resolveBackTarget({ route: 'claim', previousRoute: 'menu-order' }), 'menu-order');
  assert.equal(resolveBackTarget({ route: 'claim', previousRoute: null }), 'home');
  assert.equal(resolveBackTarget({ route: 'home' }), 'home');
});
