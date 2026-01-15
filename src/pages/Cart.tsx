import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import Icon from '@/components/ui/icon';
import { Checkbox } from '@/components/ui/checkbox';
import { useCart } from '@/contexts/CartContext';
import { usePromoCode } from '@/contexts/PromoCodeContext';
import { calculateItemPrice, getDiscount, getCableDiscount, MASTER_VISIT_ID, calculateFrames, PRODUCTS } from '@/types/electrical';
import ServiceModal from '@/components/ServiceModal';
import ContactModal from '@/components/ContactModal';
import { toast } from '@/hooks/use-toast';

import PageHeader from '@/components/PageHeader';
import PageNavigation from '@/components/PageNavigation';
import BottomNavigation from '@/components/BottomNavigation';

export default function Cart() {
  const navigate = useNavigate();
  const { cart, updateQuantity, removeFromCart, updateOption, toggleAdditionalOption, clearCart, addToCart } = useCart();
  const { appliedPromoCode, discount, applyPromoCode, removePromoCode, recalculateDiscount, isValidating, error: promoError } = usePromoCode();
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingCable, setEditingCable] = useState(false);
  const [manualCableMeters, setManualCableMeters] = useState<number | null>(null);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [autoAddedMaster, setAutoAddedMaster] = useState(false);

  // Автоматически добавляем "Вызов мастера" если корзина пустая
  useEffect(() => {
    if (cart.length === 0 && !autoAddedMaster) {
      const masterVisitProduct = PRODUCTS.find(p => p.id === MASTER_VISIT_ID);
      if (masterVisitProduct && addToCart) {
        addToCart(masterVisitProduct, 1, 'finish', []);
        setAutoAddedMaster(true);
      }
    }
  }, [cart.length, autoAddedMaster, addToCart]);

  // Редирект на /checkout когда в корзине есть товары
  useEffect(() => {
    if (cart.length > 0) {
      navigate('/checkout', { replace: true });
    }
  }, [cart.length, navigate]);

  // Reset edit mode when cart becomes empty
  useEffect(() => {
    if (cart.length === 0 && editMode) {
      setEditMode(false);
    }
  }, [cart.length, editMode]);

  // Recalculate promo discount when cart total changes
  useEffect(() => {
    if (appliedPromoCode) {
      const newTotal = cart.reduce((sum, item) => {
        if (item.product.id === 'auto-cable-wiring') return sum;
        return sum + calculateItemPrice(item);
      }, 0);
      recalculateDiscount(newTotal);
    }
  }, [cart, appliedPromoCode, recalculateDiscount]);

  const totalPrice = cart.reduce((sum, item) => {
    if (item.product.id === 'auto-cable-wiring') return sum;
    return sum + calculateItemPrice(item);
  }, 0);
  
  const totalDiscount = cart.reduce((sum, item) => {
    if (item.product.id === 'auto-cable-wiring') return sum;
    if (item.product.discountApplied) return sum;
    const discount = getDiscount(item.quantity);
    const basePrice = item.selectedOption === 'install-only' ? item.product.priceInstallOnly : item.product.priceWithWiring;
    const fullPrice = basePrice * item.quantity;
    return sum + (fullPrice * discount / 100);
  }, 0);

  const cableItem = cart.find(item => item.product.id === 'auto-cable-wiring');
  const autoCableMeters = cableItem ? cableItem.quantity : 0;
  const cableMeters = manualCableMeters !== null ? manualCableMeters : autoCableMeters;
  const cableCost = cableMeters > 0 ? Math.round(cableMeters * 100 * (1 - getCableDiscount(cableMeters) / 100)) : 0;
  
  const cableDiscount = getCableDiscount(cableMeters);
  const baseCableCost = cableMeters * 100;
  const cableSavings = baseCableCost - cableCost;
  
  const wiringItems = cart.filter(item => item.selectedOption === 'full-wiring' && item.product.id !== 'auto-cable-wiring');
  const totalFrames = calculateFrames(wiringItems);
  
  const subtotal = totalPrice + cableCost;
  const finalTotal = subtotal - discount;

  const masterVisit = cart.find(item => item.product.id === MASTER_VISIT_ID);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartCount = cart.length;

  const handleApplyPromoCode = async () => {
    if (!promoCodeInput.trim()) return;

    const result = await applyPromoCode(promoCodeInput.trim(), subtotal);

    if (result.success) {
      toast({
        title: 'Промокод применён',
        description: 'Скидка будет учтена при оформлении заказа',
      });
      setPromoCodeInput('');
      setShowPromoInput(false);
    } else {
      toast({
        title: 'Ошибка',
        description: result.error || 'Не удалось применить промокод',
        variant: 'destructive',
      });
    }
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <PageHeader />
        
        <PageNavigation onContactClick={() => setShowContactModal(true)} />
        
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3">

          <div className="p-6">
            <Card className="p-8 text-center animate-fadeIn">
              <div className="mb-4">
                <div className="w-20 h-20 mx-auto bg-blue-100 rounded-full flex items-center justify-center">
                  <Icon name="ShoppingCart" size={40} className="text-primary" />
                </div>
              </div>
              <h3 className="text-xl font-bold mb-2">Задачи</h3>
              <p className="text-gray-600 mb-6">
                Добавьте услуги для формирования списка задач
              </p>
              <Button
                onClick={() => navigate('/products')}
                className="w-full h-14 text-lg font-semibold bg-[#EF4444] hover:bg-[#DC2626] text-white shadow-xl"
              >
                <Icon name="Plus" size={20} className="mr-2" />
                Добавить задачи
              </Button>
            </Card>
            
            {/* Как мы работаем */}
            <button
              onClick={() => window.open('https://vk.com/@electro_konig-kak-my-rabotaem', '_blank')}
              className="group relative w-full bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 rounded-2xl p-5 border-2 border-blue-200 hover:border-blue-400 transition-all duration-300 hover:shadow-lg hover:scale-[1.02] text-left mt-6"
            >
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-md flex-shrink-0">
                  <Icon name="Users" size={28} className="text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-gray-900 mb-1">Как мы работаем</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">Узнайте о нашей команде и процессе работы</p>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                  <Icon name="ArrowRight" size={20} className="text-blue-600" />
                </div>
              </div>
            </button>
          </div>
        </div>

        <ContactModal open={showContactModal} onClose={() => setShowContactModal(false)} />
        <ServiceModal open={showServiceModal} onClose={() => setShowServiceModal(false)} />
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-24">
      <PageHeader />
      
      <PageNavigation onContactClick={() => setShowContactModal(true)} />

      <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-6">
        <div className="py-4 space-y-4">

          <div className="bg-white rounded-2xl shadow-lg overflow-hidden animate-fadeIn">
            <div className="p-6 space-y-4">
              
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-700">Задачи</h3>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (confirm('Очистить весь список задач?')) {
                        clearCart();
                        setManualCableMeters(null);
                      }
                    }}
                    className="text-gray-500 hover:text-red-600 hover:bg-red-50"
                    title="Очистить всё"
                  >
                    <Icon name="Trash2" size={18} />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditMode(!editMode)}
                    className={editMode ? "bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold shadow-lg" : "text-xs"}
                  >
                    <Icon name={editMode ? 'Check' : 'Edit'} size={14} className="mr-1" />
                    {editMode ? 'Готово' : 'Редактировать'}
                  </Button>
                </div>
              </div>

              {cart.filter(item => item.product.id !== MASTER_VISIT_ID && item.product.id !== 'auto-cable-wiring').map((item, index) => (
                <div key={item.product.id} className="border-b border-gray-200 pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-gray-400">#{index + 1}</span>
                        <h4 className="font-semibold text-sm">{item.product.name}</h4>
                      </div>
                      
                      {editMode ? (
                        <div className="mt-2 space-y-2">
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                              className="h-7 w-7 p-0"
                            >
                              <Icon name="Minus" size={12} />
                            </Button>
                            <span className="text-sm font-semibold px-2">{item.quantity} ед</span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                              className="h-7 w-7 p-0"
                            >
                              <Icon name="Plus" size={12} />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removeFromCart(item.product.id)}
                              className="h-7 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Icon name="Trash2" size={14} />
                            </Button>
                            {!editMode && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => navigate('/products')}
                                className="h-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50 text-xs"
                                title="Вернуться к выбору услуг"
                              >
                                <Icon name="ArrowLeft" size={14} className="mr-1" />
                                К услугам
                              </Button>
                            )}
                          </div>

                          <div className="space-y-1">
                            {/* Опції для світильника */}
                            {(item.product.id.includes('chandelier-1') || item.product.name.includes('светильник')) && item.product.options && item.product.options.length > 0 && (
                              item.product.options.map(option => (
                                <div key={option.id} className="flex items-center gap-2">
                                  <Checkbox
                                    id={`${item.product.id}-${option.id}`}
                                    checked={item.additionalOptions?.includes(option.id) || false}
                                    onCheckedChange={() => toggleAdditionalOption(item.product.id, option.id)}
                                  />
                                  <label htmlFor={`${item.product.id}-${option.id}`} className="text-xs cursor-pointer">
                                    +{option.price} ₽ {option.name}
                                  </label>
                                </div>
                              ))
                            )}
                            
                            {/* Опція для блоків розеток та додавання розеток/перенесення вимикачів */}
                            {(
                              (item.product.id.includes('block-') && item.product.id.startsWith('wiring-complex')) ||
                              item.product.name.includes('Добавить розетку') ||
                              item.product.name.includes('Добавить выключатель') ||
                              item.product.id.includes('move-switch-alt') ||
                              item.product.id.includes('add-outlet') ||
                              item.product.name.includes('Выключатель перенести')
                            ) && (
                              <div className="flex items-center gap-2">
                                <Checkbox
                                  id={`${item.product.id}-install-blocks`}
                                  checked={item.additionalOptions?.includes('install-blocks') || false}
                                  onCheckedChange={() => toggleAdditionalOption(item.product.id, 'install-blocks')}
                                />
                                <label htmlFor={`${item.product.id}-install-blocks`} className="text-xs cursor-pointer">
                                  Установить розетки/выключатели
                                </label>
                              </div>
                            )}
                            
                            {/* Опції для електролічильника - вибір напруги */}
                            {item.product.id.includes('meter') && (
                              <div className="space-y-2">
                                <p className="text-xs text-gray-600">Напряжение:</p>
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => {
                                      // Logic for 220V will be added
                                    }}
                                    className="px-3 py-1 text-xs border rounded bg-blue-500 text-white"
                                  >
                                    220V (3500 ₽)
                                  </button>
                                  <button
                                    onClick={() => {
                                      // Logic for 380V will be added
                                    }}
                                    className="px-3 py-1 text-xs border rounded hover:bg-gray-100"
                                  >
                                    380V (5500 ₽)
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1">
                          <p className="text-xs text-gray-600">
                            {item.additionalOptions?.includes('install') && `Установить`}
                            {item.product.category !== 'chandelier' && item.additionalOptions?.includes('wiring') && item.additionalOptions?.includes('install') && `, Добавить/перенести`}
                            {item.product.category !== 'chandelier' && item.additionalOptions?.includes('wiring') && !item.additionalOptions?.includes('install') && `Добавить/перенести`}
                            {item.additionalOptions && item.product.options && item.additionalOptions.filter(id => id !== 'install' && id !== 'wiring').length > 0 && `${item.additionalOptions?.includes('install') || item.additionalOptions?.includes('wiring') ? ', + ' : ''}${item.product.options.filter(o => item.additionalOptions?.includes(o.id)).map(o => o.name).join(', ')}`}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    <div className="text-right">
                      <div className="font-bold text-primary">{calculateItemPrice(item).toLocaleString('ru-RU')} ₽</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {item.quantity} {
                          item.product.id === 'auto-cable-wiring' ? 'м' :
                          item.product.name.includes('светильник') || 
                          item.product.name.includes('розет') || 
                          item.product.name.includes('выключатель') ||
                          item.product.name.includes('Добавить розетку') ||
                          item.product.name.includes('Выключатель перенести') ? 'шт' : 'ед'
                        }
                      </div>
                      {!item.product.discountApplied && getDiscount(item.quantity) > 0 && (
                        <div className="text-xs text-green-600 font-semibold">
                          Скидка {getDiscount(item.quantity)}%
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {editMode && (
                <div className="mb-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditMode(false)}
                    className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold shadow-lg"
                  >
                    <Icon name="Check" size={14} className="mr-1" />
                    Выйти из режима редактирования
                  </Button>
                </div>
              )}

              {masterVisit && (
                <div className="border-b border-gray-200 pb-4 bg-orange-50 -mx-6 px-6 py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon name="Truck" size={18} className="text-orange-600" />
                      <span className="font-semibold text-sm">{masterVisit.product.name}</span>
                    </div>
                    <span className="font-bold text-primary">{masterVisit.product.priceInstallOnly} ₽</span>
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-2">
                {cableMeters > 0 && (
                  <div className="mb-3 p-3 rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-blue-200">
                    <div className="flex-1">
                      <div className="font-semibold text-xs text-gray-800 mb-2">
                        Автоматически добавлен монтаж кабеля
                      </div>
                      <div className="text-xs text-gray-600 space-y-1">
                        <div className="flex justify-between items-center">
                          <span>Ориентировочный расход:</span>
                          {editingCable ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                value={manualCableMeters ?? autoCableMeters}
                                onChange={(e) => setManualCableMeters(Math.max(0, parseInt(e.target.value) || 0))}
                                className="w-16 px-2 py-1 text-xs border rounded text-center font-semibold"
                                min="0"
                              />
                              <span className="font-semibold">м</span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingCable(false)}
                                className="h-6 px-2"
                              >
                                <Icon name="Check" size={12} className="text-green-600" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingCable(true)}
                                className="h-6 px-2 hover:bg-gray-700 hover:text-white"
                                title="Изменить метраж"
                              >
                                <Icon name="Edit" size={12} className="text-blue-600" />
                              </Button>
                              <span className="font-semibold">~{cableMeters} метров</span>
                            </div>
                          )}
                        </div>
                        <div className="flex justify-between">
                          <span>Стоимость монтажа:</span>
                          <span className="font-semibold">{cableCost.toLocaleString('ru-RU')} ₽</span>
                        </div>
                        {cableDiscount > 0 && (
                          <div className="flex justify-between text-green-600">
                            <span>Скидка за объем {cableDiscount}%:</span>
                            <span className="font-bold">-{cableSavings.toLocaleString('ru-RU')} ₽</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Работы без учёта кабеля:</span>
                  <span className="font-semibold">{totalPrice.toLocaleString('ru-RU')} ₽</span>
                </div>
                
                {cableMeters > 0 && totalFrames > 0 && (
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Потребуется рамок:</span>
                    <span>{totalFrames} шт</span>
                  </div>
                )}

                {(totalDiscount > 0 || cableSavings > 0) && (
                  <div className="flex justify-between text-sm">
                    <span className="text-green-600">Экономия на объёме:</span>
                    <span className="text-green-600 font-bold">-{(totalDiscount + cableSavings).toLocaleString('ru-RU')} ₽</span>
                  </div>
                )}

                {/* Promo Code Section */}
                <div className="border-t border-gray-200 pt-3 mt-3">
                  {appliedPromoCode ? (
                    <div className="bg-green-50 border-2 border-green-200 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Icon name="Tag" size={18} className="text-green-600" />
                          <div>
                            <span className="font-bold text-green-800">{appliedPromoCode.code}</span>
                            <span className="text-sm text-green-600 ml-2">
                              ({appliedPromoCode.type === 'percentage'
                                ? `-${appliedPromoCode.value}%`
                                : `-${appliedPromoCode.value.toLocaleString('ru-RU')} ₽`})
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            removePromoCode();
                            toast({
                              title: 'Промокод удалён',
                            });
                          }}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 h-7 px-2"
                        >
                          <Icon name="X" size={14} />
                        </Button>
                      </div>
                      <div className="flex justify-between mt-2 text-sm">
                        <span className="text-green-600">Скидка по промокоду:</span>
                        <span className="text-green-600 font-bold">-{discount.toLocaleString('ru-RU')} ₽</span>
                      </div>
                    </div>
                  ) : showPromoInput ? (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Input
                          value={promoCodeInput}
                          onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                          onKeyDown={(e) => e.key === 'Enter' && handleApplyPromoCode()}
                          placeholder="Введите промокод"
                          className="uppercase font-mono"
                          disabled={isValidating}
                        />
                        <Button
                          onClick={handleApplyPromoCode}
                          disabled={!promoCodeInput.trim() || isValidating}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 text-white"
                        >
                          {isValidating ? (
                            <Icon name="RefreshCw" size={14} className="animate-spin" />
                          ) : (
                            <Icon name="Check" size={14} />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setShowPromoInput(false);
                            setPromoCodeInput('');
                          }}
                        >
                          <Icon name="X" size={14} />
                        </Button>
                      </div>
                      {promoError && (
                        <p className="text-xs text-red-600 flex items-center gap-1">
                          <Icon name="AlertCircle" size={12} />
                          {promoError}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowPromoInput(true)}
                      className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 transition-colors"
                    >
                      <Icon name="Tag" size={14} />
                      У меня есть промокод
                    </button>
                  )}
                </div>

                <div className="border-t-2 border-dashed border-gray-300 pt-3 mt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-gray-800">ИТОГО</span>
                    <div className="text-right">
                      {discount > 0 && (
                        <span className="text-sm text-gray-400 line-through mr-2">
                          {subtotal.toLocaleString('ru-RU')} ₽
                        </span>
                      )}
                      <span className="text-2xl font-bold text-primary">
                        {finalTotal.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>


          </div>

          <Button
            onClick={() => navigate('/checkout')}
            size="lg"
            className="w-full h-14 text-lg font-semibold bg-[#EF4444] hover:bg-[#DC2626] text-white shadow-xl"
          >
            Далее
          </Button>

          <Button
            variant="outline"
            onClick={() => navigate('/products')}
            className="w-full"
          >
            <Icon name="Plus" size={16} className="mr-2" />
            Добавить еще
          </Button>
        </div>
      </div>

      <ContactModal open={showContactModal} onClose={() => setShowContactModal(false)} />
      <ServiceModal open={showServiceModal} onClose={() => setShowServiceModal(false)} />
      <BottomNavigation />
    </div>
  );
}
