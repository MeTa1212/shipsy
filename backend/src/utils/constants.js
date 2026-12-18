/**
 * Canonical order lifecycle statuses.
 */
export const ORDER_STATUS = Object.freeze({
  PLACED: 'placed',
  ACCEPTED: 'accepted',
  RIDER_ASSIGNED: 'rider_assigned',
  PICKED_UP: 'picked_up',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

/**
 * Allowed state transitions for the order status machine.
 */
export const ALLOWED_TRANSITIONS = Object.freeze({
  [ORDER_STATUS.PLACED]: [ORDER_STATUS.ACCEPTED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.ACCEPTED]: [ORDER_STATUS.RIDER_ASSIGNED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.RIDER_ASSIGNED]: [ORDER_STATUS.PICKED_UP],
  [ORDER_STATUS.PICKED_UP]: [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]: [],
  [ORDER_STATUS.CANCELLED]: [],
});

/**
 * Maximum concurrent active orders a single rider can hold.
 */
export const MAX_RIDER_ORDERS = 2;

/**
 * Duration (in ms) after which an unaccepted order in "placed" status
 * is eligible for automatic cancellation (2 minutes).
 */
export const AUTO_CANCEL_MS = 120000;
