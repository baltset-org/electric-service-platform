import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';
import { PRODUCTS, CartItem } from '@/types/electrical';
import { ServiceContainer } from './types';
import { getInitialContainers } from './initialContainers';
import { toast } from '@/hooks/use-toast';

function loadContainersFromCart(cart: CartItem[]): ServiceContainer[] {
  const containers = getInitialContainers();
  
  cart.forEach(cartItem => {
    const productId = cartItem.product.id;
    
    if (productId === 'auto-cable-wiring') {
      return;
    }
    
    containers.forEach(container => {
      if (productId.startsWith(container.productId + '-')) {
        const optionId = productId.substring(container.productId.length + 1);
        const option = container.options.find(opt => opt.id === optionId);
        
        if (option) {
          option.enabled = true;
          option.quantity = cartItem.quantity;
          
          if (option.id === 'replace-switch' || option.id === 'replace-outlet' || option.id === 'install') {
            const qty = cartItem.quantity;
            if (qty >= 21) {
              option.discount = { minQuantity: 21, percent: 20 };
            } else if (qty >= 11) {
              option.discount = { minQuantity: 11, percent: 15 };
            } else if (qty >= 6) {
              option.discount = { minQuantity: 6, percent: 10 };
            } else if (qty >= 3) {
              option.discount = { minQuantity: 3, percent: 5 };
            } else {
              option.discount = undefined;
            }
          }
        }
      }
    });
  });
  
  return containers;
}

export function useProductsLogic() {
  const navigate = useNavigate();
  const location = useLocation();
  const { addToCart, cart, clearCart, removeFromCart, updateQuantity } = useCart();
  const [containers, setContainers] = useState<ServiceContainer[]>(() => loadContainersFromCart(cart));

  // Синхронизируем контейнеры с корзиной при изменении корзины или пути
  // ВАЖНО: Сохраняем expanded состояние контейнеров при обновлении
  useEffect(() => {
    const newContainers = loadContainersFromCart(cart);
    setContainers(prev => {
      // Если это первая загрузка, просто используем новые контейнеры
      if (prev.length === 0) {
        return newContainers;
      }
      // Сохраняем expanded состояние при обновлении
      return newContainers.map(newContainer => {
        const existingContainer = prev.find(c => c.productId === newContainer.productId);
        if (existingContainer) {
          return {
            ...newContainer,
            expanded: existingContainer.expanded // Сохраняем expanded состояние
          };
        }
        return newContainer;
      });
    });
  }, [location.pathname, cart.length]);

  const toggleContainer = (containerIndex: number) => {
    setContainers(prev => prev.map((container, idx) => {
      if (idx === containerIndex) {
        return { ...container, expanded: !container.expanded };
      }
      if (container.sectionCategory === 'wiring' && prev[containerIndex].sectionCategory === 'wiring') {
        return container;
      }
      if (prev[containerIndex].sectionCategory === 'wiring' && prev[containerIndex].expanded === false) {
        return { ...container, expanded: false };
      }
      return container;
    }));
  };

  const toggleOption = (containerIndex: number, optionId: string) => {
    // Используем функциональное обновление для получения актуального состояния
    setContainers(prev => {
      const container = prev[containerIndex];
      if (!container) return prev;
      
      const option = container.options.find(opt => opt.id === optionId);
      if (!option) return prev;
      
      const wasEnabled = option.enabled;
      const product = PRODUCTS.find(p => p.id === container.productId);
      const productId = `${container.productId}-${optionId}`;
      
      // Обновляем состояние контейнеров
      const updated = prev.map((c, idx) => {
        if (idx === containerIndex) {
          const updatedOptions = c.options.map(opt => 
            opt.id === optionId ? { ...opt, enabled: !opt.enabled } : opt
          );
          
          const hasAnyEnabled = updatedOptions.some(opt => opt.enabled && !opt.isInfo);
          
          const finalOptions = updatedOptions.map(opt => {
            if (opt.id === 'equipment-fee') {
              return { ...opt, enabled: hasAnyEnabled };
            }
            return opt;
          });
          
          return { ...c, options: finalOptions };
        }
        return c;
      });
      
      // Синхронизируем с корзиной ПОСЛЕ обновления state
      setTimeout(() => {
        if (!wasEnabled) {
          // Добавляем в корзину
          let productToAdd = product;

          // Если продукт не найден в PRODUCTS (например, для контейнеров из Supabase),
          // создаём виртуальный продукт
          if (!productToAdd) {
            // Определяем категорию на основе container
            let category: 'switch' | 'outlet' | 'cable' | 'chandelier' = 'outlet';
            if (container.category === 'chandelier') category = 'chandelier';
            else if (container.category === 'switch') category = 'switch';
            else if (container.category === 'wiring') category = 'cable';

            productToAdd = {
              id: container.productId,
              type: 'outlet-single' as any,
              name: container.productName,
              image: 'https://cdn.poehali.dev/files/outlet-single.jpg',
              description: container.productDescription || container.productName,
              category: category,
              serviceCategory: 'popular' as const,
              installType: 'finish' as const,
              slots: 0,
              priceInstallOnly: option.price,
              priceWithWiring: option.price
            };
          }

          const virtualProduct = {
            ...productToAdd,
            id: productId,
            name: option.name,
            description: option.name,
            priceInstallOnly: option.price,
            priceWithWiring: option.price,
            options: []
          };
          addToCart(virtualProduct, option.quantity || 1, 'install-only');

          // Проверяем, нужно ли добавить надбавку за вредную работу
          // Надбавка добавляется для ЛЮБОЙ опции из контейнера "Электромонтажные работы" (wiring-complex)
          // или для конкретных опций из других контейнеров
          const needsEquipmentFee = container.productId === 'wiring-complex' ||
                                    option.id === 'add-outlet' || 
                                    option.id.startsWith('block-') || 
                                    option.id === 'move-switch' || 
                                    option.id === 'move-switch-alt';
          
          if (needsEquipmentFee) {
            // Проверяем, не добавлена ли уже надбавка
            const equipmentFeeInCart = cart.find(item => item.product.id === 'equipment-fee');
            if (!equipmentFeeInCart) {
              const wiringProduct = PRODUCTS.find(p => p.id === 'wiring-complex') || PRODUCTS.find(p => p.id === 'chandelier-1');
              if (wiringProduct) {
                const equipmentProduct = {
                  ...wiringProduct,
                  id: 'equipment-fee',
                  name: 'Надбавка за вредную работу',
                  description: '',
                  priceInstallOnly: 2500,
                  priceWithWiring: 2500,
                  discountApplied: true,
                  options: []
                };
                // Добавляем надбавку только один раз
                setTimeout(() => {
                  const currentCart = cart;
                  const alreadyExists = currentCart.find(item => item.product.id === 'equipment-fee');
                  if (!alreadyExists) {
                    addToCart(equipmentProduct, 1, 'full-wiring');
                  }
                }, 0);
              }
            }
          }

          // Показываем уведомление
          toast({
            title: "✓ Добавлено в список задач",
            description: option.name,
            duration: 2000,
          });
        } else {
          // Удаляем из корзины
          removeFromCart(productId);

          // Проверяем, нужно ли удалить надбавку за вредную работу
          // Проверяем, есть ли еще услуги, требующие надбавку
          const stillNeedsFee = updated.some(c => {
            // Если это контейнер "Электромонтажные работы", проверяем любую включенную опцию
            if (c.productId === 'wiring-complex') {
              return c.options.some(opt => opt.enabled && !opt.isInfo && opt.id !== 'equipment-fee');
            }
            // Для других контейнеров проверяем конкретные опции
            return c.options.some(opt => 
              opt.enabled && !opt.isInfo && (
                opt.id === 'add-outlet' || 
                opt.id.startsWith('block-') || 
                opt.id === 'move-switch' || 
                opt.id === 'move-switch-alt'
              )
            );
          });
          
          // Если больше нет услуг, требующих надбавку, удаляем её
          if (!stillNeedsFee) {
            setTimeout(() => removeFromCart('equipment-fee'), 0);
          }

          // Показываем уведомление
          toast({
            title: "Удалено из списка",
            description: option.name,
            duration: 1500,
          });
        }
      }, 0);

      return updated;
    });
  };


  const updateOptionQuantity = (containerIndex: number, optionId: string, newQuantity: number) => {
    // Получаем текущее состояние
    const container = containers[containerIndex];
    if (!container) return;
    
    const option = container.options.find(opt => opt.id === optionId);
    const productId = `${container.productId}-${optionId}`;
    
    if (newQuantity <= 0) {
      // Обновляем состояние - отключаем опцию
      setContainers(prev => prev.map((c, idx) => {
        if (idx === containerIndex) {
          const updatedOptions = c.options.map(opt => 
            opt.id === optionId ? { ...opt, enabled: false, quantity: 1 } : opt
          );
          
          const hasAnyEnabled = updatedOptions.some(opt => opt.enabled && !opt.isInfo);
          
          const finalOptions = updatedOptions.map(opt => {
            if (opt.id === 'equipment-fee') {
              return { ...opt, enabled: hasAnyEnabled };
            }
            return opt;
          });
          
          return { ...c, options: finalOptions };
        }
        return c;
      }));
      
      // Удаляем из корзины
      if (option?.enabled) {
        setTimeout(() => removeFromCart(productId), 0);
      }
      return;
    }
    
    // Обновляем количество
    setContainers(prev => prev.map((c, idx) => {
      if (idx === containerIndex) {
        return {
          ...c,
          options: c.options.map(opt => {
            if (opt.id === optionId) {
              const updatedOpt = { ...opt, quantity: newQuantity };
              // Упрощенная система скидок: максимум 15%
              if (opt.id === 'replace-switch' || opt.id === 'replace-outlet' || opt.id === 'install') {
                if (newQuantity >= 10) {
                  updatedOpt.discount = { minQuantity: 10, percent: 15 };
                } else if (newQuantity >= 5) {
                  updatedOpt.discount = { minQuantity: 5, percent: 10 };
                } else {
                  updatedOpt.discount = undefined;
                }
              }
              return updatedOpt;
            }
            return opt;
          })
        };
      }
      return c;
    }));
    
    // Обновляем количество в корзине
    if (option?.enabled) {
      setTimeout(() => updateQuantity(productId, newQuantity), 0);
    }
  };

  const updateVoltage = (containerIndex: number, optionId: string, voltage: '220V' | '380V') => {
    setContainers(prev => prev.map((container, idx) => {
      if (idx === containerIndex) {
        return {
          ...container,
          options: container.options.map(opt => {
            if (opt.id === optionId && opt.voltageOptions) {
              return { 
                ...opt, 
                selectedVoltage: voltage,
                price: opt.voltageOptions[voltage]
              };
            }
            return opt;
          })
        };
      }
      return container;
    }));
  };

  const calculateContainerTotal = (container: ServiceContainer) => {
    return container.options
      .filter(opt => opt.enabled && !opt.customPrice)
      .reduce((sum, opt) => {
        let price = opt.price * opt.quantity;
        
        if (opt.discount && opt.quantity >= opt.discount.minQuantity) {
          price = price * (1 - opt.discount.percent / 100);
        }
        
        return sum + price;
      }, 0);
  };

  const calculateGrandTotal = () => {
    let total = containers.reduce((sum, container) => sum + calculateContainerTotal(container), 0);
    
    if (hasWiringOptions) {
      const cableMeters = calculateEstimatedCableMeters();
      const cablePrice = cableMeters * 100;
      
      let cableDiscount = 0;
      if (cableMeters > 200) {
        cableDiscount = 0.20;
      } else if (cableMeters > 100) {
        cableDiscount = 0.10;
      } else if (cableMeters > 50) {
        cableDiscount = 0.05;
      }
      
      total += cablePrice * (1 - cableDiscount);
    }
    
    return total;
  };

  const handleAddToCart = () => {
    clearCart();
    
    const wiringProduct = PRODUCTS.find(p => p.id === 'chandelier-1');
    
    if (hasWiringOptions && wiringProduct) {
      const cableMeters = calculateEstimatedCableMeters();
      const baseCablePrice = 100;
      
      let cableDiscount = 0;
      if (cableMeters > 200) {
        cableDiscount = 0.20;
      } else if (cableMeters > 100) {
        cableDiscount = 0.10;
      } else if (cableMeters > 50) {
        cableDiscount = 0.05;
      }
      
      const finalCablePrice = baseCablePrice * (1 - cableDiscount);
      
      const cableVirtualProduct: typeof wiringProduct = {
        ...wiringProduct,
        id: 'auto-cable-wiring',
        name: 'Монтаж кабеля',
        description: cableDiscount > 0 
          ? `Примерный метраж: ${cableMeters}м (скидка ${cableDiscount * 100}%)`
          : `Примерный метраж: ${cableMeters}м`,
        priceInstallOnly: finalCablePrice,
        priceWithWiring: finalCablePrice,
        discountApplied: true,
        options: []
      };
      addToCart(cableVirtualProduct, cableMeters, 'full-wiring');
    }
    
    let needsEquipmentFee = false;
    
    containers.forEach(container => {
      container.options.forEach(option => {
        if (option.enabled && !option.customPrice && !option.isInfo) {
          if (container.productId === 'wiring-complex' || option.id === 'move-switch-alt') {
            needsEquipmentFee = true;
          }
          
          let product = PRODUCTS.find(p => p.id === container.productId);
          
          if (!product) {
            product = PRODUCTS.find(p => p.id === 'chandelier-1');
          }
          
          if (product) {
            let finalPrice = option.price;
            
            if (option.discount && option.quantity >= option.discount.minQuantity) {
              finalPrice = finalPrice * (1 - option.discount.percent / 100);
            }
            
            if (option.id.startsWith('block-') || option.id === 'add-outlet' || option.id === 'move-switch' || option.id === 'move-switch-alt' || 
                option.id === 'cable-10m' || option.id === 'cable-corrugated' || option.id === 'breaker-install' || 
                option.id === 'breaker-replace' || option.id === 'meter' || option.id === 'input-cable' ||
                option.id === 'box-surface' || option.id === 'box-flush' || option.id === 'drilling-porcelain' || 
                option.id === 'electrical-install' || option.id === 'gas-sensor' || option.id === 'replace-switch' || option.id === 'replace-outlet') {
              
              const noAutoDiscount = option.id === 'add-outlet' || option.id.startsWith('block-') || 
                                     option.id === 'move-switch' || option.id === 'move-switch-alt' ||
                                     option.id === 'box-surface' || option.id === 'input-cable' ||
                                     option.id === 'gas-sensor' || option.id === 'meter' ||
                                     option.id === 'box-flush';
              
              const virtualProduct: typeof product = {
                ...product,
                id: `${container.productId}-${option.id}`,
                name: option.name,
                description: option.name,
                priceInstallOnly: finalPrice,
                priceWithWiring: finalPrice,
                discountApplied: noAutoDiscount || option.discount !== undefined
              };
              addToCart(virtualProduct, option.quantity, 'full-wiring');
            } else if (option.id === 'install' || option.id === 'crystal') {
              const virtualProduct: typeof product = {
                ...product,
                id: `${container.productId}-${option.id}`,
                name: option.name,
                description: option.name,
                priceInstallOnly: finalPrice,
                priceWithWiring: finalPrice
              };
              addToCart(virtualProduct, option.quantity, 'install-only');
            } else if (option.id === 'repair' || option.id === 'surface-outlet') {
              let contextName = option.name;
              if (option.id === 'repair') {
                if (container.productId === 'sw-install') {
                  contextName = 'Ремонт выключателя с учётом материалов';
                } else if (container.productId === 'out-install') {
                  contextName = 'Ремонт розетки с учётом материалов';
                }
              }
              const virtualProduct: typeof product = {
                ...product,
                id: `${container.productId}-${option.id}`,
                name: contextName,
                description: contextName,
                priceInstallOnly: finalPrice,
                priceWithWiring: finalPrice,
                discountApplied: option.discount !== undefined
              };
              addToCart(virtualProduct, option.quantity, 'full-wiring');
            } else if (option.id === 'dismantle' || option.id === 'assemble') {
              const virtualProduct: typeof product = {
                ...product,
                id: `${container.productId}-${option.id}`,
                name: option.name,
                description: option.name,
                priceInstallOnly: finalPrice,
                priceWithWiring: finalPrice,
                options: []
              };
              addToCart(virtualProduct, option.quantity, 'install-only');
            } else {
              addToCart(product, option.quantity);
            }
          }
        }
      });
    });
    
    if (needsEquipmentFee && wiringProduct) {
      const equipmentProduct: typeof wiringProduct = {
        ...wiringProduct,
        id: 'equipment-fee',
        name: 'Надбавка за вредную работу',
        description: '',
        priceInstallOnly: 2500,
        priceWithWiring: 2500,
        discountApplied: true,
        options: []
      };
      addToCart(equipmentProduct, 1, 'full-wiring');
    }
    
    navigate('/cart');
  };

  const calculateEstimatedCableMeters = () => {
    let totalPoints = 0;
    containers.forEach(container => {
      container.options.forEach(option => {
        if (option.enabled && !option.noCable) {
          // Учитываем все услуги, которые требуют кабель
          // Это услуги из контейнера "Электромонтажные работы" (wiring-complex)
          // и услуги типа "Добавить розетку", "Блок из X розеток", "Добавить выключатель" из других контейнеров
          if (container.sectionCategory === 'wiring') {
            totalPoints += option.quantity;
          } else if (container.sectionCategory === 'services') {
            // Учитываем услуги из контейнеров услуг, которые требуют кабель
            const cableRequiringOptions = [
              'add-outlet', 'block-2', 'block-3', 'block-4', 'block-5', 
              'move-switch', 'move-switch-alt', 'gas-sensor'
            ];
            if (cableRequiringOptions.includes(option.id)) {
              // Каждая услуга из списка = 7 метров кабеля (независимо от количества розеток в блоке)
              // Список услуг: add-outlet, block-2, block-3, block-4, block-5, move-switch, move-switch-alt, gas-sensor
              // Каждая услуга = 1 точка (7 метров кабеля)
              totalPoints += option.quantity;
            }
          }
        }
      });
    });
    return Math.ceil(totalPoints * 7);
  };

  const clearAllOptions = () => {
    setContainers(getInitialContainers());
    clearCart();
  };

  const hasAnyEnabledOptions = containers.some(container => 
    container.options.some(opt => opt.enabled)
  );
  
  const hasWiringOptions = containers.some(container => {
    // Проверяем контейнеры с электромонтажными работами
    if (container.sectionCategory === 'wiring' && container.options.some(opt => opt.enabled && !opt.noCable)) {
      return true;
    }
    // Проверяем услуги из контейнеров services, которые требуют кабель
    if (container.sectionCategory === 'services') {
      const cableRequiringOptions = [
        'add-outlet', 'block-2', 'block-3', 'block-4', 'block-5', 
        'move-switch', 'move-switch-alt', 'gas-sensor'
      ];
      return container.options.some(opt => opt.enabled && cableRequiringOptions.includes(opt.id));
    }
    return false;
  });

  // Автоматическое добавление/удаление надбавки за вредную работу
  // Используем useRef для отслеживания, чтобы избежать множественных добавлений
  const equipmentFeeProcessingRef = useRef(false);
  
  useEffect(() => {
    // Предотвращаем множественные срабатывания
    if (equipmentFeeProcessingRef.current) return;
    
    // Проверяем, есть ли услуги из контейнера "Электромонтажные работы" или конкретные услуги
    const hasWiringComplexServices = containers.some(container => {
      if (container.productId === 'wiring-complex') {
        return container.options.some(opt => opt.enabled && !opt.isInfo && opt.id !== 'equipment-fee');
      }
      return false;
    });
    
    const hasSpecificServices = containers.some(container => 
      container.options.some(opt => 
        opt.enabled && !opt.isInfo && (
          opt.id === 'add-outlet' || 
          opt.id.startsWith('block-') || 
          opt.id === 'move-switch' || 
          opt.id === 'move-switch-alt'
        )
      )
    );

    const needsEquipmentFee = hasWiringComplexServices || hasSpecificServices;
    const equipmentFeeInCart = cart.find(item => item.product.id === 'equipment-fee');

    if (needsEquipmentFee && !equipmentFeeInCart) {
      equipmentFeeProcessingRef.current = true;
      const wiringProduct = PRODUCTS.find(p => p.id === 'wiring-complex') || PRODUCTS.find(p => p.id === 'chandelier-1');
      if (wiringProduct) {
        const equipmentProduct = {
          ...wiringProduct,
          id: 'equipment-fee',
          name: 'Надбавка за вредную работу',
          description: '',
          priceInstallOnly: 2500,
          priceWithWiring: 2500,
          discountApplied: true,
          options: []
        };
        // Добавляем надбавку только один раз
        setTimeout(() => {
          const currentCart = cart;
          const alreadyExists = currentCart.find(item => item.product.id === 'equipment-fee');
          if (!alreadyExists) {
            addToCart(equipmentProduct, 1, 'full-wiring');
          }
          equipmentFeeProcessingRef.current = false;
        }, 100);
      } else {
        equipmentFeeProcessingRef.current = false;
      }
    } else if (!needsEquipmentFee && equipmentFeeInCart) {
      equipmentFeeProcessingRef.current = true;
      setTimeout(() => {
        removeFromCart('equipment-fee');
        equipmentFeeProcessingRef.current = false;
      }, 0);
    }
  }, [containers, cart.length, addToCart, removeFromCart]);

  const servicesContainers = containers.filter(c => c.sectionCategory === 'services');
  const wiringContainers = containers.filter(c => c.sectionCategory === 'wiring');

  return {
    containers,
    servicesContainers,
    wiringContainers,
    toggleContainer,
    toggleOption,
    updateOptionQuantity,
    updateVoltage,
    calculateContainerTotal,
    calculateGrandTotal,
    handleAddToCart,
    clearAllOptions,
    hasAnyEnabledOptions,
    hasWiringOptions,
    calculateEstimatedCableMeters
  };
}