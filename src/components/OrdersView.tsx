import React from 'react';
import { Check, Coffee, RefreshCw } from 'lucide-react';
import {
  CUP_SIZE_OPTIONS,
  DRINK_BASES,
  MILK_OPTIONS,
  OrderStatus,
  PlacedOrder,
} from '../types/coffee';

interface OrdersViewProps {
  orders: PlacedOrder[];
  onReorder: (order: PlacedOrder) => void;
  onAdvanceOrderStatus: (orderId: string) => void;
  onStartOrdering: () => void;
}

const STEPS: { id: OrderStatus; label: string; sub: string }[] = [
  { id: 'received', label: 'Order Confirmed', sub: 'Sent to bar ticket queue' },
  { id: 'extracting', label: 'Extracting Base', sub: 'Grinding & pulling fresh shots' },
  { id: 'pouring', label: 'Steaming & Pouring', sub: 'Crafting your latte art' },
  { id: 'ready', label: 'Ready at Bar', sub: 'Hot on the pickup counter' },
];

export default function OrdersView({
  orders,
  onReorder,
  onAdvanceOrderStatus,
  onStartOrdering,
}: OrdersViewProps) {
  return (
    <section className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20">
      <div className="pb-6 border-b border-[#26221E]">
        <p className="text-xs font-medium text-[#A69E95]">
          Barista Queue &amp; Receipts · {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F2EE] mt-1">
          Your Coffee Orders
        </h1>
      </div>

      {orders.length === 0 ? (
        <div className="mt-10 bg-[#181614] border border-[#2A2623] rounded-2xl p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-[#221F1C] flex items-center justify-center text-[#D99B58] mx-auto mb-4">
            <Coffee className="w-5 h-5" />
          </div>
          <p className="font-display text-xl font-semibold text-[#F5F2EE]">No orders placed yet</p>
          <p className="text-sm text-[#A69E95] mt-2 max-w-md mx-auto">
            Design your cup in the Pour Studio or customize a specialty drink to track your live barista preparation here.
          </p>
          <button
            type="button"
            onClick={onStartOrdering}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-[#141210] bg-[#D99B58] rounded-lg hover:bg-[#E5AA6B] transition-colors cursor-pointer"
          >
            Order Custom Coffee
          </button>
        </div>
      ) : (
        <div className="space-y-8 mt-8">
          {orders.map((order, idx) => {
            const currentStepIdx = STEPS.findIndex((s) => s.id === order.status);
            const dateStr = new Date(order.createdAt).toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            });

            return (
              <article
                key={order.id}
                className="bg-[#181614] border border-[#2A2623] rounded-2xl overflow-hidden"
              >
                <div className="px-6 py-4 bg-[#141210] border-b border-[#26221E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#9C948B]">
                      <span className="font-mono-tabular font-semibold text-[#D99B58]">
                        Order #{order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{dateStr}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.fulfillment === 'pickup'
                          ? `Pickup (${order.pickupTime})`
                          : `Delivery to ${order.deliveryAddress}`}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#F5F2EE] mt-0.5">
                      For {order.customerName}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {order.status !== 'ready' && idx === 0 && (
                      <button
                        type="button"
                        onClick={() => onAdvanceOrderStatus(order.id)}
                        className="px-3 py-1.5 text-xs font-medium text-[#F5F2EE] bg-[#221F1C] border border-[#342E29] rounded-md hover:border-[#D99B58] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Simulate Next Bar Stage
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onReorder(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#141210] bg-[#D99B58] rounded-md hover:bg-[#E5AA6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Reorder
                    </button>
                  </div>
                </div>

                <div className="px-6 py-5 border-b border-[#26221E]">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {STEPS.map((step, sIdx) => {
                      const done = sIdx < currentStepIdx;
                      const current = sIdx === currentStepIdx;
                      return (
                        <div key={step.id} className="flex items-start gap-2.5">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-mono-tabular mt-0.5 ${
                              done || (current && step.id === 'ready')
                                ? 'bg-[#F5F2EE] text-[#141210]'
                                : current
                                ? 'bg-[#D99B58] text-[#141210]'
                                : 'bg-[#24201C] text-[#7D766F]'
                            }`}
                          >
                            {done || (current && step.id === 'ready') ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              sIdx + 1
                            )}
                          </div>
                          <div>
                            <p
                              className={`text-xs font-semibold ${
                                current || done ? 'text-[#F5F2EE]' : 'text-[#7D766F]'
                              }`}
                            >
                              {step.label}
                            </p>
                            <p className="text-[11px] text-[#8E867E] mt-0.5">{step.sub}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
                  <div className="md:col-span-8 space-y-3">
                    {order.items.map((item) => {
                      const base = DRINK_BASES.find((b) => b.id === item.config.baseId) ?? DRINK_BASES[0];
                      const sizeLabel =
                        CUP_SIZE_OPTIONS.find((s) => s.id === item.config.size)?.label ?? '12 oz';
                      const milkLabel =
                        MILK_OPTIONS.find((m) => m.id === item.config.milk)?.label ?? 'Oat';

                      return (
                        <div key={item.id} className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-lg bg-[#12100E] border border-[#2A2623] shrink-0 flex items-center justify-center p-1">
                            {item.config.artMode === 'custom_pour' && item.config.customPourImage ? (
                              <img
                                src={item.config.customPourImage}
                                alt={base.name}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <div
                                className="w-7 h-7 rounded-full border border-[#EAE5DD]"
                                style={{ backgroundColor: base.swatchHex }}
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#F5F2EE]">
                              {item.quantity} × {base.name}
                            </p>
                            <p className="text-xs text-[#9C948B] truncate">
                              {sizeLabel} · {milkLabel}
                              {item.config.artMode === 'custom_pour'
                                ? ` · Custom Art: ${item.config.customPourTitle || 'Studio Pour'}`
                                : ` · ${item.config.artMode} art`}
                            </p>
                          </div>
                          <span className="text-sm font-mono-tabular font-medium text-[#F5F2EE]">
                            ${(item.unitPrice * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="md:col-span-4 md:border-l md:border-[#26221E] md:pl-6 text-xs text-[#A69E95] space-y-1.5">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-mono-tabular">${order.subtotal.toFixed(2)}</span>
                    </div>
                    {order.discount > 0 && (
                      <div className="flex justify-between text-[#6EE7B7]">
                        <span>Promo ({order.promoCode})</span>
                        <span className="font-mono-tabular">-${order.discount.toFixed(2)}</span>
                      </div>
                    )}
                    {order.deliveryFee > 0 && (
                      <div className="flex justify-between">
                        <span>Delivery</span>
                        <span className="font-mono-tabular">${order.deliveryFee.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Tax</span>
                      <span className="font-mono-tabular">${order.tax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold text-[#F5F2EE] pt-2 border-t border-[#26221E]">
                      <span>Total Paid</span>
                      <span className="font-mono-tabular text-[#D99B58]">${order.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
