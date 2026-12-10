import React, { useState } from 'react';
import { Coffee, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  CUP_SIZE_OPTIONS,
  CartItem,
  DRINK_BASES,
  MILK_OPTIONS,
  PlacedOrder,
  SYRUP_OPTIONS,
  TEMP_OPTIONS,
} from '../types/coffee';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onPlaceOrder: (order: PlacedOrder) => void;
  onBrowseOrderMenu: () => void;
}

const PICKUP_SLOTS = ['ASAP (~8 min)', 'In 15 min', 'In 30 min', 'In 45 min'];

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onBrowseOrderMenu,
}: CartDrawerProps) {
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [pickupTime, setPickupTime] = useState<string>(PICKUP_SLOTS[0]);
  const [deliveryAddress, setDeliveryAddress] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'apple_pay' | 'counter'>('card');
  const [promoInput, setPromoInput] = useState<string>('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discount = appliedPromo === 'FIRSTPOUR' ? Number((subtotal * 0.15).toFixed(2)) : 0;
  const deliveryFee = fulfillment === 'delivery' ? (subtotal >= 20 ? 0 : 3.5) : 0;
  const tax = Number(((subtotal - discount) * 0.085).toFixed(2));
  const total = Number((subtotal - discount + deliveryFee + tax).toFixed(2));

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (code === 'FIRSTPOUR') {
      setAppliedPromo('FIRSTPOUR');
      setPromoError(null);
    } else {
      setAppliedPromo(null);
      setPromoError('Try code FIRSTPOUR for 15% off your order.');
    }
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (!customerName.trim()) {
      setFormError('Please enter your name for the cup label and pickup call.');
      return;
    }
    if (fulfillment === 'delivery' && !deliveryAddress.trim()) {
      setFormError('Please enter a delivery street address.');
      return;
    }

    setFormError(null);
    const num = Math.floor(1040 + Math.random() * 8900);
    const order: PlacedOrder = {
      id: `order-${Date.now()}`,
      orderNumber: `CP-${num}`,
      createdAt: new Date().toISOString(),
      fulfillment,
      pickupTime: fulfillment === 'pickup' ? pickupTime : undefined,
      deliveryAddress: fulfillment === 'delivery' ? deliveryAddress.trim() : undefined,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || 'On file',
      paymentMethod,
      items: items.map((i) => ({ ...i })),
      subtotal,
      discount,
      deliveryFee,
      tax,
      total,
      status: 'received',
      promoCode: appliedPromo ?? undefined,
    };

    onPlaceOrder(order);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Order Bag">
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      <aside className="relative w-full max-w-md bg-[#181614] h-full shadow-2xl flex flex-col border-l border-[#2A2623]">
        <div className="px-6 py-4 border-b border-[#26221E] flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F2EE]">Order Bag</h2>
            <p className="text-xs text-[#9C948B] font-mono-tabular">
              {items.reduce((s, i) => s + i.quantity, 0)} cup{items.reduce((s, i) => s + i.quantity, 0) === 1 ? '' : 's'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#A69E95] hover:text-[#F5F2EE] rounded-lg hover:bg-[#221F1C] transition-colors cursor-pointer"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-[#221F1C] flex items-center justify-center text-[#D99B58] mb-4">
              <Coffee className="w-6 h-6" />
            </div>
            <p className="font-display text-lg font-semibold text-[#F5F2EE]">Your coffee bag is empty</p>
            <p className="text-sm text-[#A69E95] mt-1.5 max-w-xs">
              Pour a custom latte art design in the Studio or build a drink from our specialty bar menu.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onBrowseOrderMenu();
              }}
              className="mt-5 px-5 py-2.5 text-xs font-semibold text-[#141210] bg-[#D99B58] rounded-lg hover:bg-[#E5AA6B] transition-colors cursor-pointer"
            >
              Build a Custom Coffee
            </button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <div className="divide-y divide-[#26221E]">
                {items.map((item) => {
                  const base = DRINK_BASES.find((b) => b.id === item.config.baseId) ?? DRINK_BASES[0];
                  const sizeLabel = CUP_SIZE_OPTIONS.find((s) => s.id === item.config.size)?.label ?? '12 oz';
                  const milkLabel = MILK_OPTIONS.find((m) => m.id === item.config.milk)?.label ?? 'Oat';
                  const tempLabel = TEMP_OPTIONS.find((t) => t.id === item.config.temperature)?.label ?? 'Hot';
                  const syrupLabel = SYRUP_OPTIONS.find((s) => s.id === item.config.syrup)?.label;

                  return (
                    <div key={item.id} className="py-4 first:pt-0 flex gap-3.5">
                      <div className="w-16 h-16 rounded-xl bg-[#12100E] border border-[#2A2623] shrink-0 flex items-center justify-center overflow-hidden p-1">
                        {item.config.artMode === 'custom_pour' && item.config.customPourImage ? (
                          <img
                            src={item.config.customPourImage}
                            alt={item.config.customPourTitle || base.name}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div
                            className="w-10 h-10 rounded-full border-2 border-[#EAE5DD]"
                            style={{ backgroundColor: base.swatchHex }}
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-[#F5F2EE] truncate">
                            {base.name}
                          </p>
                          <span className="text-sm font-mono-tabular font-semibold text-[#D99B58] shrink-0">
                            ${(item.unitPrice * item.quantity).toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-[#9C948B] mt-0.5 leading-relaxed">
                          {sizeLabel} · {milkLabel} · {tempLabel}
                          {item.config.syrup !== 'none' && syrupLabel ? ` · ${syrupLabel}` : ''}
                        </p>
                        <p className="text-[11px] text-[#D99B58] mt-0.5">
                          {item.config.artMode === 'custom_pour'
                            ? `Custom Art: ${item.config.customPourTitle || 'Studio Pour'}`
                            : `Barista Art: ${item.config.artMode}`}
                          {item.config.sleeveName ? ` · Sleeve: "${item.config.sleeveName}"` : ''}
                        </p>

                        <div className="flex items-center justify-between mt-2.5">
                          <div className="inline-flex items-center border border-[#2F2A26] rounded-md bg-[#12100E]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, -1)}
                              className="p-1.5 text-[#A69E95] hover:text-[#F5F2EE] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-mono-tabular font-medium text-[#F5F2EE]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, 1)}
                              className="p-1.5 text-[#A69E95] hover:text-[#F5F2EE] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            className="p-1.5 text-[#8E867E] hover:text-[#F87171] transition-colors cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#26221E]">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (try FIRSTPOUR)"
                    className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#12100E] border border-[#2A2623] rounded-lg text-[#F5F2EE] placeholder:text-[#6E6760] focus:outline-none focus:border-[#D99B58]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="px-3.5 py-2 text-xs font-medium text-[#F5F2EE] bg-[#221F1C] border border-[#342E29] rounded-lg hover:border-[#D99B58] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {appliedPromo && (
                  <p className="text-xs text-[#6EE7B7] mt-1.5">Code FIRSTPOUR applied — 15% off</p>
                )}
                {promoError && <p className="text-xs text-[#D99B58] mt-1.5">{promoError}</p>}
              </div>

              <div className="pt-4 border-t border-[#26221E] space-y-4">
                <div className="grid grid-cols-2 p-1 bg-[#12100E] border border-[#2A2623] rounded-lg gap-1">
                  <button
                    type="button"
                    onClick={() => setFulfillment('pickup')}
                    className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      fulfillment === 'pickup'
                        ? 'bg-[#D99B58] text-[#141210]'
                        : 'text-[#A69E95] hover:text-[#F5F2EE]'
                    }`}
                  >
                    Café Pickup
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillment('delivery')}
                    className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      fulfillment === 'delivery'
                        ? 'bg-[#D99B58] text-[#141210]'
                        : 'text-[#A69E95] hover:text-[#F5F2EE]'
                    }`}
                  >
                    Local Delivery
                  </button>
                </div>

                {fulfillment === 'pickup' ? (
                  <div>
                    <label className="block text-xs font-medium text-[#A69E95] mb-1.5">
                      Pickup Window · SoHo Roastery Bar
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {PICKUP_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setPickupTime(slot)}
                          className={`py-1.5 px-2.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            pickupTime === slot
                              ? 'border-[#F5F2EE] bg-[#F5F2EE] text-[#141210]'
                              : 'border-[#2A2623] bg-[#12100E] text-[#A69E95]'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="delivery-addr" className="block text-xs font-medium text-[#A69E95] mb-1">
                      Delivery Address (Free over $20)
                    </label>
                    <input
                      id="delivery-addr"
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="142 Mercer St, Apt 4B"
                      className="w-full px-3 py-2 text-sm bg-[#12100E] border border-[#2A2623] rounded-lg text-[#F5F2EE] focus:outline-none focus:border-[#D99B58]"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cust-name" className="block text-xs font-medium text-[#A69E95] mb-1">
                      Your Name *
                    </label>
                    <input
                      id="cust-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Maya Lin"
                      className="w-full px-3 py-2 text-sm bg-[#12100E] border border-[#2A2623] rounded-lg text-[#F5F2EE] focus:outline-none focus:border-[#D99B58]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cust-phone" className="block text-xs font-medium text-[#A69E95] mb-1">
                      SMS Updates
                    </label>
                    <input
                      id="cust-phone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="(555) 234-8910"
                      className="w-full px-3 py-2 text-sm bg-[#12100E] border border-[#2A2623] rounded-lg text-[#F5F2EE] focus:outline-none focus:border-[#D99B58]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#A69E95] mb-1.5">Payment Method</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'card', label: 'Card' },
                        { id: 'apple_pay', label: 'Express Pay' },
                        { id: 'counter', label: 'At Counter' },
                      ] as const
                    ).map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`py-2 px-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          paymentMethod === pm.id
                            ? 'border-[#D99B58] bg-[#241F1B] text-[#F5F2EE]'
                            : 'border-[#2A2623] bg-[#12100E] text-[#A69E95]'
                        }`}
                      >
                        {pm.label}
                      </button>
                    ))}
                  </div>
                </div>

                {formError && <p className="text-xs text-[#F87171] font-medium">{formError}</p>}
              </div>
            </div>

            <div className="border-t border-[#26221E] bg-[#141210] px-6 py-4 space-y-3">
              <div className="space-y-1 text-xs text-[#A69E95]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono-tabular">${subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#6EE7B7]">
                    <span>Discount (FIRSTPOUR)</span>
                    <span className="font-mono-tabular">-${discount.toFixed(2)}</span>
                  </div>
                )}
                {fulfillment === 'delivery' && (
                  <div className="flex justify-between">
                    <span>Local Delivery</span>
                    <span className="font-mono-tabular">
                      {deliveryFee === 0 ? 'Free' : `$${deliveryFee.toFixed(2)}`}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Estimated Tax</span>
                  <span className="font-mono-tabular">${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-[#F5F2EE] pt-2 border-t border-[#26221E]">
                  <span>Total</span>
                  <span className="font-mono-tabular text-[#D99B58]">${total.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-[#141210] bg-[#D99B58] hover:bg-[#E5AA6B] transition-colors cursor-pointer"
              >
                Place Coffee Order · <span className="font-mono-tabular">${total.toFixed(2)}</span>
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
