import {
  sendEmail,
  buildOrderConfirmationEmail,
  buildOrderStatusUpdateEmail,
  buildOrderRefundEmail,
  getStoreUrl,
  loadBrandingCache,
} from "./mailer";
import {
  sendWhatsAppNotification,
  buildWhatsAppOrderConfirmationMessage,
  buildWhatsAppOrderStatusUpdateMessage,
} from "./whatsappService";
import { countryCodeToCallingCode, resolveOrderCustomerPhone } from "../lib/notifications";

export interface OrderNotificationPayload {
  id: string;
  storeId: string;
  customerName: string;
  customerEmail: string;
  total: number;
  status: string;
  paymentMethod?: string | null;
  paymentReference?: string | null;
  currency?: string | null;
  items?: unknown;
  shippingAddress?: unknown;
  customerPhone?: string | null;
}

export async function dispatchOrderConfirmationNotifications(order: OrderNotificationPayload): Promise<void> {
  try {
    const [storeUrl, brand] = await Promise.all([
      getStoreUrl(order.storeId),
      loadBrandingCache(order.storeId),
    ]);
    const storeName = brand?.store_name;
    const items = Array.isArray(order.items)
      ? order.items.map((i: any) => ({
          name: String(i.name || i.productName || "Item"),
          qty: Number(i.qty ?? i.quantity ?? 1),
          price: Number(i.price ?? i.unitPrice ?? 0),
        }))
      : [];

    if (order.customerEmail) {
      const emailData = buildOrderConfirmationEmail({
        orderId: order.id,
        customerName: order.customerName || "Customer",
        items,
        total: Number(order.total || 0),
        storeUrl,
        storeId: order.storeId,
        storeName,
        currency: order.currency || undefined,
        paymentMethod: order.paymentMethod || undefined,
        paymentReference: order.paymentReference || undefined,
      });
      await sendEmail({ to: order.customerEmail, ...emailData, storeId: order.storeId }).catch(() => {});
    }

    const customerPhone = resolveOrderCustomerPhone(order as any, {
      defaultCallingCode: countryCodeToCallingCode(brand?.store_country_code),
    });
    if (customerPhone) {
      const itemSummary = items.map((i) => `${i.name} (x${i.qty})`).join(", ");
      const waText = buildWhatsAppOrderConfirmationMessage({
        orderId: order.id,
        recipientName: order.customerName || "Customer",
        total: Number(order.total || 0),
        itemSummary,
        orderUrl: `${storeUrl}/marketplace`,
        storeName,
      });
      await sendWhatsAppNotification(customerPhone.e164, waText, order.storeId).catch(() => {});
    }
  } catch {
    // Non-fatal notification failure
  }
}

export async function dispatchOrderStatusNotifications(order: OrderNotificationPayload): Promise<void> {
  try {
    const [storeUrl, brand] = await Promise.all([
      getStoreUrl(order.storeId),
      loadBrandingCache(order.storeId),
    ]);
    const storeName = brand?.store_name;

    if (order.customerEmail) {
      const emailData = buildOrderStatusUpdateEmail({
        orderId: order.id,
        customerName: order.customerName || "Customer",
        status: order.status,
        storeUrl,
        storeId: order.storeId,
        storeName,
      });
      await sendEmail({ to: order.customerEmail, ...emailData, storeId: order.storeId }).catch(() => {});
    }

    const customerPhone = resolveOrderCustomerPhone(order as any, {
      defaultCallingCode: countryCodeToCallingCode(brand?.store_country_code),
    });
    if (customerPhone) {
      const waText = buildWhatsAppOrderStatusUpdateMessage({
        orderId: order.id,
        recipientName: order.customerName || "Customer",
        status: order.status,
        orderUrl: `${storeUrl}/marketplace`,
        storeName,
      });
      await sendWhatsAppNotification(customerPhone.e164, waText, order.storeId).catch(() => {});
    }
  } catch {
    // Non-fatal notification failure
  }
}

export async function dispatchOrderRefundNotifications(params: {
  storeId: string;
  orderId: string;
  customerName: string;
  customerEmail: string;
  refundAmountCents: number;
  currency: string;
  reason?: string;
  isPartial?: boolean;
  refundReference?: string;
}): Promise<void> {
  try {
    if (!params.customerEmail) return;
    const [storeUrl, brand] = await Promise.all([
      getStoreUrl(params.storeId),
      loadBrandingCache(params.storeId),
    ]);
    const emailData = buildOrderRefundEmail({
      orderId: params.orderId,
      customerName: params.customerName || "Customer",
      refundAmountCents: params.refundAmountCents,
      currency: params.currency,
      reason: params.reason,
      isPartial: params.isPartial,
      refundReference: params.refundReference,
      storeUrl,
      storeId: params.storeId,
      storeName: brand?.store_name,
    });
    await sendEmail({ to: params.customerEmail, ...emailData, storeId: params.storeId }).catch(() => {});
  } catch {
    // Non-fatal notification failure
  }
}
