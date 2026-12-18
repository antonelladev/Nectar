import type { Lang } from "@/lib/i18n/config";

type Msg = { es: string; en: string };
const MAP: Record<string, (d?: string) => Msg> = {
  PRODUCT_NOT_FOUND: () => ({ es: "Esta bebida ya no está en el menú.", en: "This drink is no longer on the menu." }),
  PRODUCT_UNAVAILABLE: () => ({ es: "Agotado por ahora.", en: "Sold out right now." }),
  INVALID_OPTION: () => ({ es: "Una de las opciones elegidas ya no está disponible.", en: "One of the chosen options is no longer available." }),
  OPTION_REQUIRED: (d) => ({ es: `Elige ${d ?? "una opción obligatoria"}.`, en: `Please choose a ${d ?? "required option"}.` }),
  TOO_MANY_OPTIONS: (d) => ({ es: `Demasiadas opciones en ${d ?? "una opción"}.`, en: `Too many choices for ${d ?? "an option"}.` }),
  ORDERING_CLOSED: () => ({ es: "No estamos recibiendo pedidos ahora. Inténtalo más tarde.", en: "We are not taking orders right now. Please try again later." }),
  INVALID_NAME: () => ({ es: "Escribe tu nombre.", en: "Please enter your name." }),
  INVALID_PHONE: () => ({ es: "Escribe un número de teléfono válido.", en: "Please enter a valid phone number." }),
  INVALID_FULFILLMENT: () => ({ es: "Elige recojo o delivery.", en: "Please choose pickup or delivery." }),
  PICKUP_DISABLED: () => ({ es: "El recojo no está disponible ahora.", en: "Pickup is not available right now." }),
  DELIVERY_DISABLED: () => ({ es: "El delivery no está disponible ahora.", en: "Delivery is not available right now." }),
  ADDRESS_REQUIRED: () => ({ es: "Escribe una dirección de entrega.", en: "Please enter a delivery address." }),
  INVALID_PAYMENT_METHOD: () => ({ es: "Elige un método de pago.", en: "Please choose a payment method." }),
  EMPTY_CART: () => ({ es: "Tu bolsa está vacía.", en: "Your bag is empty." }),
  CART_TOO_LARGE: () => ({ es: "¡Son muchas bebidas! Para pedidos grandes, llámanos.", en: "That is a lot of drinks! Please call us for large orders." }),
  INVALID_SLOT: () => ({ es: "Elige una hora de recojo.", en: "Please choose a pickup time." }),
  SLOT_UNAVAILABLE: () => ({ es: "Esa hora se acaba de ocupar. Elige otra.", en: "That time was just taken. Please choose another one." }),
  INVALID_QUANTITY: () => ({ es: "Revisa las cantidades de tu bolsa.", en: "Please check the quantities in your bag." }),
  DELIVERY_MINIMUM: () => ({ es: "Tu pedido no llega al mínimo para delivery.", en: "Your order is below the delivery minimum." }),
  QR_EXPIRED: () => ({ es: "Los pagos por QR están en pausa un momento. Elige otro método de pago.", en: "QR payments are paused for a moment. Please choose another payment method." }),
  ORDER_NOT_FOUND: () => ({ es: "No encontramos este pedido.", en: "We could not find this order." }),
  PAYMENT_NOT_RECEIVED: () => ({ es: "Marca el pago por QR como recibido antes de avanzar este pedido.", en: "Mark the QR payment as received before moving this order forward." }),
  PAYMENT_NOT_APPLICABLE: () => ({ es: "Este pedido no se paga por QR.", en: "This order is not paid by QR." }),
};

/** Maps errors raised by the database functions (CODE:detail) to customer-facing copy. */
export function humanizeDbError(code: string, lang: Lang = "en"): string {
  const [k, detail] = code.split(":");
  const m = MAP[k]?.(detail);
  return m ? m[lang] : lang === "es" ? "No disponible" : "Unavailable";
}
