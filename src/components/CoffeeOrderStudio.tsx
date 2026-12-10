import React, { useEffect, useState } from 'react';
import { Check, Coffee, Plus, Sparkles } from 'lucide-react';
import {
  BEAN_ORIGIN_OPTIONS,
  BaristaArtPresetId,
  CUP_SIZE_OPTIONS,
  CustomCoffeeConfig,
  DRINK_BASES,
  MILK_OPTIONS,
  SIGNATURE_DRINKS,
  STRENGTH_OPTIONS,
  SYRUP_OPTIONS,
  SavedPour,
  SweetnessId,
  TEMP_OPTIONS,
  TOPPING_OPTIONS,
  calculateDrinkPrice,
} from '../types/coffee';
import { ActiveCupExport } from './PourStudio';

interface CoffeeOrderStudioProps {
  attachedCup: ActiveCupExport | null;
  savedPours: SavedPour[];
  onAddToCart: (config: CustomCoffeeConfig, unitPrice: number) => void;
  onJumpToPourStudio: (baseId?: CustomCoffeeConfig['baseId']) => void;
}

const DEFAULT_CONFIG: CustomCoffeeConfig = {
  baseId: 'espresso',
  size: '12oz',
  strength: 'double',
  beanOrigin: 'house',
  milk: 'oat',
  temperature: 'hot',
  syrup: 'none',
  sweetness: '0',
  toppings: [],
  artMode: 'tulip',
  sleeveName: '',
  baristaNotes: '',
};

const BARISTA_ART_PRESETS: { id: BaristaArtPresetId; label: string }[] = [
  { id: 'heart', label: 'Heart' },
  { id: 'tulip', label: 'Tulip' },
  { id: 'rosetta', label: 'Rosetta' },
  { id: 'swan', label: 'Swan' },
  { id: 'none', label: 'No Art' },
];

export default function CoffeeOrderStudio({
  attachedCup,
  savedPours,
  onAddToCart,
  onJumpToPourStudio,
}: CoffeeOrderStudioProps) {
  const [config, setConfig] = useState<CustomCoffeeConfig>(DEFAULT_CONFIG);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!attachedCup) return;
    const autoToppings: string[] = [];
    if (attachedCup.usedChocSauce) autoToppings.push('Dark Chocolate Drizzle');
    if (attachedCup.usedCaramelSauce) autoToppings.push('Caramel Sauce Feathering');
    if (attachedCup.usedDusting === 'cocoa') autoToppings.push('Dutch Cocoa Dusting');
    if (attachedCup.usedDusting === 'cinnamon') autoToppings.push('Ceylon Cinnamon Dusting');
    if (attachedCup.usedDusting === 'matcha') autoToppings.push('Uji Matcha Dusting');

    setConfig((prev) => ({
      ...prev,
      baseId: attachedCup.baseId,
      toppings: autoToppings,
      artMode: 'custom_pour',
      customPourTitle: attachedCup.title,
      customPourImage: attachedCup.imageDataUrl,
    }));
  }, [attachedCup]);

  const activeBase = DRINK_BASES.find((b) => b.id === config.baseId) ?? DRINK_BASES[0];
  const unitPrice = calculateDrinkPrice(config);

  const toggleTopping = (label: string) => {
    setConfig((prev) => ({
      ...prev,
      toppings: prev.toppings.includes(label)
        ? prev.toppings.filter((t) => t !== label)
        : [...prev.toppings, label],
    }));
  };

  const applySignaturePreset = (presetConfig: Partial<CustomCoffeeConfig>) => {
    setConfig((prev) => ({
      ...DEFAULT_CONFIG,
      ...presetConfig,
      sleeveName: prev.sleeveName,
      customPourImage: prev.artMode === 'custom_pour' ? prev.customPourImage : undefined,
      customPourTitle: prev.artMode === 'custom_pour' ? prev.customPourTitle : undefined,
    }));
    document.getElementById('custom-order-builder')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectSavedPour = (pour: SavedPour) => {
    setConfig((prev) => ({
      ...prev,
      baseId: pour.baseId,
      artMode: 'custom_pour',
      customPourId: pour.id,
      customPourTitle: pour.title,
      customPourImage: pour.imageDataUrl,
    }));
  };

  const handleAdd = () => {
    onAddToCart(config, unitPrice);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  const sizeLabel = CUP_SIZE_OPTIONS.find((s) => s.id === config.size)?.label ?? '12 oz Regular';
  const milkLabel = MILK_OPTIONS.find((m) => m.id === config.milk)?.label ?? 'Oat Barista';
  const tempLabel = TEMP_OPTIONS.find((t) => t.id === config.temperature)?.label ?? 'Hot (145°F)';
  const syrupLabel = SYRUP_OPTIONS.find((s) => s.id === config.syrup)?.label ?? 'No Syrup';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20 space-y-14">
      {/* Editorial Dark Bar Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center py-2">
          <p className="text-xs font-medium tracking-wide text-[#A69E95] mb-2">
            Specialty Espresso &amp; Botanical Bar · Crafted to Order
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#F5F2EE] leading-[1.1]">
            Your custom coffee, poured to match your design.
          </h1>
          <p className="mt-4 text-base text-[#A69E95] max-w-xl leading-relaxed">
            Every cup is pulled fresh from single-origin lots or stone-milled Kyoto teas. Dial in your milk, roast, and sweetness — or attach a pour straight from the Pour Studio canvas for our baristas to replicate live.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#custom-order-builder"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#141210] bg-[#D99B58] rounded-lg hover:bg-[#E5AA6B] transition-colors whitespace-nowrap shrink-0"
            >
              Customize a Drink
            </a>
            <button
              type="button"
              onClick={() => onJumpToPourStudio(config.baseId)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#F5F2EE] bg-[#1C1917] border border-[#2F2A26] rounded-lg hover:border-[#D99B58] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pour Custom Art First
            </button>
          </div>
          <div className="mt-8 pt-6 border-t border-[#26221E] grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="font-mono-tabular font-semibold text-[#F5F2EE]">8 min</p>
              <p className="text-xs text-[#8E867E] mt-0.5">Average bar prep</p>
            </div>
            <div>
              <p className="font-mono-tabular font-semibold text-[#F5F2EE]">6 Bases</p>
              <p className="text-xs text-[#8E867E] mt-0.5">Espresso, Matcha, Ube</p>
            </div>
            <div>
              <p className="font-mono-tabular font-semibold text-[#F5F2EE]">145°F</p>
              <p className="text-xs text-[#8E867E] mt-0.5">Silky microfoam standard</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative w-full h-full min-h-[300px] lg:min-h-[400px] rounded-2xl overflow-hidden bg-[#1A1816] border border-[#2A2623]">
            <img
              src="/src/assets/images/hero_barista_pour_1796894554834.jpg"
              alt="Barista pouring microfoam rosetta latte art into a handmade ceramic cup"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Signature House Collection */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-[#26221E]">
          <div>
            <p className="text-xs font-medium text-[#A69E95]">House Signatures</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EE] mt-0.5">
              Start from a barista favorite
            </h2>
          </div>
          <p className="text-xs text-[#8E867E]">Select any cup to load its recipe into the customizer below</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          {SIGNATURE_DRINKS.map((drink) => (
            <article
              key={drink.id}
              className="group bg-[#181614] border border-[#2A2623] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] w-full bg-[#1F1C19] overflow-hidden">
                <img
                  src={drink.imageUrl}
                  alt={drink.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#9C948B]">{drink.subtitle}</p>
                  <div className="flex items-baseline justify-between gap-3 mt-1">
                    <h3 className="text-base font-semibold text-[#F5F2EE]">{drink.title}</h3>
                    <span className="text-sm font-mono-tabular font-semibold text-[#D99B58] shrink-0">
                      ${drink.price.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-[#8E867E] mt-2">{drink.tastingNotes}</p>
                </div>

                <div className="mt-4 pt-4 border-t border-[#26221E] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => applySignaturePreset(drink.config)}
                    className="text-xs font-semibold text-[#D99B58] hover:text-[#E5AA6B] transition-colors cursor-pointer"
                  >
                    Customize Recipe
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const full: CustomCoffeeConfig = { ...DEFAULT_CONFIG, ...drink.config };
                      onAddToCart(full, calculateDrinkPrice(full));
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#F5F2EE] bg-[#221F1C] border border-[#342E29] rounded-md hover:border-[#D99B58] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Quick Add
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Contiguous Two-Column Custom Coffee Builder */}
      <section id="custom-order-builder" className="scroll-mt-24">
        <div className="pb-5 border-b border-[#26221E]">
          <p className="text-xs font-medium text-[#A69E95]">Custom Coffee Builder</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EE] mt-0.5">
            Craft your exact cup
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6 items-start">
          {/* LEFT: Sticky Live Order Preview & Attached Latte Art */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 bg-[#181614] border border-[#2A2623] rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-[#9C948B]">Selected Drink</p>
                <h3 className="font-display text-xl font-semibold text-[#F5F2EE] mt-0.5">
                  {activeBase.name}
                </h3>
              </div>
              <span className="font-mono-tabular text-xl font-semibold text-[#D99B58]">
                ${unitPrice.toFixed(2)}
              </span>
            </div>

            {/* Live Attached Cup Preview */}
            <div className="bg-[radial-gradient(circle_at_50%_45%,#241F1B_0%,#12100E_100%)] rounded-xl p-5 flex flex-col items-center justify-center min-h-[250px] border border-[#2A2521]">
              {config.artMode === 'custom_pour' && config.customPourImage ? (
                <>
                  <img
                    src={config.customPourImage}
                    alt={config.customPourTitle || 'Your custom poured latte art'}
                    className="w-48 h-48 object-contain"
                  />
                  <p className="text-xs font-medium text-[#F5F2EE] mt-2">
                    Attached Pour: {config.customPourTitle || 'Studio Creation'}
                  </p>
                </>
              ) : (
                <div className="flex flex-col items-center text-center py-6">
                  <div
                    className="w-32 h-32 rounded-full border-8 border-[#EAE5DD] shadow-lg flex items-center justify-center"
                    style={{ backgroundColor: activeBase.swatchHex }}
                  >
                    <Coffee className="w-10 h-10 text-[#FAF8F5]/85" />
                  </div>
                  <p className="text-xs font-medium text-[#F5F2EE] mt-4">
                    Barista Pattern: {BARISTA_ART_PRESETS.find((p) => p.id === config.artMode)?.label ?? 'Tulip'}
                  </p>
                  <p className="text-[11px] text-[#8E867E] mt-1">
                    Or pour your own latte art in the Studio and attach it to this cup.
                  </p>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onJumpToPourStudio(config.baseId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F5F2EE] bg-[#1E1B18] border border-[#342E29] rounded-md hover:border-[#D99B58] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D99B58]" />
                  Pour Custom Art in Studio
                </button>
              </div>
            </div>

            {savedPours.length > 0 && (
              <div>
                <p className="text-xs font-medium text-[#A69E95] mb-2">
                  Or attach from your Pour Gallery:
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {savedPours.slice(0, 6).map((pour) => (
                    <button
                      key={pour.id}
                      type="button"
                      onClick={() => handleSelectSavedPour(pour)}
                      className={`shrink-0 flex items-center gap-2 p-1.5 pr-3 rounded-lg border transition-colors cursor-pointer ${
                        config.artMode === 'custom_pour' && config.customPourImage === pour.imageDataUrl
                          ? 'border-[#D99B58] bg-[#241F1B]'
                          : 'border-[#2A2623] bg-[#12100E] hover:border-[#443C35]'
                      }`}
                    >
                      <img
                        src={pour.imageDataUrl}
                        alt={pour.title}
                        className="w-8 h-8 rounded object-cover bg-[#181614]"
                      />
                      <span className="text-xs font-medium text-[#F5F2EE] max-w-[96px] truncate">
                        {pour.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#26221E] space-y-1.5 text-xs text-[#A69E95]">
              <p>
                {sizeLabel} · {milkLabel} · {tempLabel}
              </p>
              <p>
                {STRENGTH_OPTIONS.find((s) => s.id === config.strength)?.label}
                {config.syrup !== 'none' ? ` · ${syrupLabel} (${config.sweetness}%)` : ' · Unsweetened'}
              </p>
              {config.toppings.length > 0 && <p>Finishing: {config.toppings.join(', ')}</p>}
              {config.sleeveName.trim() && (
                <p className="text-[#F5F2EE] font-medium">Cup sleeve: “{config.sleeveName.trim()}”</p>
              )}
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="w-full py-3 px-5 rounded-xl text-sm font-semibold text-[#141210] bg-[#D99B58] hover:bg-[#E5AA6B] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  Added to Bag
                </>
              ) : (
                <>
                  Add Custom Cup to Bag · <span className="font-mono-tabular">${unitPrice.toFixed(2)}</span>
                </>
              )}
            </button>
          </div>

          {/* RIGHT: Structured Barista Customizer */}
          <div className="lg:col-span-7 bg-[#181614] border border-[#2A2623] rounded-2xl p-6 sm:p-7 space-y-7">
            {/* 01. Base Drink */}
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-[#F5F2EE]">01. Drink Base</h3>
                <span className="text-xs text-[#9C948B]">{activeBase.originNote}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {DRINK_BASES.map((base) => (
                  <button
                    key={base.id}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, baseId: base.id }))}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      config.baseId === base.id
                        ? 'border-[#D99B58] bg-[#241F1B]'
                        : 'border-[#2A2623] bg-[#12100E] hover:border-[#443C35]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-white/15"
                          style={{ backgroundColor: base.swatchHex }}
                        />
                        <span className="text-xs font-semibold text-[#F5F2EE] truncate">
                          {base.shortName}
                        </span>
                      </span>
                      <span className="text-xs font-mono-tabular text-[#A69E95]">
                        ${base.basePrice.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#8E867E] mt-1 truncate">{base.originNote}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 02. Size & Temperature */}
            <div className="pt-6 border-t border-[#26221E] grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-[#F5F2EE] mb-3">02. Cup Size</h3>
                <div className="space-y-2">
                  {CUP_SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, size: opt.id }))}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        config.size === opt.id
                          ? 'border-[#D99B58] bg-[#241F1B]'
                          : 'border-[#2A2623] bg-[#12100E] hover:border-[#443C35]'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#F5F2EE]">{opt.label}</p>
                        <p className="text-[11px] text-[#8E867E]">{opt.detail}</p>
                      </div>
                      <span className="text-xs font-mono-tabular text-[#A69E95]">
                        {opt.priceDelta === 0
                          ? 'Included'
                          : opt.priceDelta > 0
                          ? `+$${opt.priceDelta.toFixed(2)}`
                          : `-$${Math.abs(opt.priceDelta).toFixed(2)}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#F5F2EE] mb-3">03. Temperature</h3>
                <div className="space-y-2">
                  {TEMP_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, temperature: opt.id }))}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        config.temperature === opt.id
                          ? 'border-[#D99B58] bg-[#241F1B]'
                          : 'border-[#2A2623] bg-[#12100E] hover:border-[#443C35]'
                      }`}
                    >
                      <span className="text-xs font-semibold text-[#F5F2EE]">{opt.label}</span>
                      <span className="text-[11px] text-[#8E867E]">{opt.note}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 04. Espresso Strength & Single-Origin Roast */}
            <div className="pt-6 border-t border-[#26221E] space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-[#F5F2EE] mb-3">
                  04. {activeBase.isCoffee ? 'Espresso Shots' : 'Tea & Botanical Strength'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STRENGTH_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, strength: opt.id }))}
                      className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        config.strength === opt.id
                          ? 'border-[#F5F2EE] bg-[#F5F2EE] text-[#141210]'
                          : 'border-[#2A2623] bg-[#12100E] text-[#F5F2EE] hover:border-[#443C35]'
                      }`}
                    >
                      <p className="text-xs font-medium truncate">{opt.label}</p>
                      <p
                        className={`text-[11px] font-mono-tabular mt-0.5 ${
                          config.strength === opt.id ? 'text-[#57534E]' : 'text-[#8E867E]'
                        }`}
                      >
                        {opt.priceDelta === 0
                          ? 'Standard'
                          : opt.priceDelta > 0
                          ? `+$${opt.priceDelta.toFixed(2)}`
                          : `-$${Math.abs(opt.priceDelta).toFixed(2)}`}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {activeBase.isCoffee && (
                <div>
                  <h4 className="text-xs font-semibold text-[#A69E95] mb-2.5">Single-Origin Bean Selection</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {BEAN_ORIGIN_OPTIONS.map((origin) => (
                      <button
                        key={origin.id}
                        type="button"
                        onClick={() => setConfig((c) => ({ ...c, beanOrigin: origin.id }))}
                        className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                          config.beanOrigin === origin.id
                            ? 'border-[#D99B58] bg-[#241F1B]'
                            : 'border-[#2A2623] bg-[#12100E] hover:border-[#443C35]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#F5F2EE]">{origin.label}</span>
                          <span className="text-[11px] font-mono-tabular text-[#A69E95]">
                            {origin.priceDelta > 0 ? `+$${origin.priceDelta.toFixed(2)}` : 'House'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#8E867E] mt-0.5">{origin.note}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 05. Milk Choice */}
            <div className="pt-6 border-t border-[#26221E]">
              <h3 className="text-sm font-semibold text-[#F5F2EE] mb-3">05. Milk Selection</h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {MILK_OPTIONS.map((milk) => (
                  <button
                    key={milk.id}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, milk: milk.id }))}
                    className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      config.milk === milk.id
                        ? 'border-[#F5F2EE] bg-[#F5F2EE] text-[#141210]'
                        : 'border-[#2A2623] bg-[#12100E] text-[#F5F2EE] hover:border-[#443C35]'
                    }`}
                  >
                    <p className="text-xs font-medium truncate">{milk.label}</p>
                    <p
                      className={`text-[11px] font-mono-tabular mt-0.5 ${
                        config.milk === milk.id ? 'text-[#57534E]' : 'text-[#8E867E]'
                      }`}
                    >
                      {milk.priceDelta > 0 ? `+$${milk.priceDelta.toFixed(2)}` : 'Included'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* 06. House Syrups & Sweetness */}
            <div className="pt-6 border-t border-[#26221E] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#F5F2EE]">06. House Syrup &amp; Sweetness</h3>
                <div className="flex items-center gap-1 p-1 bg-[#12100E] border border-[#2A2623] rounded-lg">
                  {(['0', '50', '100', '125'] as SweetnessId[]).map((sw) => (
                    <button
                      key={sw}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, sweetness: sw }))}
                      className={`px-2.5 py-1 text-xs font-mono-tabular font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        config.sweetness === sw
                          ? 'bg-[#D99B58] text-[#141210]'
                          : 'text-[#A69E95] hover:text-[#F5F2EE]'
                      }`}
                    >
                      {sw}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SYRUP_OPTIONS.map((syr) => (
                  <button
                    key={syr.id}
                    type="button"
                    onClick={() =>
                      setConfig((c) => ({
                        ...c,
                        syrup: syr.id,
                        sweetness: syr.id === 'none' ? '0' : c.sweetness === '0' ? '100' : c.sweetness,
                      }))
                    }
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      config.syrup === syr.id
                        ? 'border-[#D99B58] bg-[#241F1B]'
                        : 'border-[#2A2623] bg-[#12100E] hover:border-[#443C35]'
                    }`}
                  >
                    <span className="text-xs font-medium text-[#F5F2EE] truncate">{syr.label}</span>
                    <span className="text-[11px] font-mono-tabular text-[#8E867E] ml-2 shrink-0">
                      {syr.priceDelta > 0 ? `+$${syr.priceDelta.toFixed(2)}` : '—'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 07. Latte Art & Finishing Toppings */}
            <div className="pt-6 border-t border-[#26221E] space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-[#F5F2EE] mb-2.5">07. Barista Latte Art</h3>
                <div className="flex flex-wrap gap-2">
                  {config.customPourImage && (
                    <button
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, artMode: 'custom_pour' }))}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        config.artMode === 'custom_pour'
                          ? 'bg-[#D99B58] text-[#141210] border-[#D99B58]'
                          : 'bg-[#12100E] text-[#F5F2EE] border-[#2A2623]'
                      }`}
                    >
                      My Studio Pour
                    </button>
                  )}
                  {BARISTA_ART_PRESETS.map((art) => (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, artMode: art.id }))}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        config.artMode === art.id
                          ? 'bg-[#F5F2EE] text-[#141210] border-[#F5F2EE]'
                          : 'bg-[#12100E] text-[#A69E95] border-[#2A2623] hover:text-[#F5F2EE]'
                      }`}
                    >
                      {art.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#A69E95] mb-2.5">Sauces &amp; Stencil Dustings</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TOPPING_OPTIONS.map((top) => {
                    const active = config.toppings.includes(top.label);
                    return (
                      <button
                        key={top.label}
                        type="button"
                        onClick={() => toggleTopping(top.label)}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D99B58] bg-[#241F1B]'
                            : 'border-[#2A2623] bg-[#12100E] hover:border-[#443C35]'
                        }`}
                      >
                        <span className="text-xs font-medium text-[#F5F2EE]">{top.label}</span>
                        <span className="text-[11px] font-mono-tabular text-[#A69E95]">
                          +${top.priceDelta.toFixed(2)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 08. Personalization */}
            <div className="pt-6 border-t border-[#26221E] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sleeve-name" className="block text-xs font-semibold text-[#F5F2EE] mb-1.5">
                  Name on Cup Sleeve
                </label>
                <input
                  id="sleeve-name"
                  type="text"
                  maxLength={28}
                  value={config.sleeveName}
                  onChange={(e) => setConfig((c) => ({ ...c, sleeveName: e.target.value }))}
                  placeholder="e.g. Alex"
                  className="w-full px-3 py-2 text-sm bg-[#12100E] border border-[#2A2623] rounded-lg text-[#F5F2EE] placeholder:text-[#6E6760] focus:outline-none focus:border-[#D99B58]"
                />
              </div>
              <div>
                <label htmlFor="barista-notes" className="block text-xs font-semibold text-[#F5F2EE] mb-1.5">
                  Barista Notes
                </label>
                <input
                  id="barista-notes"
                  type="text"
                  maxLength={80}
                  value={config.baristaNotes}
                  onChange={(e) => setConfig((c) => ({ ...c, baristaNotes: e.target.value }))}
                  placeholder="e.g. Light foam, extra dry"
                  className="w-full px-3 py-2 text-sm bg-[#12100E] border border-[#2A2623] rounded-lg text-[#F5F2EE] placeholder:text-[#6E6760] focus:outline-none focus:border-[#D99B58]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
