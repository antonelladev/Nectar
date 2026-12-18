/** Maps errors raised by the database functions (CODE:detail) to customer-facing copy. */
export function humanizeDbError(code: string): string {
  const [k, detail] = code.split(":");
  const map: Record<string, string> = {
    PRODUCT_NOT_FOUND: "This drink is no longer on the menu.",
    PRODUCT_UNAVAILABLE: "Sold out right now.",
    INVALID_OPTION: "One of the chosen options is no longer available.",
    OPTION_REQUIRED: `Please choose a ${detail ?? "required option"}.`,
    TOO_MANY_OPTIONS: `Too many choices for ${detail ?? "an option"}.`,
    ORDERING_CLOSED: "We are not taking orders right now. Please try again later.",
    INVALID_NAME: "Please enter your name.",
    INVALID_PHONE: "Please enter a valid phone number.",
    INVALID_FULFILLMENT: "Please choose pickup or delivery.",
    PICKUP_DISABLED: "Pickup is not available right now.",
    DELIVERY_DISABLED: "Delivery is not available right now.",
    ADDRESS_REQUIRED: "Please enter a delivery address.",
    INVALID_PAYMENT_METHOD: "Please choose a payment method.",
    EMPTY_CART: "Your bag is empty.",
    CART_TOO_LARGE: "That is a lot of drinks! Please call us for large orders.",
    INVALID_SLOT: "Please choose a pickup time.",
    SLOT_UNAVAILABLE: "That time was just taken. Please choose another one.",
    INVALID_QUANTITY: "Please check the quantities in your bag.",
    DELIVERY_MINIMUM: "Your order is below the delivery minimum.",
    QR_EXPIRED: "QR payments are paused for a moment. Please choose another payment method.",
    ORDER_NOT_FOUND: "We could not find this order.",
    PAYMENT_NOT_RECEIVED: "Mark the QR payment as received before moving this order forward.",
    PAYMENT_NOT_APPLICABLE: "This order is not paid by QR.",
  };
  return map[k] ?? "Unavailable";
}
