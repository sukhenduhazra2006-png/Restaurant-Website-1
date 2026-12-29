import type { FullMenuCategoryId, FullMenuDish } from '../data/menuCatalog';

export interface DishOrderCardItem {
  dish: FullMenuDish;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface DishOrderSummary {
  items: DishOrderCardItem[];
  itemCount: number;
  subtotal: number;
  serviceCharge: number;
  total: number;
}

export const SERVICE_CHARGE_RATE = 0.1;

export type AppRouteView = 'home' | 'claim' | 'menu' | 'menu-order';

/**
 * Maps a browser pathname to the corresponding app route view.
 */
export function resolveRouteFromPath(pathname: string): AppRouteView {
  if (pathname === '/claim') return 'claim';
  if (pathname === '/menu/order') return 'menu-order';
  if (pathname === '/menu') return 'menu';
  return 'home';
}

/**
 * Returns the canonical URL pathname for a route view.
 */
export function pathForRoute(route: AppRouteView): string {
  switch (route) {
    case 'claim':
      return '/claim';
    case 'menu':
      return '/menu';
    case 'menu-order':
      return '/menu/order';
    default:
      return '/';
  }
}

/**
 * Returns the logical parent route used when stepping Back from deep-linked URLs.
 */
export function resolveBackTarget(params: {
  route: AppRouteView;
  dishDetailOpen?: boolean;
  previousRoute?: AppRouteView | null;
}): 'close-dish' | AppRouteView {
  const { route, dishDetailOpen = false, previousRoute = null } = params;
  if (dishDetailOpen && (route === 'menu' || route === 'menu-order')) {
    return 'close-dish';
  }
  if (route === 'menu-order') return 'menu';
  if (route === 'menu') return 'home';
  if (route === 'claim') {
    if (previousRoute && previousRoute !== 'claim') return previousRoute;
    return 'home';
  }
  return 'home';
}

/**
 * Formats an integer INR amount consistently with Indian digit grouping (e.g., ₹1,240).
 */
export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export type MenuDietaryFilter = 'all' | 'veg-vegan' | 'gluten-free' | 'favorites';
export type MenuPriceSort = 'default' | 'price-asc' | 'price-desc';

/**
 * Filters the 50-dish catalog by category, search query, and dietary filter.
 */
export function filterCatalogDishes(
  dishes: readonly FullMenuDish[],
  options: {
    category: FullMenuCategoryId | 'all';
    query?: string;
    vegetarianOnly?: boolean;
    dietaryFilter?: MenuDietaryFilter;
  }
): FullMenuDish[] {
  const {
    category,
    query = '',
    vegetarianOnly = false,
    dietaryFilter = vegetarianOnly ? 'veg-vegan' : 'all',
  } = options;
  const trimmed = query.trim().toLowerCase();

  return dishes.filter((dish) => {
    if (category !== 'all' && dish.category !== category) {
      return false;
    }

    if (dietaryFilter !== 'all') {
      const tag = (dish.dietary ?? '').toLowerCase();
      if (dietaryFilter === 'veg-vegan' && tag !== 'vegetarian' && tag !== 'vegan') {
        return false;
      }
      if (dietaryFilter === 'gluten-free' && tag !== 'gluten-free') {
        return false;
      }
      if (dietaryFilter === 'favorites' && tag !== 'house favorite') {
        return false;
      }
    }

    if (trimmed.length > 0) {
      const haystack = [
        dish.name,
        dish.shortDescription,
        dish.fullDescription,
        dish.dietary ?? '',
        dish.ingredients.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(trimmed)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Sorts dishes inside a single menu section by price without mutating input arrays.
 */
export function sortSectionDishes(
  dishes: readonly FullMenuDish[],
  sortBy: MenuPriceSort
): FullMenuDish[] {
  if (sortBy === 'default') return [...dishes];
  const factor = sortBy === 'price-asc' ? 1 : -1;
  return [...dishes].sort((a, b) => {
    const diff = (a.priceValue - b.priceValue) * factor;
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });
}

/**
 * Returns dish counts grouped by category plus total count.
 */
export function getCategoryCounts(
  dishes: readonly FullMenuDish[]
): Record<FullMenuCategoryId | 'all', number> {
  const counts: Record<FullMenuCategoryId | 'all', number> = {
    all: dishes.length,
    breakfast: 0,
    tiffin: 0,
    starters: 0,
    'main-course': 0,
    desserts: 0,
  };

  for (const dish of dishes) {
    counts[dish.category] += 1;
  }

  return counts;
}

/**
 * Immutably updates dish quantity map, deleting keys when quantity drops to 0 or below.
 */
export function updateDishQuantity(
  current: Record<string, number>,
  dishId: string,
  delta: number
): Record<string, number> {
  const existing = current[dishId] ?? 0;
  const nextQty = Math.max(0, existing + delta);

  if (nextQty === 0) {
    if (!(dishId in current)) return current;
    const copy = { ...current };
    delete copy[dishId];
    return copy;
  }

  return {
    ...current,
    [dishId]: nextQty,
  };
}

/**
 * Computes itemized dish cards and calculated totals (subtotal + 10% service charge).
 */
export function calculateOrderSummary(
  dishes: readonly FullMenuDish[],
  quantities: Record<string, number>
): DishOrderSummary {
  const items: DishOrderCardItem[] = [];
  let itemCount = 0;
  let subtotal = 0;

  const dishById = new Map<string, FullMenuDish>();
  for (const dish of dishes) {
    dishById.set(dish.id, dish);
  }

  for (const [dishId, qty] of Object.entries(quantities)) {
    if (qty <= 0 || !Number.isInteger(qty)) continue;
    const dish = dishById.get(dishId);
    if (!dish) continue;
    const lineTotal = dish.priceValue * qty;
    items.push({
      dish,
      quantity: qty,
      unitPrice: dish.priceValue,
      lineTotal,
    });
    itemCount += qty;
    subtotal += lineTotal;
  }

  const serviceCharge = Math.round(subtotal * SERVICE_CHARGE_RATE);
  const total = subtotal + serviceCharge;

  return {
    items,
    itemCount,
    subtotal,
    serviceCharge,
    total,
  };
}
