import React, { useCallback, useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import {
  CartItem,
  CustomCoffeeConfig,
  DrinkBaseId,
  OrderStatus,
  PlacedOrder,
  SIGNATURE_DRINKS,
  SavedPour,
} from './types/coffee';
import { generateDemoPourActions, renderActionsToDataUrl } from './engine/LatteFluidEngine';
import PourStudio, { ActiveCupExport } from './components/PourStudio';
import CoffeeOrderStudio from './components/CoffeeOrderStudio';
import PourGallery from './components/PourGallery';
import CartDrawer from './components/CartDrawer';
import OrdersView from './components/OrdersView';

type ActiveTab = 'studio' | 'order' | 'gallery' | 'orders';

const STORAGE_POURS_KEY = 'crema_and_pour_gallery_v2';
const STORAGE_ORDERS_KEY = 'crema_and_pour_orders_v1';
const STORAGE_CART_KEY = 'crema_and_pour_cart_v1';

const STATUS_SEQUENCE: OrderStatus[] = ['received', 'extracting', 'pouring', 'ready'];

function createStarterPours(): SavedPour[] {
  const configs: {
    id: string;
    title: string;
    baseId: DrinkBaseId;
    pattern: 'heart' | 'tulip' | 'rosetta';
    outerGlazeId: string;
    innerGlazeId: string;
  }[] = [
    {
      id: 'starter-tulip',
      title: 'House Three-Stack Tulip',
      baseId: 'espresso',
      pattern: 'tulip',
      outerGlazeId: 'bone',
      innerGlazeId: 'bone',
    },
    {
      id: 'starter-matcha',
      title: 'Kyoto Matcha Rosetta',
      baseId: 'matcha',
      pattern: 'rosetta',
      outerGlazeId: 'celadon',
      innerGlazeId: 'bone',
    },
    {
      id: 'starter-ube',
      title: 'Velvet Ube Heart',
      baseId: 'ube',
      pattern: 'heart',
      outerGlazeId: 'espresso',
      innerGlazeId: 'bone',
    },
  ];

  return configs.map((cfg) => {
    const actions = generateDemoPourActions(cfg.pattern);
    const vessel = {
      outerGlazeId: cfg.outerGlazeId,
      innerGlazeId: cfg.innerGlazeId,
      style: 'tulip' as const,
      handleAngle: 0,
    };
    return {
      id: cfg.id,
      title: cfg.title,
      createdAt: new Date().toISOString(),
      baseId: cfg.baseId,
      vessel,
      imageDataUrl: renderActionsToDataUrl(cfg.baseId, vessel, actions, 380),
      actions,
      usedChocSauce: false,
      usedCaramelSauce: false,
      usedDusting: null,
    };
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [studioBaseId, setStudioBaseId] = useState<DrinkBaseId>('espresso');
  const [savedPours, setSavedPours] = useState<SavedPour[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<PlacedOrder[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [attachedCup, setAttachedCup] = useState<ActiveCupExport | null>(null);
  const [replayRequest, setReplayRequest] = useState<SavedPour | null>(null);

  useEffect(() => {
    try {
      const rawPours = localStorage.getItem(STORAGE_POURS_KEY);
      if (rawPours) {
        const parsed = JSON.parse(rawPours) as SavedPour[];
        setSavedPours(parsed.length > 0 ? parsed : createStarterPours());
      } else {
        setSavedPours(createStarterPours());
      }

      const rawCart = localStorage.getItem(STORAGE_CART_KEY);
      if (rawCart) setCart(JSON.parse(rawCart) as CartItem[]);

      const rawOrders = localStorage.getItem(STORAGE_ORDERS_KEY);
      if (rawOrders) setOrders(JSON.parse(rawOrders) as PlacedOrder[]);
    } catch {
      setSavedPours(createStarterPours());
    }
  }, []);

  useEffect(() => {
    if (savedPours.length === 0) return;
    try {
      localStorage.setItem(STORAGE_POURS_KEY, JSON.stringify(savedPours.slice(0, 24)));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedPours]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders.slice(0, 20)));
    } catch {
      // Ignore storage errors
    }
  }, [orders]);

  useEffect(() => {
    const active = orders[0];
    if (!active || active.status === 'ready') return;
    const timer = window.setTimeout(() => {
      setOrders((prev) =>
        prev.map((o, idx) => {
          if (idx !== 0) return o;
          const nextIdx = Math.min(STATUS_SEQUENCE.length - 1, STATUS_SEQUENCE.indexOf(o.status) + 1);
          return { ...o, status: STATUS_SEQUENCE[nextIdx] };
        })
      );
    }, 14000);
    return () => window.clearTimeout(timer);
  }, [orders]);

  const handleSavePour = useCallback((pour: SavedPour) => {
    setSavedPours((prev) => [pour, ...prev]);
  }, []);

  const handleDeletePour = useCallback((id: string) => {
    setSavedPours((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleOrderCup = useCallback((cup: ActiveCupExport) => {
    setAttachedCup(cup);
    setActiveTab('order');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOrderFromGallery = useCallback((pour: SavedPour) => {
    setAttachedCup({
      baseId: pour.baseId,
      vessel: pour.vessel,
      imageDataUrl: pour.imageDataUrl,
      usedChocSauce: pour.usedChocSauce,
      usedCaramelSauce: pour.usedCaramelSauce,
      usedDusting: pour.usedDusting,
      title: pour.title,
    });
    setActiveTab('order');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleReplayFromGallery = useCallback((pour: SavedPour) => {
    setReplayRequest(pour);
    setActiveTab('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAddToCart = useCallback((config: CustomCoffeeConfig, unitPrice: number) => {
    const item: CartItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      config: { ...config, toppings: [...config.toppings] },
      quantity: 1,
      unitPrice,
    };
    setCart((prev) => [item, ...prev]);
    setIsCartOpen(true);
  }, []);

  const handleUpdateQty = useCallback((id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handlePlaceOrder = useCallback((order: PlacedOrder) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    setActiveTab('orders');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleReorder = useCallback((order: PlacedOrder) => {
    const cloned = order.items.map((item) => ({
      ...item,
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    }));
    setCart((prev) => [...cloned, ...prev]);
    setIsCartOpen(true);
  }, []);

  const handleAdvanceOrderStatus = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const nextIdx = Math.min(STATUS_SEQUENCE.length - 1, STATUS_SEQUENCE.indexOf(o.status) + 1);
        return { ...o, status: STATUS_SEQUENCE[nextIdx] };
      })
    );
  }, []);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#11100F] text-[#F5F2EE]">
      {/* Strict 3-Zone Top Bar Contract in Sleek Dark Espresso Studio Aesthetic */}
      <header className="sticky top-0 z-40 bg-[#11100F]/92 backdrop-blur-md border-b border-[#25211E]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('studio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-xl font-semibold tracking-tight text-[#F5F2EE] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Crema &amp; Pour
          </button>

          {/* Zone 2: 4 Clean Single-Line Navigation Links */}
          <nav aria-label="Primary navigation" className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
            {(
              [
                { id: 'studio', label: 'Pour Studio' },
                { id: 'order', label: 'Order Coffee' },
                { id: 'gallery', label: 'Gallery' },
                { id: 'orders', label: 'Orders' },
              ] as { id: ActiveTab; label: string }[]
            ).map((navItem) => {
              const active = activeTab === navItem.id;
              return (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(navItem.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    active
                      ? 'text-[#F5F2EE] border-[#D99B58]'
                      : 'text-[#9C948B] border-transparent hover:text-[#F5F2EE]'
                  }`}
                >
                  {navItem.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#141210] bg-[#D99B58] rounded-lg hover:bg-[#E5AA6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">{cartCount > 0 ? `Bag (${cartCount})` : 'Order Bag'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'studio' && (
          <>
            <PourStudio
              onSavePour={handleSavePour}
              onOrderCup={handleOrderCup}
              replayRequest={replayRequest}
              onReplayConsumed={() => setReplayRequest(null)}
              initialBaseId={studioBaseId}
            />

            {/* Editorial Bridge into Custom Coffee Ordering */}
            <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                <div>
                  <p className="text-xs font-medium text-[#A69E95]">From Simulator to Espresso Bar</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EE] mt-0.5">
                    Order a real cup crafted to your pour
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('order');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-sm font-semibold text-[#D99B58] underline underline-offset-4 hover:text-[#E5AA6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Full Coffee Menu
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {SIGNATURE_DRINKS.map((drink) => (
                  <article
                    key={drink.id}
                    className="bg-[#181614] border border-[#2A2623] rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-[#1F1C19] overflow-hidden">
                      <img
                        src={drink.imageUrl}
                        alt={drink.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-[#9C948B]">{drink.subtitle}</p>
                        <div className="flex items-baseline justify-between gap-2 mt-1">
                          <h3 className="text-base font-semibold text-[#F5F2EE]">{drink.title}</h3>
                          <span className="text-sm font-mono-tabular font-semibold text-[#D99B58]">
                            ${drink.price.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#26221E] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setStudioBaseId(drink.config.baseId ?? 'espresso');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="text-xs font-medium text-[#A69E95] hover:text-[#F5F2EE] transition-colors cursor-pointer"
                        >
                          Practice Base in Studio
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('order');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="text-xs font-semibold text-[#D99B58] hover:text-[#E5AA6B] transition-colors cursor-pointer"
                        >
                          Customize &amp; Order
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'order' && (
          <CoffeeOrderStudio
            attachedCup={attachedCup}
            savedPours={savedPours}
            onAddToCart={handleAddToCart}
            onJumpToPourStudio={(base) => {
              if (base) setStudioBaseId(base);
              setActiveTab('studio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'gallery' && (
          <PourGallery
            pours={savedPours}
            onReplayPour={handleReplayFromGallery}
            onOrderPour={handleOrderFromGallery}
            onDeletePour={handleDeletePour}
            onGoToStudio={() => setActiveTab('studio')}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersView
            orders={orders}
            onReorder={handleReorder}
            onAdvanceOrderStatus={handleAdvanceOrderStatus}
            onStartOrdering={() => setActiveTab('order')}
          />
        )}
      </main>

      <footer className="border-t border-[#25211E] bg-[#0D0C0B]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E867E]">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-semibold text-[#F5F2EE]">Crema &amp; Pour</span>
            <span aria-hidden="true">·</span>
            <span>SoHo Roastery &amp; Interactive Latte Art Studio</span>
          </div>
          <div className="flex items-center gap-5">
            <span>Open Daily 7:00 AM – 6:00 PM</span>
            <span aria-hidden="true">·</span>
            <span>Promo code FIRSTPOUR for 15% off</span>
          </div>
        </div>
      </footer>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
        onBrowseOrderMenu={() => setActiveTab('order')}
      />
    </div>
  );
}
