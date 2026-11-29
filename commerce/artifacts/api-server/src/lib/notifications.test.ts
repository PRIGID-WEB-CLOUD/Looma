import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidEmail,
  normalizeEmail,
  normalizeWhatsAppPhone,
  resolveOrderCustomerPhone,
  resolveStoreNotificationRecipients,
} from "./notifications";

test("normalizeWhatsAppPhone rejects email addresses and invalid text, accepts valid E.164", () => {
  assert.equal(normalizeWhatsAppPhone("owner2025@example.com"), null);
  assert.equal(normalizeWhatsAppPhone("support@boutique.com"), null);
  assert.equal(normalizeWhatsAppPhone("12345"), null);
  assert.equal(normalizeWhatsAppPhone("0244123456"), null);
  assert.equal(normalizeWhatsAppPhone("abc +1 555 234 5678"), null);

  assert.deepEqual(normalizeWhatsAppPhone("+233 24-412-3456"), {
    waDigits: "233244123456",
    e164: "+233244123456",
  });
  assert.deepEqual(normalizeWhatsAppPhone("0044 20 7946 0192"), {
    waDigits: "442079460192",
    e164: "+442079460192",
  });
  assert.deepEqual(
    normalizeWhatsAppPhone("0244123456", { defaultCallingCode: "233" }),
    {
      waDigits: "233244123456",
      e164: "+233244123456",
    }
  );
});

test("resolveOrderCustomerPhone reads phone from shippingAddress and ignores email", () => {
  const fromShipping = resolveOrderCustomerPhone({
    shippingAddress: { address: "10 Oxford St", phone: "+44 7700 900123" },
  });
  assert.deepEqual(fromShipping, {
    waDigits: "447700900123",
    e164: "+447700900123",
  });

  const missingPhone = resolveOrderCustomerPhone({
    shippingAddress: { address: "10 Oxford St", phone: "buyer@example.com" },
  });
  assert.equal(missingPhone, null);
});

test("resolveStoreNotificationRecipients separates email and WhatsApp channels cleanly", () => {
  const resolved = resolveStoreNotificationRecipients(
    {
      store_email: "  Atelier@Maison.com ",
      low_stock_alert_phone: "0244123456",
      store_country_code: "GH",
    },
    ["owner@maison.com"]
  );
  assert.equal(resolved.alertEmail, "atelier@maison.com");
  assert.deepEqual(resolved.whatsappPhone, {
    waDigits: "233244123456",
    e164: "+233244123456",
  });

  assert.equal(isValidEmail("bad@@email.com"), false);
  assert.equal(normalizeEmail("NoReply@Example.COM"), "noreply@example.com");
});
