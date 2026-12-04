import React, { useState } from 'react';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import type { MarketplaceOrder, MarketplaceStore } from '../types/marketplace';
import {
  buildOrderReceiptData,
  buildPrintableReceiptHtml,
} from '../utils/paymentHardeningLogic';

interface OrderReceiptModalProps {
  order: MarketplaceOrder | null;
  store?: MarketplaceStore | null;
  onClose: () => void;
}

export const OrderReceiptModal: React.FC<OrderReceiptModalProps> = ({
  order,
  store,
  onClose,
}) => {
  const [copiedRef, setCopiedRef] = useState(false);

  if (!order) return null;

  const receipt = buildOrderReceiptData(order, store);

  const handleCopyRef = () => {
    const value = receipt.providerTransactionId || receipt.paymentReference || receipt.orderId;
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedRef(true);
    window.setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleDownloadHtml = () => {
    try {
      const html = buildPrintableReceiptHtml(order, store);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `looma-receipt-${receipt.receiptNumber.toLowerCase()}.html`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // ignore download errors in restricted contexts
    }
  };

  const handlePrint = () => {
    try {
      window.print();
    } catch {
      // ignore print errors in sandboxed iframes
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Order receipt ${receipt.receiptNumber}`}
      data-testid="order-receipt-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Header with Seller Details & Logo */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3.5 min-w-0">
            <img
              src={receipt.storeLogoUrl}
              alt={`${receipt.storeName} logo`}
              data-testid="receipt-seller-logo"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 shrink-0"
            />
            <div className="min-w-0 space-y-0.5 text-xs">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                {receipt.storeName}
              </h2>
              <p
                className="font-semibold text-slate-700 dark:text-slate-300"
                data-testid="receipt-seller-legal-name"
              >
                Legal Name: {receipt.storeLegalName}
              </p>
              <p
                className="text-slate-600 dark:text-slate-400"
                data-testid="receipt-seller-address"
              >
                {receipt.storeAddress}
              </p>
              <p
                className="text-slate-600 dark:text-slate-400"
                data-testid="receipt-seller-contact"
              >
                {receipt.storeEmail} · {receipt.storePhone}
              </p>
              <p
                className="text-slate-500 dark:text-slate-400 font-mono text-[11px]"
                data-testid="receipt-seller-tax-id"
              >
                Tax ID (TIN): {receipt.storeTaxId}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 shrink-0">
            <div className="text-right space-y-0.5">
              <p className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                {receipt.receiptNumber}
              </p>
              <p
                className="text-[11px] text-slate-500 dark:text-slate-400 font-mono"
                data-testid="receipt-issued-timestamp"
              >
                {receipt.issuedAtLabel}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                Time Zone: {receipt.timeZoneLabel}
              </p>
            </div>
            <button
              type="button"
              data-testid="receipt-close-btn"
              onClick={onClose}
              aria-label="Close receipt"
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5">
          {/* Customer & Payment Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-xs">
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Customer (Billed &amp; Shipped To)
              </p>
              <p className="font-semibold text-slate-900 dark:text-white">{receipt.buyerName}</p>
              <p className="text-slate-600 dark:text-slate-400 break-all">
                Email: {receipt.buyerEmail}
              </p>
              <p
                className="text-slate-600 dark:text-slate-400"
                data-testid="receipt-customer-phone"
              >
                Phone: {receipt.buyerPhone}
              </p>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {receipt.shippingSummary}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Payment Details
              </p>
              <p
                className="font-semibold text-slate-900 dark:text-white"
                data-testid="receipt-payment-method"
              >
                {receipt.paymentMethodLabel}
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                Status:{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {receipt.paymentStatusLabel}
                </span>
              </p>
              <p
                className="font-mono text-[11px] text-slate-600 dark:text-slate-400 break-all"
                data-testid="receipt-provider-transaction-id"
              >
                Provider Txn ID: {receipt.providerTransactionId}
              </p>
              <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400 break-all">
                  Order Ref: {receipt.paymentReference}
                </span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                >
                  {copiedRef ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Item</th>
                  <th className="px-3 py-2.5 text-center">Plan Period</th>
                  <th className="px-3 py-2.5 text-center">Qty</th>
                  <th className="px-3 py-2.5 text-right">Unit</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {receipt.items.map((item, idx) => (
                  <tr key={`${item.sku}-${idx}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          data-testid={`receipt-item-image-${idx}`}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-lg object-cover border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 shrink-0"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {item.title}
                          </p>
                          <p
                            className="text-[11px] font-mono text-slate-500 dark:text-slate-400"
                            data-testid={`receipt-item-sku-${idx}`}
                          >
                            SKU: {item.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td
                      className="px-3 py-3 text-center font-medium text-slate-700 dark:text-slate-300"
                      data-testid={`receipt-item-plan-${idx}`}
                    >
                      {item.planPeriod}
                    </td>
                    <td className="px-3 py-3 text-center text-slate-600 dark:text-slate-400">
                      {item.quantity}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-600 dark:text-slate-400">
                      {item.unitFormatted}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white">
                      {item.lineTotalFormatted}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="ml-auto max-w-xs space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Subtotal</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {receipt.subtotalFormatted}
              </span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Shipping</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {receipt.shippingFormatted}
              </span>
            </div>
            {receipt.discountFormatted && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                <span>Discount</span>
                <span>{receipt.discountFormatted}</span>
              </div>
            )}
            <div className="flex justify-between pt-2.5 border-t border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white">
              <span>Total</span>
              <span>{receipt.totalFormatted}</span>
            </div>
          </div>

          {/* Support & Refund Policy Footer */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <p data-testid="receipt-support-contact">
              <span className="font-semibold text-slate-900 dark:text-white">
                Support Email &amp; Phone:
              </span>{' '}
              {receipt.supportEmail} · {receipt.supportPhone}
            </p>
            <p className="leading-relaxed" data-testid="receipt-refund-policy">
              <span className="font-semibold text-slate-900 dark:text-white">
                Refund &amp; Returns Policy:
              </span>{' '}
              {receipt.refundPolicy}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70">
          <button
            type="button"
            data-testid="receipt-print-btn"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print
          </button>
          <button
            type="button"
            data-testid="receipt-download-btn"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderReceiptModal;

