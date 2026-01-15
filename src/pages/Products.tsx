import { useState, useMemo, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';
import { usePromoCode } from '@/contexts/PromoCodeContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import Icon from '@/components/ui/icon';
import ContactModal from '@/components/ContactModal';
import PageHeader from '@/components/PageHeader';
import PageNavigation from '@/components/PageNavigation';
import BottomNavigation from '@/components/BottomNavigation';
import ServiceContainerCard from '@/components/products/ServiceContainerCard';
import SurveyDialog from '@/components/products/SurveyDialog';
import SearchField from '@/components/SearchField';
import DiscountTimer from '@/components/DiscountTimer';
import { useProductsLogic } from '@/components/products/useProductsLogic';
import { ServiceContainer, ServiceOption, AdditionalOption } from '@/components/products/types';
import { COLOR_SCHEMES } from '@/components/IconColorPicker';
import AddCategoryModal from '@/components/products/AddCategoryModal';
import AddSubcategoryModal from '@/components/products/AddSubcategoryModal';
import { catalogAPI } from '@/lib/catalogApi';
import { toast } from '@/hooks/use-toast';
import { ServiceSubcategory } from '@/components/products/types';
import { calculateItemPrice, calculateOrderTotal, MASTER_VISIT_ID, getCableDiscount, getDiscount, PRODUCTS } from '@/types/electrical';
import { getInitialContainers } from '@/components/products/initialContainers';


export default function Products() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { cart, updateQuantity, removeFromCart, clearCart, addToCart } = useCart();
  const { appliedPromoCode, discount, removePromoCode, applyPromoCode, isValidating } = usePromoCode();
  
  const [showContactModal, setShowContactModal] = useState(false);
  const [cartEditMode, setCartEditMode] = useState(false);
  const [showSurveyDialog, setShowSurveyDialog] = useState(false);
  const [showAllCartItems, setShowAllCartItems] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<ServiceContainer> | null>(null);
  const [showAdminControls, setShowAdminControls] = useState(false);
  const [isAdminEditMode, setIsAdminEditMode] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [deleteConfirmContainerId, setDeleteConfirmContainerId] = useState<string | null>(null);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingServiceContainerIndex, setEditingServiceContainerIndex] = useState<number | null>(null);
  const [showEditServiceModal, setShowEditServiceModal] = useState(false);
  const [editingServiceData, setEditingServiceData] = useState<ServiceOption | null>(null);
  const [helperBlocks, setHelperBlocks] = useState<string[]>([]);
  const [newHelperBlock, setNewHelperBlock] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const initialContainersRef = useRef<ServiceContainer[]>([]);
  const [showAddSubcategoryModal, setShowAddSubcategoryModal] = useState(false);
  const [editingSubcategory, setEditingSubcategory] = useState<{ containerId: string; subcategory: ServiceSubcategory } | null>(null);
  const [selectedContainerForSubcategory, setSelectedContainerForSubcategory] = useState<ServiceContainer | null>(null);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [cablePricePerMeter, setCablePricePerMeter] = useState<number>(() => {
    const saved = localStorage.getItem('admin_cable_price_per_meter');
    return saved ? parseFloat(saved) : 100;
  });
  const [showCablePriceEditor, setShowCablePriceEditor] = useState(false);
  const [editingCablePrice, setEditingCablePrice] = useState(false);
  const [tempCablePrice, setTempCablePrice] = useState<number>(100);

  // Функция добавления услуг из SurveyDialog в корзину
  const handleAddToCartFromSurvey = (switchCount: number, outletCount: number) => {
    try {
      // Валидация входных данных
      const safeSwitchCount = Math.max(0, Math.min(999, Math.floor(switchCount || 0)));
      const safeOutletCount = Math.max(0, Math.min(999, Math.floor(outletCount || 0)));

      if (safeSwitchCount === 0 && safeOutletCount === 0) {
        toast({
          title: 'Ошибка',
          description: 'Выберите хотя бы одну услугу',
          variant: 'destructive'
        });
        return;
      }

      // Логика добавления в корзину из SurveyDialog
      // Используем контейнеры для правильного добавления услуг
      const initialContainers = getInitialContainers();
      
      // Находим контейнер для выключателей
      const switchContainer = initialContainers.find(c => c.productId === 'sw-install');
      if (switchContainer && safeSwitchCount > 0) {
        // Находим опцию "Добавить выключатель"
        const switchOption = switchContainer.options.find(opt => opt.id === 'move-switch-alt');
        if (switchOption && switchOption.price && switchOption.price > 0) {
          // Находим базовый продукт
          const baseProduct = PRODUCTS.find(p => p.id === 'chandelier-1');
          if (baseProduct) {
            const virtualProduct = {
              ...baseProduct,
              id: `${switchContainer.productId}-${switchOption.id}`,
              name: switchOption.name || 'Добавить выключатель',
              description: switchOption.description || switchOption.name || '',
              priceInstallOnly: Math.max(0, switchOption.price),
              priceWithWiring: Math.max(0, switchOption.price),
              options: []
            };
            addToCart(virtualProduct, safeSwitchCount, 'install-only', []);
          }
        }
      }
      
      // Находим контейнер для розеток
      const outletContainer = initialContainers.find(c => c.productId === 'out-install');
      if (outletContainer && safeOutletCount > 0) {
        // Находим опцию "Добавить розетку"
        const outletOption = outletContainer.options.find(opt => opt.id === 'add-outlet');
        if (outletOption && outletOption.price && outletOption.price > 0) {
          // Находим базовый продукт
          const baseProduct = PRODUCTS.find(p => p.id === 'chandelier-1');
          if (baseProduct) {
            const virtualProduct = {
              ...baseProduct,
              id: `${outletContainer.productId}-${outletOption.id}`,
              name: outletOption.name || 'Добавить розетку',
              description: outletOption.description || outletOption.name || '',
              priceInstallOnly: Math.max(0, outletOption.price),
              priceWithWiring: Math.max(0, outletOption.price),
              options: []
            };
            addToCart(virtualProduct, safeOutletCount, 'install-only', []);
          }
        }
      }
      
      toast({
        title: '✓ Добавлено в список задач',
        description: `Выключателей: ${safeSwitchCount}, розеток: ${safeOutletCount}`,
        duration: 2000,
      });
    } catch (error) {
      console.error('Error adding items to cart from survey:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось добавить услуги. Попробуйте еще раз.',
        variant: 'destructive'
      });
    }
  };

  // Проверяем, является ли пользователь админом
  useEffect(() => {
    if (user && user.role === 'admin') {
      setShowAdminControls(true);
    }
  }, [user]);
  
  const {
    containers: baseContainers,
    servicesContainers,
    wiringContainers,
    toggleContainer: baseToggleContainer,
    toggleOption,
    updateOptionQuantity,
    updateVoltage,
    updateAdditionalOptionQuantity,
    calculateContainerTotal,
    calculateGrandTotal,
    handleAddToCart,
    clearAllOptions,
    hasAnyEnabledOptions,
    hasWiringOptions,
    calculateEstimatedCableMeters
  } = useProductsLogic();

  // Используем локальное состояние для контейнеров в админ-режиме
  const [containers, setContainers] = useState<ServiceContainer[]>([]);

  // Загружаем контейнеры из baseContainers или из Supabase при входе в админ-режим
  useEffect(() => {
    if (baseContainers.length > 0) {
      if (isAdminEditMode) {
        // В админ-режиме загружаем из Supabase
        const loadContainersFromSupabase = async () => {
          try {
            const savedContainers = await catalogAPI.getContainers();
            if (savedContainers && savedContainers.length > 0) {
              setContainers(savedContainers);
              localStorage.setItem('admin_containers', JSON.stringify(savedContainers));
              initialContainersRef.current = JSON.parse(JSON.stringify(savedContainers));
            } else {
              // Если нет в Supabase, используем baseContainers
              setContainers(baseContainers);
              initialContainersRef.current = JSON.parse(JSON.stringify(baseContainers));
            }
          } catch (error) {
            console.error('Error loading containers from Supabase:', error);
            // При ошибке используем baseContainers
            setContainers(baseContainers);
            initialContainersRef.current = JSON.parse(JSON.stringify(baseContainers));
          }
        };
        loadContainersFromSupabase();
      } else {
        // В обычном режиме синхронизируем с baseContainers, сохраняя expanded состояние
        setContainers(prev => {
          if (prev.length === 0) {
            // Первоначальная загрузка
            return baseContainers;
          }
          // Сохраняем expanded состояние при обновлении
          return baseContainers.map(baseContainer => {
            const existingContainer = prev.find(c => c.productId === baseContainer.productId);
            if (existingContainer) {
              return {
                ...baseContainer,
                expanded: existingContainer.expanded, // Сохраняем expanded состояние
                options: baseContainer.options // Используем актуальные опции из baseContainers
              };
            }
            return baseContainer;
          });
        });
      }
    }
  }, [baseContainers, isAdminEditMode]);

  // Переопределяем toggleContainer для админ-режима с сохранением в Supabase
  const toggleContainer = (containerIndex: number) => {
    if (isAdminEditMode) {
      // В админ-режиме сохраняем изменения в localStorage и Supabase
      const updated = containers.map((container, idx) => {
        if (idx === containerIndex) {
          return { ...container, expanded: !container.expanded };
        }
        return container;
      });
      
      setContainers(updated);
      localStorage.setItem('admin_containers', JSON.stringify(updated));
      
      // Помечаем как несохранённые изменения
      setHasUnsavedChanges(true);
    } else {
      // В обычном режиме используем базовую функцию
      baseToggleContainer(containerIndex);
    }
  };

  // Сохраняем начальное состояние контейнеров для отслеживания изменений
  useEffect(() => {
    if (containers.length > 0 && initialContainersRef.current.length === 0) {
      initialContainersRef.current = JSON.parse(JSON.stringify(containers));
    }
  }, [containers]);

  // Отслеживаем изменения контейнеров
  useEffect(() => {
    if (isAdminEditMode && containers.length > 0) {
      const hasChanges = JSON.stringify(containers) !== JSON.stringify(initialContainersRef.current);
      setHasUnsavedChanges(hasChanges);
    } else {
      setHasUnsavedChanges(false);
    }
  }, [containers, isAdminEditMode]);
  
  const [editingCableMeters, setEditingCableMeters] = useState(false);
  const [manualCableMeters, setManualCableMeters] = useState<number | null>(null);
  
  const showContinue = hasAnyEnabledOptions;
  
  const handleAddHelperBlock = () => {
    if (newHelperBlock.trim() && editForm) {
      const updatedBlocks = [...(helperBlocks || []), newHelperBlock.trim()];
      setHelperBlocks(updatedBlocks);
      setNewHelperBlock('');
      setEditForm({
        ...editForm,
        helperBlocks: updatedBlocks
      });
    }
  };
  
  const handleRemoveHelperBlock = (index: number) => {
    const updatedBlocks = helperBlocks.filter((_, i) => i !== index);
    setHelperBlocks(updatedBlocks);
    if (editForm) {
      setEditForm({
        ...editForm,
        helperBlocks: updatedBlocks
      });
    }
  };
  
  const handleEditClick = (container: ServiceContainer) => {
    setIsEditing(container.productId);
    setEditForm({
      productName: container.productName,
      productDescription: container.productDescription,
      icon: container.icon,
      iconColor: container.iconColor,
      column: container.column,
      helperBlocks: container.helperBlocks || []
    });
    setHelperBlocks(container.helperBlocks || []);
    setShowIconPicker(false);
  };
  
  const handleSaveEdit = async (containerId: string) => {
    if (!editForm) return;
    
    // Обновляем контейнер в localStorage
    const saved = localStorage.getItem('admin_containers');
    if (saved) {
      try {
        const containers = JSON.parse(saved);
        const updated = containers.map((c: ServiceContainer) => 
          c.productId === containerId ? { ...c, ...editForm } : c
        );
        localStorage.setItem('admin_containers', JSON.stringify(updated));
        
        // Сохраняем в Supabase для глобального доступа
        if (isAdminEditMode) {
          try {
            await catalogAPI.saveContainers(updated);
            toast({
              title: "Сохранено",
              description: "Изменения сохранены глобально"
            });
          } catch (error) {
            console.error('Error saving to Supabase:', error);
            toast({
              title: "Предупреждение",
              description: "Изменения сохранены локально, но не в базе данных",
              variant: "destructive"
            });
          }
        }
        
        // Отправляем событие для обновления
        window.dispatchEvent(new Event('storage'));
        
        setIsEditing(null);
        setEditForm(null);
      } catch (e) {
        console.error('Error updating container:', e);
      }
    }
  };
  
  const handleDeleteContainer = (containerId: string) => {
    const saved = localStorage.getItem('admin_containers');
    if (saved) {
      try {
        const containers = JSON.parse(saved);
        const updated = containers.filter((c: ServiceContainer) => c.productId !== containerId);
        localStorage.setItem('admin_containers', JSON.stringify(updated));
        window.dispatchEvent(new Event('storage'));
        setDeleteConfirmContainerId(null);
      } catch (e) {
        console.error('Error deleting container:', e);
      }
    }
  };
  
  const handleAddCategory = (category: Partial<ServiceContainer>) => {
    const saved = localStorage.getItem('admin_containers');
    let containers: ServiceContainer[] = [];
    
    if (saved) {
      try {
        containers = JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing containers:', e);
      }
    }
    
    // Создаём новый контейнер
    const newContainer: ServiceContainer = {
      productId: `custom-${Date.now()}`,
      productName: category.productName || 'Новая категория',
      productDescription: category.productDescription || '',
      category: 'custom',
      sectionCategory: category.column === 'right' ? 'wiring' : 'services',
      options: category.options || [],
      expanded: false,
      icon: category.icon || '',
      iconColor: category.iconColor || 'blue',
      column: category.column || 'left',
      order: containers.filter(c => c.column === category.column).length
    };
    
    containers.push(newContainer);
    localStorage.setItem('admin_containers', JSON.stringify(containers));
    window.dispatchEvent(new Event('storage'));
  };
  
  const handleSetContainerDefaultExpanded = async (containerIndex: number, shouldBeExpanded: boolean) => {
    const saved = localStorage.getItem('admin_containers');
    if (saved) {
      try {
        const containers = JSON.parse(saved);
        if (containers[containerIndex]) {
          containers[containerIndex].expanded = shouldBeExpanded;
          localStorage.setItem('admin_containers', JSON.stringify(containers));
          
          // Сохраняем в Supabase для глобального доступа
          if (isAdminEditMode) {
            try {
              await catalogAPI.saveContainers(containers);
              toast({
                title: "Состояние сохранено",
                description: `Контейнер будет ${shouldBeExpanded ? 'развёрнут' : 'свёрнут'} по умолчанию`,
              });
            } catch (error) {
              console.error('Error saving container expanded state:', error);
              toast({
                title: "Ошибка",
                description: "Не удалось сохранить состояние контейнера",
                variant: "destructive"
              });
            }
          }
          
          window.dispatchEvent(new Event('storage'));
          setHasUnsavedChanges(true);
        }
      } catch (e) {
        console.error('Error parsing admin_containers:', e);
      }
    }
  };
  
  const handleAddService = async (containerIndex: number, service: ServiceOption) => {
    const saved = localStorage.getItem('admin_containers');
    if (saved) {
      try {
        const containers = JSON.parse(saved);
        const container = containers[containerIndex];
        if (container) {
          container.options.push(service);
          localStorage.setItem('admin_containers', JSON.stringify(containers));
          
          // Сохраняем в Supabase для глобального доступа
          if (isAdminEditMode) {
            try {
              await catalogAPI.saveContainers(containers);
              toast({
                title: "Сохранено",
                description: "Услуга добавлена и сохранена глобально"
              });
            } catch (error) {
              console.error('Error saving to Supabase:', error);
            }
          }
          
          window.dispatchEvent(new Event('storage'));
        }
      } catch (e) {
        console.error('Error adding service:', e);
      }
    }
  };
  
  const handleEditService = (containerIndex: number, optionId: string) => {
    console.log('handleEditService called', { containerIndex, optionId, isAdminEditMode });
    // Используем актуальные контейнеры из state
    const containersToUse = isAdminEditMode ? containers : baseContainers;
    console.log('containersToUse length:', containersToUse.length);
    console.log('All containers:', containersToUse.map(c => ({ id: c.productId, optionsCount: c.options.length })));
    
    // Всегда ищем опцию по всем контейнерам, игнорируя переданный индекс
    console.log('Searching for optionId:', optionId, 'in all containers...');
    for (let i = 0; i < containersToUse.length; i++) {
      const c = containersToUse[i];
      console.log(`Checking container ${i}: ${c.productId}, options:`, c.options.map((o: ServiceOption) => o.id));
      const option = c.options.find((opt: ServiceOption) => opt.id === optionId);
      if (option) {
        console.log('✅ Found option:', option.name, 'in container:', c.productId, 'at index:', i);
        setEditingServiceId(optionId);
        setEditingServiceContainerIndex(i);
        setEditingServiceData({ ...option });
        setShowEditServiceModal(true);
        return;
      }
    }
    
    // Если не нашли, показываем ошибку
    console.error('❌ Option NOT found in any container!');
    console.log('Searched optionId:', optionId);
    console.log('Available containers:', containersToUse.map(c => ({
      id: c.productId,
      name: c.name,
      optionsCount: c.options.length,
      optionIds: c.options.map((o: ServiceOption) => o.id)
    })));
    console.log('Total options count:', containersToUse.reduce((sum, c) => sum + c.options.length, 0));
    
    // Возможно, optionId содержит префикс контейнера, попробуем найти по частичному совпадению
    const optionIdWithoutPrefix = optionId.split('-').slice(-1)[0];
    console.log('Trying without prefix:', optionIdWithoutPrefix);
    
    for (let i = 0; i < containersToUse.length; i++) {
      const c = containersToUse[i];
      const option = c.options.find((opt: ServiceOption) => 
        opt.id.endsWith(optionIdWithoutPrefix) || opt.id === optionIdWithoutPrefix
      );
      if (option) {
        console.log('✅ Found option by partial match:', option.name);
        setEditingServiceId(option.id);
        setEditingServiceContainerIndex(i);
        setEditingServiceData({ ...option });
        setShowEditServiceModal(true);
        return;
      }
    }
    
    toast({
      title: 'Ошибка',
      description: `Услуга не найдена. Попробуйте обновить страницу.`,
      variant: 'destructive'
    });
  };
  
  const handleSaveServiceEdit = async () => {
    if (!editingServiceData || editingServiceContainerIndex === null || !editingServiceId) return;
    
    const saved = localStorage.getItem('admin_containers');
    if (saved) {
      try {
        const containers = JSON.parse(saved);
        const container = containers[editingServiceContainerIndex];
        if (container) {
          const optionIndex = container.options.findIndex((opt: ServiceOption) => opt.id === editingServiceId);
          if (optionIndex !== -1) {
            container.options[optionIndex] = editingServiceData;
            localStorage.setItem('admin_containers', JSON.stringify(containers));
            
            // Сохраняем в Supabase для глобального доступа
            if (isAdminEditMode) {
              try {
                await catalogAPI.saveContainers(containers);
                toast({
                  title: "Сохранено",
                  description: "Изменения сохранены глобально"
                });
              } catch (error) {
                console.error('Error saving to Supabase:', error);
              }
            }
            
            window.dispatchEvent(new Event('storage'));
            setShowEditServiceModal(false);
            setEditingServiceData(null);
            setEditingServiceId(null);
            setEditingServiceContainerIndex(null);
          }
        }
      } catch (e) {
        console.error('Error saving service edit:', e);
      }
    }
  };
  
  const handleAddSubcategory = (container: ServiceContainer) => {
    setSelectedContainerForSubcategory(container);
    setEditingSubcategory(null);
    setShowAddSubcategoryModal(true);
  };
  
  const handleEditSubcategory = (container: ServiceContainer, subcategory: ServiceSubcategory) => {
    setSelectedContainerForSubcategory(container);
    setEditingSubcategory({ containerId: container.productId, subcategory });
    setShowAddSubcategoryModal(true);
  };
  
  const handleSaveSubcategory = async (subcategoryData: Omit<ServiceSubcategory, 'id' | 'container_id'>) => {
    if (!selectedContainerForSubcategory) return;
    
    const saved = localStorage.getItem('admin_containers');
    if (saved) {
      try {
        const containers = JSON.parse(saved);
        const containerIndex = containers.findIndex((c: ServiceContainer) => c.productId === selectedContainerForSubcategory.productId);
        
        if (containerIndex !== -1) {
          const container = containers[containerIndex];
          
          if (!container.subcategories) {
            container.subcategories = [];
          }
          
          if (editingSubcategory) {
            // Редактируем существующую подкатегорию
            const subcatIndex = container.subcategories.findIndex((s: ServiceSubcategory) => s.id === editingSubcategory.subcategory.id);
            if (subcatIndex !== -1) {
              container.subcategories[subcatIndex] = {
                ...editingSubcategory.subcategory,
                ...subcategoryData,
                container_id: container.productId
              };
            }
          } else {
            // Добавляем новую подкатегорию
            const newSubcategory: ServiceSubcategory = {
              id: `subcat-${Date.now()}`,
              container_id: container.productId,
              ...subcategoryData
            };
            container.subcategories.push(newSubcategory);
          }
          
          localStorage.setItem('admin_containers', JSON.stringify(containers));
          
          // Сохраняем в Supabase для глобального доступа
          if (isAdminEditMode) {
            try {
              await catalogAPI.saveContainers(containers);
              toast({
                title: "Сохранено",
                description: "Подкатегория сохранена глобально"
              });
            } catch (error) {
              console.error('Error saving to Supabase:', error);
            }
          }
          
          window.dispatchEvent(new Event('storage'));
        }
      } catch (e) {
        console.error('Error saving subcategory:', e);
      }
    }
  };
  
  const handleDeleteSubcategory = async (container: ServiceContainer, subcategoryId: string) => {
    const saved = localStorage.getItem('admin_containers');
    if (saved) {
      try {
        const containers = JSON.parse(saved);
        const containerIndex = containers.findIndex((c: ServiceContainer) => c.productId === container.productId);
        
        if (containerIndex !== -1) {
          const container = containers[containerIndex];
          if (container.subcategories) {
            container.subcategories = container.subcategories.filter((s: ServiceSubcategory) => s.id !== subcategoryId);
            // Также удаляем связь с опциями
            container.options.forEach((opt: ServiceOption) => {
              if (opt.subcategoryId === subcategoryId) {
                opt.subcategoryId = undefined;
              }
            });
            
            localStorage.setItem('admin_containers', JSON.stringify(containers));
            
            // Сохраняем в Supabase
            if (isAdminEditMode) {
              try {
                await catalogAPI.saveContainers(containers);
                toast({
                  title: "Сохранено",
                  description: "Подкатегория удалена"
                });
              } catch (error) {
                console.error('Error saving to Supabase:', error);
              }
            }
            
            window.dispatchEvent(new Event('storage'));
          }
        }
      } catch (e) {
        console.error('Error deleting subcategory:', e);
      }
    }
  };
  
  const handleCancelEdit = () => {
    setIsEditing(null);
    setEditForm(null);
    setShowIconPicker(false);
  };
  
  const handleInputChange = (field: keyof ServiceContainer, value: any) => {
    if (editForm) {
      setEditForm({
        ...editForm,
        [field]: value
      });
    }
  };
  
  const currentColorScheme = editForm ? COLOR_SCHEMES.find(c => c.id === editForm.iconColor) || COLOR_SCHEMES[0] : COLOR_SCHEMES[0];
  
  // Популярные иконки
  const AVAILABLE_ICONS = [
    'Lightbulb', 'Zap', 'Plug', 'ToggleLeft', 'Radio', 
    'Lamp', 'Sun', 'Moon', 'Home', 'Building',
    'Wrench', 'Settings', 'Tool', 'Hammer', 'Package',
    'Box', 'Shield', 'Lock', 'Key', 'Cable', 'Fan',
    'Tv', 'Monitor', 'Smartphone', 'Wifi', 'Bluetooth',
    'Battery', 'BatteryCharging', 'Power', 'PowerOff', 'Cpu'
  ];
  
  const renderEditForm = (container: ServiceContainer) => {
    if (!editForm) return null;
    
    return (
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 mb-3">
        <div className="space-y-3">
          <div>
            <Label>Название</Label>
            <Input
              value={editForm.productName || ''}
              onChange={(e) => handleInputChange('productName', e.target.value)}
            />
          </div>
          <div>
            <Label>Описание</Label>
            <Textarea
              value={editForm.productDescription || ''}
              onChange={(e) => handleInputChange('productDescription', e.target.value)}
              rows={2}
            />
          </div>
          
          {/* Иконка с визуальным выбором */}
          <div>
            <Label className="mb-2 block">Иконка</Label>
            <div className="flex items-center gap-3 mb-2">
              {editForm.icon ? (
                <>
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${currentColorScheme.bg} flex items-center justify-center`}>
                    <Icon name={editForm.icon} size={20} className={currentColorScheme.icon} />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowIconPicker(!showIconPicker)}
                    className="flex-1"
                  >
                    Изменить иконку
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleInputChange('icon', '')}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Icon name="Trash2" size={14} />
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowIconPicker(!showIconPicker)}
                  className="w-full"
                >
                  <Icon name="Plus" size={14} className="mr-2" />
                  Добавить иконку
                </Button>
              )}
            </div>
            
            {showIconPicker && (
              <div className="p-3 bg-white rounded-lg border border-gray-300">
                <div className="grid grid-cols-6 gap-1 max-h-40 overflow-y-auto">
                  {AVAILABLE_ICONS.map(icon => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => {
                        handleInputChange('icon', icon);
                        setShowIconPicker(false);
                      }}
                      className={`h-10 rounded border transition-all hover:scale-105 flex items-center justify-center ${
                        editForm.icon === icon 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <Icon name={icon} size={18} className="text-gray-700" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Цвет с превью */}
          <div>
            <Label className="mb-2 block">Цвет иконки</Label>
            <div className="grid grid-cols-2 gap-2">
              {COLOR_SCHEMES.map(scheme => (
                <button
                  key={scheme.id}
                  type="button"
                  onClick={() => handleInputChange('iconColor', scheme.id)}
                  className={`flex items-center gap-2 p-2 rounded-lg border-2 transition-all hover:scale-105 ${
                    editForm.iconColor === scheme.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full ${scheme.sample}`} />
                  <span className="text-xs font-medium flex-1 text-left">{scheme.name}</span>
                  {editForm.iconColor === scheme.id && (
                    <Icon name="Check" size={12} className="text-blue-600" />
                  )}
                </button>
              ))}
            </div>
          </div>
          
          {/* Управление подкатегориями */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="block">Подкатегории</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleAddSubcategory(container)}
                className="text-green-700 border-green-300 hover:bg-green-50"
              >
                <Icon name="Plus" size={14} className="mr-1" />
                Добавить подкатегорию
              </Button>
            </div>
            {container.subcategories && container.subcategories.length > 0 && (
              <div className="space-y-2 mb-2">
                {container.subcategories.map((subcat) => (
                  <div key={subcat.id} className="p-3 rounded-lg bg-purple-50 border border-purple-100 flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-purple-900">{subcat.name}</p>
                      {subcat.description && (
                        <p className="text-xs text-purple-700 mt-1">{subcat.description}</p>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEditSubcategory(container, subcat)}
                        className="h-6 w-6 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      >
                        <Icon name="Edit" size={12} />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteSubcategory(container, subcat.id)}
                        className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Icon name="Trash2" size={12} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {(!container.subcategories || container.subcategories.length === 0) && (
              <p className="text-xs text-gray-500 italic">
                Подкатегории позволяют группировать услуги внутри контейнера (например: "Работа в электрощите")
              </p>
            )}
          </div>
          
          {/* Вспомогательные блоки */}
          <div>
            <Label className="mb-2 block">Вспомогательные блоки</Label>
            {helperBlocks.length > 0 && (
              <div className="space-y-2 mb-2">
                {helperBlocks.map((block, index) => (
                  <div key={index} className="p-3 rounded-lg bg-blue-50 border border-blue-100 flex items-start justify-between">
                    <p className="text-sm text-blue-900 flex-1">{block}</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemoveHelperBlock(index)}
                      className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Icon name="X" size={12} />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Input
                value={newHelperBlock}
                onChange={(e) => setNewHelperBlock(e.target.value)}
                placeholder="Текст подсказки..."
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddHelperBlock();
                  }
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleAddHelperBlock}
                className="whitespace-nowrap"
              >
                <Icon name="Plus" size={14} className="mr-1" />
                Добавить
              </Button>
            </div>
          </div>
          
          <div className="flex gap-2 pt-2 border-t">
            <Button size="sm" onClick={() => handleSaveEdit(container.productId)} className="flex-1">
              Сохранить
            </Button>
            <Button size="sm" variant="outline" onClick={handleCancelEdit} className="flex-1">
              Отмена
            </Button>
            <Button 
              size="sm" 
              variant="destructive" 
              onClick={() => setDeleteConfirmContainerId(container.productId)}
              className="px-3"
              title="Удалить контейнер"
            >
              <Icon name="Trash2" size={14} />
            </Button>
          </div>
        </div>
      </div>
    );
  };

  // Умная фильтрация - понимает естественный язык
  const smartSearch = (text: string, query: string): boolean => {
    const lowerText = text.toLowerCase();
    const lowerQuery = query.toLowerCase();
    
    // Прямое совпадение
    if (lowerText.includes(lowerQuery)) return true;
    
    // Синонимы и варианты
    const synonyms: Record<string, string[]> = {
      'розетк': ['розетк', 'выключател', 'выкл', 'роз', 'поставить розетк', 'добавить розетк'],
      'выключател': ['выключател', 'выкл', 'выключа', 'поставить выключател', 'добавить выключател'],
      'люстр': ['люстр', 'светильник', 'ламп', 'освещени', 'повесить люстр'],
      'светильник': ['светильник', 'люстр', 'ламп', 'освещени'],
      'автомат': ['автомат', 'авт', 'предохранител', 'защит', 'щиток', 'щит'],
      'счетчик': ['счетчик', 'электросчетчик', 'счет'],
      'проводк': ['проводк', 'кабел', 'провод', 'электромонтаж'],
      'блок': ['блок', 'группа', 'несколько розеток']
    };
    
    // Проверка синонимов
    for (const [key, values] of Object.entries(synonyms)) {
      if (lowerQuery.includes(key) || values.some(v => lowerQuery.includes(v))) {
        if (lowerText.includes(key) || values.some(v => lowerText.includes(v))) {
          return true;
        }
      }
    }
    
    return false;
  };

  // Фильтрация контейнеров по поисковому запросу
  const filterContainers = (containersList: typeof containers) => {
    if (!searchQuery.trim()) return containersList;
    
    return containersList.filter(container => {
      // Проверка названия контейнера
      if (smartSearch(container.productName, searchQuery)) return true;
      if (container.productDescription && smartSearch(container.productDescription, searchQuery)) return true;
      
      // Проверка опций внутри контейнера
      return container.options.some(option => smartSearch(option.name, searchQuery));
    });
  };

  const filteredServicesContainers = filterContainers(servicesContainers);
  const filteredWiringContainers = filterContainers(wiringContainers);

  // Собираем все найденные опции для отображения в поиске (с мемоизацией для производительности)
  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return [];
    
    const allOptions: Array<{
      id: string;
      name: string;
      containerName: string;
      enabled: boolean;
      quantity?: number;
      price?: number;
      onToggle: () => void;
      onQuantityChange?: (delta: number) => void;
    }> = [];
    
    [...filteredServicesContainers, ...filteredWiringContainers].forEach(container => {
      container.options.forEach(option => {
        const actualContainer = containers.find(c => c.productId === container.productId);
        const actualOption = actualContainer?.options.find(o => o.id === option.id);
        
        // Используем умный поиск
        if (actualOption && smartSearch(option.name, searchQuery)) {
          allOptions.push({
            id: `${container.productId}-${option.id}`,
            name: option.name,
            containerName: container.productName,
            enabled: actualOption.enabled,
            quantity: actualOption.quantity,
            price: option.price,
            onToggle: () => {
              // Используем baseContainers для поиска индекса, т.к. toggleOption работает с ними
              const containerIndex = baseContainers.findIndex(c => c.productId === container.productId);
              if (containerIndex !== -1) {
                toggleOption(containerIndex, option.id);
              }
            },
            onQuantityChange: (delta: number) => {
              // Используем baseContainers для поиска индекса
              const containerIndex = baseContainers.findIndex(c => c.productId === container.productId);
              if (containerIndex !== -1 && actualOption) {
                const newQuantity = Math.max(1, (actualOption.quantity || 1) + delta);
                updateOptionQuantity(containerIndex, option.id, newQuantity);
              }
            }
          });
        }
      });
    });
    
    return allOptions;
  }, [searchQuery, filteredServicesContainers, filteredWiringContainers, containers, toggleOption, updateOptionQuantity]);

  // Проверяем, есть ли выбранные услуги в результатах поиска
  const hasSelectedOptionsInSearch = filteredOptions.some(opt => opt.enabled);

  // Если в поиске выбраны услуги, показываем ВСЕ контейнеры (не фильтруем)
  const displayServicesContainers = hasSelectedOptionsInSearch ? servicesContainers : filteredServicesContainers;
  const displayWiringContainers = hasSelectedOptionsInSearch ? wiringContainers : filteredWiringContainers;

  const getCableDiscount = () => {
    const meters = calculateEstimatedCableMeters();
    if (meters > 200) return 20;
    if (meters > 100) return 10;
    if (meters > 50) return 5;
    return 0;
  };

  // Применить промокод
  const handleApplyPromoCode = async () => {
    if (!promoCodeInput.trim()) {
      toast({
        title: "Введите промокод",
        description: "Поле не может быть пустым",
        duration: 2000,
      });
      return;
    }

    // Вычисляем текущую сумму заказа
    const workTotal = cart.reduce((sum, item) => {
      if (item.product.id === 'auto-cable-wiring') return sum;
      return sum + calculateItemPrice(item);
    }, 0);
    const cableMeters = calculateEstimatedCableMeters();
    const cableCost = hasWiringOptions ? cableMeters * 100 : 0;
    const cableDiscountValue = hasWiringOptions ? Math.round(cableCost * getCableDiscount() / 100) : 0;
    const orderTotal = workTotal + cableCost - cableDiscountValue;

    const result = await applyPromoCode(promoCodeInput.trim().toUpperCase(), orderTotal);

    if (result.success) {
      toast({
        title: "✓ Промокод применён",
        description: `Скидка: ${discount}₽`,
        duration: 3000,
      });
      setPromoCodeInput('');
    } else {
      toast({
        title: "Ошибка",
        description: result.error || "Промокод недействителен",
        duration: 3000,
      });
    }
  };

  return (
    <>
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-24">
      <PageHeader />
      
      {/* Виджет Yandex для страницы Products */}
      <div className="absolute right-4 z-50" style={{top: '3px'}}>
        <div
          className="w-[150px] h-[50px] cursor-pointer bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-1"
          onClick={() => window.open('https://baltset.ru/rating', '_blank')}
          title="Открыть страницу отзывов"
        >
          <iframe 
            src="https://yandex.ru/sprav/widget/rating-badge/159261695633?type=rating" 
            width="150" 
            height="50" 
            frameBorder="0"
            title="Рейтинг Yandex"
            className="border-0 pointer-events-none"
            style={{ pointerEvents: 'none' }}
          />
        </div>
      </div>
      
      <PageNavigation 
        onContactClick={() => setShowContactModal(true)} 
        showContinueButton={showContinue}
        onContinueClick={handleAddToCart}
      />

      <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-6">
        <div className="py-4 space-y-0">
              {/* Поле поиска */}
              <div className="mb-4">
                <SearchField 
                  onFilter={setSearchQuery}
                  onSearchStateChange={setIsSearchOpen}
                  filteredOptions={filteredOptions}
                />
              </div>

              {/* Разделитель под поиском */}
              <div className="relative flex justify-center my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative bg-gradient-to-br from-gray-50 to-gray-100 px-3">
                  <span className="text-xs text-gray-500 uppercase font-medium">
                    БАЛТСЕТЬ | Услуги электрика ³⁹
                  </span>
                </div>
              </div>

              {/* Корзина - автоматически появляется под полем поиска */}
          {cart && cart.length > 0 && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden animate-fadeIn mb-4 relative mt-[50px]" style={{
              backgroundImage: `
                radial-gradient(12px at left 0%, transparent 12px, white 13px),
                radial-gradient(12px at right 0%, transparent 12px, white 13px)
              `,
              backgroundSize: '100% 24px',
              backgroundPosition: '0 -12px, 0 -12px',
              backgroundRepeat: 'repeat-y'
            }}>
              <Card className="p-4 md:p-[25px] border-transparent shadow-none">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Icon name="ShoppingCart" size={18} />
                    Задачи
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCartEditMode(!cartEditMode)}
                    className={cartEditMode ? "bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold shadow-lg" : "text-xs"}
                  >
                    <Icon name={cartEditMode ? 'Check' : 'Edit'} size={14} className="mr-1" />
                    {cartEditMode ? 'Готово' : 'Редактировать'}
                  </Button>
                </div>
                
                <div className="space-y-2 font-mono text-sm">
                  {(() => {
                    const filteredCart = cart
                      .filter(item => item.product.id !== 'auto-cable-wiring' && item.product.id !== 'equipment-fee')
                      .sort((a, b) => {
                        // "Вызов мастера" всегда последний
                        if (a.product.id === MASTER_VISIT_ID) return 1;
                        if (b.product.id === MASTER_VISIT_ID) return -1;
                        return 0;
                      });
                    
                    const displayItems = showAllCartItems ? filteredCart : filteredCart.slice(0, 3);
                    const hasMoreItems = filteredCart.length > 3;
                    
                    return (
                      <>
                        {displayItems.map((item, index) => {
                      const itemPrice = calculateItemPrice(item);
                      const isMasterVisit = item.product.id === MASTER_VISIT_ID;
                      return (
                        <div key={`${item.product.id}-${index}`} className="border-b border-dashed border-gray-200 pb-2 mb-2 relative">
                          {cartEditMode && !isMasterVisit && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeFromCart(item.product.id)}
                              className="absolute top-0 right-0 h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Icon name="Trash2" size={14} />
                            </Button>
                          )}
                          <div className="flex-1">
                            <div className="flex justify-between items-center">
                              <span className="font-semibold text-gray-900">{item.product.name}</span>
                            </div>
                            {item.product.description && !isMasterVisit && (
                              <p className="text-xs text-gray-500 mt-1">{item.product.description}</p>
                            )}
                            <div className="flex justify-between items-center mt-1">
                              <span className="text-xs text-gray-600">
                                {item.quantity} шт × {item.selectedOption === 'install-only' ? item.product.priceInstallOnly : item.product.priceWithWiring} ₽
                              </span>
                              <span className="font-semibold text-sm">{itemPrice.toLocaleString('ru-RU')} ₽</span>
                            </div>
                            {!item.product.discountApplied && getDiscount(item.quantity) > 0 && (
                              <span className="text-xs text-green-600 font-semibold mt-1 block">
                                Скидка {getDiscount(item.quantity)}%
                              </span>
                            )}
                            {cartEditMode && !isMasterVisit && (
                              <div className="flex items-center gap-1 mt-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    if (item.quantity > 1) {
                                      updateQuantity(item.product.id, item.quantity - 1);
                                    } else {
                                      removeFromCart(item.product.id);
                                    }
                                  }}
                                  className="h-6 w-6 p-0"
                                >
                                  <Icon name="Minus" size={12} />
                                </Button>
                                <span className="text-sm font-medium w-8 text-center">{item.quantity}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                                  className="h-6 w-6 p-0"
                                >
                                  <Icon name="Plus" size={12} />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                        {hasMoreItems && (
                          <button
                            onClick={() => setShowAllCartItems(!showAllCartItems)}
                            className="w-full text-center text-xs text-blue-600 hover:text-blue-700 py-2 border-t border-dashed border-gray-200 mt-2"
                          >
                            {showAllCartItems ? (
                              <>
                                <Icon name="ChevronUp" size={14} className="inline mr-1" />
                                Свернуть список
                              </>
                            ) : (
                              <>
                                <Icon name="ChevronDown" size={14} className="inline mr-1" />
                                Показать ещё {filteredCart.length - 3} {filteredCart.length - 3 === 1 ? 'услугу' : filteredCart.length - 3 < 5 ? 'услуги' : 'услуг'}
                              </>
                            )}
                          </button>
                        )}
                      </>
                    );
                  })()}
                </div>

                {/* Итоговая сумма и кабель */}
                <div className="space-y-2 pt-2 border-t border-gray-200 mt-4">
                  {/* Работы без учёта кабеля - показываем только если есть кабель */}
                  {hasWiringOptions && (
                    <div className="flex justify-between text-sm mb-3">
                      <span className="text-gray-600">Работы без учёта кабеля:</span>
                      <span className="font-semibold">
                        {(() => {
                          const totals = calculateOrderTotal(
                            cart,
                            manualCableMeters,
                            discount || 0,
                            hasWiringOptions ? calculateEstimatedCableMeters : undefined,
                            cablePricePerMeter
                          );
                          return totals.workTotal.toLocaleString('ru-RU');
                        })()} ₽
                      </span>
                    </div>
                  )}
                  
                  {/* Информация о кабеле */}
                  {hasWiringOptions && (
                    <div className="mb-3 p-3 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200">
                      <div className="font-semibold text-xs text-gray-800 mb-2">
                        Автоматически добавлен монтаж кабеля
                      </div>
                      <div className="text-xs text-gray-600 space-y-1">
                        <div className="flex justify-between items-center">
                          <span>Ориентировочный расход:</span>
                          {editingCableMeters ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                value={(() => {
                                  const totals = calculateOrderTotal(
                                    cart,
                                    manualCableMeters,
                                    discount || 0,
                                    hasWiringOptions ? calculateEstimatedCableMeters : undefined,
                                    cablePricePerMeter
                                  );
                                  return totals.cableMeters;
                                })()}
                                onChange={(e) => setManualCableMeters(Math.max(0, parseInt(e.target.value) || 0))}
                                className="w-16 px-2 py-1 text-xs border rounded text-center font-semibold"
                                min="0"
                              />
                              <span className="text-xs font-semibold">м</span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingCableMeters(false)}
                                className="h-6 px-2 hover:bg-green-600 hover:text-white"
                              >
                                <Icon name="Check" size={12} />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingCableMeters(true)}
                                className="h-6 px-2 hover:bg-blue-600 hover:text-white"
                                title="Изменить метраж"
                              >
                                <Icon name="Edit" size={12} />
                              </Button>
                              <span className="font-semibold">
                                ~{(() => {
                                  const totals = calculateOrderTotal(
                                    cart,
                                    manualCableMeters,
                                    discount || 0,
                                    hasWiringOptions ? calculateEstimatedCableMeters : undefined,
                                    cablePricePerMeter
                                  );
                                  return totals.cableMeters;
                                })()} метров
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Стоимость монтажа:</span>
                          {editingCablePrice ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                value={tempCablePrice}
                                onChange={(e) => setTempCablePrice(Math.max(0, parseFloat(e.target.value) || 0))}
                                className="w-20 px-2 py-1 text-xs border rounded text-center font-semibold"
                                min="0"
                                step="10"
                              />
                              <span className="text-xs font-semibold">₽/м</span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setCablePricePerMeter(tempCablePrice);
                                  localStorage.setItem('admin_cable_price_per_meter', tempCablePrice.toString());
                                  setEditingCablePrice(false);
                                  toast({
                                    title: 'Сохранено',
                                    description: `Цена за метр кабеля: ${tempCablePrice} ₽`
                                  });
                                }}
                                className="h-6 px-2 hover:bg-green-600 hover:text-white"
                              >
                                <Icon name="Check" size={12} />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              {showAdminControls && isAdminEditMode && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setTempCablePrice(cablePricePerMeter);
                                    setEditingCablePrice(true);
                                  }}
                                  className="h-6 px-2 hover:bg-blue-600 hover:text-white"
                                  title="Изменить стоимость монтажа"
                                >
                                  <Icon name="Edit" size={12} />
                                </Button>
                              )}
                              <span className="font-semibold">
                                {(() => {
                                  const totals = calculateOrderTotal(
                                    cart,
                                    manualCableMeters,
                                    discount || 0,
                                    hasWiringOptions ? calculateEstimatedCableMeters : undefined,
                                    cablePricePerMeter
                                  );
                                  return totals.cableCost.toLocaleString('ru-RU');
                                })()} ₽
                              </span>
                            </div>
                          )}
                        </div>
                        {(() => {
                          const totals = calculateOrderTotal(
                            cart,
                            manualCableMeters,
                            discount || 0,
                            hasWiringOptions ? calculateEstimatedCableMeters : undefined,
                            cablePricePerMeter
                          );
                          const cableDiscountPercent = getCableDiscount(totals.cableMeters);
                          return totals.cableDiscountValue > 0 ? (
                            <div className="flex justify-between text-green-600">
                              <span>
                                Скидка за объём кабеля ({cableDiscountPercent}%):
                                {cableDiscountPercent === 20 && ' при заказе более 200 м'}
                                {cableDiscountPercent === 10 && ' при заказе более 100 м'}
                                {cableDiscountPercent === 5 && ' при заказе более 50 м'}
                              </span>
                              <span className="font-bold">
                                -{totals.cableDiscountValue.toLocaleString('ru-RU')} ₽
                              </span>
                            </div>
                          ) : null;
                        })()}
                      </div>
                    </div>
                  )}
                  
                  
                  {/* Промокод - ввод или примененный */}
                  {!appliedPromoCode ? (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <Label className="text-xs text-gray-600 mb-2">Промокод на скидку</Label>
                      <div className="flex gap-2 mt-1">
                        <Input
                          placeholder="Введите промокод"
                          value={promoCodeInput}
                          onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                          onKeyDown={(e) => e.key === 'Enter' && handleApplyPromoCode()}
                          className="flex-1 text-sm"
                          disabled={isValidating}
                        />
                        <Button
                          onClick={handleApplyPromoCode}
                          disabled={isValidating || !promoCodeInput.trim()}
                          size="sm"
                          className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
                        >
                          {isValidating ? 'Проверка...' : 'Применить'}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2 bg-green-50 rounded-lg border border-green-200 mt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-green-700">Промокод: {appliedPromoCode.code}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removePromoCode()}
                          className="h-5 w-5 p-0 text-red-600 hover:text-red-700"
                        >
                          <Icon name="X" size={12} />
                        </Button>
                      </div>
                      <div className="text-xs text-green-600 mt-1">
                        Скидка: {discount?.toLocaleString('ru-RU')} ₽
                      </div>
                    </div>
                  )}

                  {/* Детальная разбивка суммы */}
                  {(() => {
                        const totals = calculateOrderTotal(
                          cart,
                          manualCableMeters,
                          discount || 0,
                          hasWiringOptions ? calculateEstimatedCableMeters : undefined,
                          cablePricePerMeter
                        );
                        
                        return (
                      <div className="border-t border-gray-200 pt-3 mt-3 space-y-2">
                        <div className="text-xs text-gray-500 mb-2">Состав заявки:</div>
                        
                        {/* Базовая стоимость */}
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">
                            Базовая стоимость:
                          </span>
                          <span className="font-semibold">
                            {(totals.workTotal - totals.equipmentFeeAmount).toLocaleString('ru-RU')} ₽
                          </span>
                        </div>
                        
                        {/* Надбавка за вредную работу */}
                        {totals.equipmentFeeAmount > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">+ Надбавка за вредную работу:</span>
                            <span className="font-semibold text-blue-600">
                              +{totals.equipmentFeeAmount.toLocaleString('ru-RU')} ₽
                            </span>
                          </div>
                        )}
                        
                        {/* Кабель */}
                        {totals.cableCost > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">+ Монтаж кабеля (~{totals.cableMeters} м):</span>
                            <span className="font-semibold text-blue-600">
                              +{totals.cableCost.toLocaleString('ru-RU')} ₽
                            </span>
                          </div>
                        )}
                        
                        {/* Скидка по кабелю */}
                        {totals.cableDiscountValue > 0 && (
                          <div className="flex justify-between text-sm text-green-600">
                            <span>
                              − Скидка за объём кабеля ({getCableDiscount(totals.cableMeters)}%):
                              {getCableDiscount(totals.cableMeters) === 20 && ' при заказе более 200 м'}
                              {getCableDiscount(totals.cableMeters) === 10 && ' при заказе более 100 м'}
                              {getCableDiscount(totals.cableMeters) === 5 && ' при заказе более 50 м'}
                            </span>
                            <span className="font-semibold whitespace-nowrap">
                              −{totals.cableDiscountValue.toLocaleString('ru-RU')} ₽
                            </span>
                          </div>
                        )}
                        
                        {/* Работа и монтаж кабеля - показываем только если есть кабель */}
                        {totals.cableCost > 0 && (
                          <div className="flex justify-between text-sm font-semibold pt-2 border-t border-gray-200">
                            <span>Работа и монтаж кабеля:</span>
                            <span>{totals.subtotal.toLocaleString('ru-RU')} ₽</span>
                          </div>
                        )}
                        
                        {/* Скидка по промокоду */}
                        {discount > 0 && (
                          <div className="flex justify-between text-sm text-green-600">
                            <span>− Скидка по промокоду:</span>
                            <span className="font-semibold">−{discount.toLocaleString('ru-RU')} ₽</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex items-center justify-between pt-3 border-t border-gray-300">
                    <span className="font-bold text-lg">ИТОГО</span>
                    <span className="font-bold text-lg text-[#EF4444]">
                      {(() => {
                        const totals = calculateOrderTotal(
                          cart,
                          manualCableMeters,
                          discount || 0,
                          hasWiringOptions ? calculateEstimatedCableMeters : undefined
                        );
                        return totals.finalTotal.toLocaleString('ru-RU');
                      })()} ₽
                    </span>
                  </div>

                  {/* Кнопки действий */}
                  <div className="flex flex-col sm:flex-row gap-2 mt-4 pt-3 border-t border-gray-200">
                    <Button
                      onClick={() => {
                        clearCart();
                        clearAllOptions();
                        toast({
                          title: "Список очищен",
                          description: "Все задачи удалены",
                          duration: 2000,
                        });
                      }}
                      variant="outline"
                      className="flex-1 w-full sm:w-auto"
                    >
                      <Icon name="Trash2" size={16} className="mr-2" />
                      Очистить
                    </Button>
                    <Button
                      onClick={() => window.location.href = '/checkout'}
                      className="flex-1 w-full sm:w-auto bg-[#EF4444] hover:bg-[#DC2626] text-white font-semibold shadow-lg"
                    >
                      <Icon name="ArrowRight" size={16} className="mr-2" />
                      Оформить заявку
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Кнопка "Добавить категорию" для админа - moved below search */}
          {showAdminControls && isAdminEditMode && !hasAnyEnabledOptions && (
            <div className="mb-3" style={{ marginTop: '35px' }}>
              <Button
                onClick={() => setShowAddCategoryModal(true)}
                variant="outline"
                className="w-full border-2 border-green-400 bg-white hover:bg-green-600 hover:text-white text-green-700 font-semibold"
              >
                <Icon name="Plus" size={18} className="mr-2" />
                Добавить категорию
              </Button>
            </div>
          )}


          {/* Основной контент - скрывается когда открыт поиск */}
          {!isSearchOpen && (
            <div className="space-y-2">
            {/* Разделитель "ВЫБЕРИТЕ УСЛУГУ" - показывается только если есть товары в корзине */}
            {cart && cart.length > 0 && (
              <div className="relative flex justify-center" style={{ marginTop: '25px', marginBottom: '25px' }}>
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative bg-gradient-to-br from-gray-50 to-gray-100 px-3">
                  <span className="text-xs text-gray-500 uppercase font-medium">ВЫБЕРИТЕ УСЛУГУ</span>
                </div>
              </div>
            )}
            <div className="grid md:grid-cols-1 gap-3">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-gray-700 mb-3 hidden">Быстрые услуги</h3>
                {displayServicesContainers.map((container) => {
                  // actualIndex используется для админских функций (toggleContainer) - локальный containers
                  const actualIndex = containers.findIndex(c => c.productId === container.productId);
                  // baseIndex используется для функций useProductsLogic (toggleOption, updateOptionQuantity)
                  const baseIndex = baseContainers.findIndex(c => c.productId === container.productId);
                  // В режиме админа используем expanded из локальных containers
                  const localContainer = containers.find(c => c.productId === container.productId);
                  const isExpanded = isAdminEditMode && localContainer ? localContainer.expanded : container.expanded;
                  return (
                    <div key={container.productId} className="space-y-2">
                      {showAdminControls && isAdminEditMode && (
                        <div className="flex gap-1 justify-end mb-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSetContainerDefaultExpanded(actualIndex, false);
                            }}
                            className={`h-7 w-7 p-0 ${!isExpanded ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-200 hover:text-gray-900'}`}
                            title="Свернуть по умолчанию"
                          >
                            <Icon name="Minimize2" size={14} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSetContainerDefaultExpanded(actualIndex, true);
                            }}
                            className={`h-7 w-7 p-0 ${isExpanded ? 'bg-green-100 text-green-600' : 'hover:bg-gray-200 hover:text-gray-900'}`}
                            title="Развернуть по умолчанию"
                          >
                            <Icon name="Maximize2" size={14} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditClick(container)}
                            className="h-7 w-7 p-0 hover:bg-blue-100 hover:text-blue-600"
                            title="Редактировать"
                          >
                            <Icon name="Edit" size={14} />
                          </Button>
                        </div>
                      )}
                      {isEditing === container.productId ? renderEditForm(container) : (
                      <ServiceContainerCard
                        key={container.productId}
                        container={isAdminEditMode && localContainer ? { ...container, expanded: isExpanded } : container}
                        actualIndex={baseIndex >= 0 ? baseIndex : actualIndex}
                        toggleContainer={toggleContainer}
                        toggleOption={toggleOption}
                        updateOptionQuantity={updateOptionQuantity}
                        updateVoltage={updateVoltage}
                        updateAdditionalOptionQuantity={updateAdditionalOptionQuantity}
                        calculateContainerTotal={calculateContainerTotal}
                        isAdmin={showAdminControls && isAdminEditMode}
                        onAddService={handleAddService}
                        onEditService={handleEditService}
                      />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                {displayWiringContainers.map((container) => {
                  const actualIndex = containers.findIndex(c => c.productId === container.productId);
                  const baseIndex = baseContainers.findIndex(c => c.productId === container.productId);
                  // В режиме админа используем expanded из локальных containers
                  const localContainer = containers.find(c => c.productId === container.productId);
                  const isExpanded = isAdminEditMode && localContainer ? localContainer.expanded : container.expanded;
                  return (
                    <div key={container.productId} className="space-y-2">
                      {showAdminControls && isAdminEditMode && (
                        <div className="flex gap-1 justify-end mb-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSetContainerDefaultExpanded(actualIndex, false);
                            }}
                            className={`h-7 w-7 p-0 ${!isExpanded ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-200 hover:text-gray-900'}`}
                            title="Свернуть по умолчанию"
                          >
                            <Icon name="Minimize2" size={14} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSetContainerDefaultExpanded(actualIndex, true);
                            }}
                            className={`h-7 w-7 p-0 ${isExpanded ? 'bg-green-100 text-green-600' : 'hover:bg-gray-200 hover:text-gray-900'}`}
                            title="Развернуть по умолчанию"
                          >
                            <Icon name="Maximize2" size={14} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditClick(container)}
                            className="h-7 w-7 p-0 hover:bg-blue-100 hover:text-blue-600"
                            title="Редактировать"
                          >
                            <Icon name="Edit" size={14} />
                          </Button>
                        </div>
                      )}
                      {isEditing === container.productId ? renderEditForm(container) : (
                      <ServiceContainerCard
                        key={container.productId}
                        container={isAdminEditMode && localContainer ? { ...container, expanded: isExpanded } : container}
                        actualIndex={baseIndex >= 0 ? baseIndex : actualIndex}
                        toggleContainer={toggleContainer}
                        toggleOption={toggleOption}
                        updateOptionQuantity={updateOptionQuantity}
                        updateVoltage={updateVoltage}
                        updateAdditionalOptionQuantity={updateAdditionalOptionQuantity}
                        calculateContainerTotal={calculateContainerTotal}
                        isAdmin={showAdminControls && isAdminEditMode}
                        onAddService={handleAddService}
                        onEditService={handleEditService}
                      />
                      )}
                    </div>
                  );
                })}
              </div>


              {/* Профиль пользователя - fixed, не скроллится */}
              {isAuthenticated && user && (
                <div className="fixed top-4 right-4 z-50">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-lg px-4 py-2 shadow-lg">
                      <button 
                        onClick={() => {
                          if (user.role === 'electrician') {
                            navigate('/executor-profile-settings');
                          } else if (user.role === 'admin') {
                            navigate('/seo-builder');
                          } else {
                            navigate('/profile');
                          }
                        }}
                        className="flex items-center gap-2 hover:bg-gray-50 rounded-md px-2 py-1 -mx-2 -my-1 transition-colors group"
                        title="Перейти в личный кабинет"
                      >
                        <div className="relative">
                          <Icon name="User" size={18} className="text-gray-600 group-hover:text-primary transition-colors" />
                          <Icon name="ChevronRight" size={12} className="absolute -right-1 -bottom-1 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold group-hover:text-primary transition-colors">Мой профиль</div>
                          <div className={`text-xs px-2 py-0.5 rounded ${
                            user.role === 'client' ? 'bg-blue-100 text-blue-700' :
                            user.role === 'electrician' ? 'bg-green-100 text-green-700' :
                            user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {user.role === 'client' ? 'Клиент' :
                             user.role === 'electrician' ? 'Электрик' :
                             user.role === 'admin' ? 'Администратор' :
                             'Клиент'}
                          </div>
                        </div>
                      </button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={logout}
                        title="Выйти"
                      >
                        <Icon name="LogOut" size={16} />
                      </Button>
                    </div>
                  </div>
                </div>
              )}

                {/* Кнопка "Далее" для перехода в checkout */}
                {hasAnyEnabledOptions && (
                  <div className="mt-4">
                    <Button
                      onClick={() => window.location.href = '/checkout'}
                      variant="outline"
                      className="w-full border-2 border-blue-400 bg-white hover:bg-blue-600 hover:text-white text-blue-700 font-semibold"
                    >
                      <Icon name="ArrowRight" size={20} className="mr-2" />
                      Далее
                    </Button>
                  </div>
                )}

                <div className="mt-4 space-y-2">
                  {showAdminControls && (
                    <>
                      <div className="flex gap-2">
                        <Button
                          onClick={async () => {
                            if (isAdminEditMode) {
                              // Если есть несохранённые изменения, сохраняем в Supabase
                              if (hasUnsavedChanges) {
                                setIsSaving(true);
                                try {
                                  const success = await catalogAPI.saveContainers(containers);
                                  if (success) {
                                    toast({
                                      title: "Сохранено",
                                      description: "Изменения сохранены в базе данных"
                                    });
                                    initialContainersRef.current = JSON.parse(JSON.stringify(containers));
                                    setHasUnsavedChanges(false);
                                    // Также сохраняем в localStorage для совместимости
                                    localStorage.setItem('admin_containers', JSON.stringify(containers));
                                    window.dispatchEvent(new Event('storage'));
                                  } else {
                                    toast({
                                      title: "Ошибка",
                                      description: "Не удалось сохранить изменения",
                                      variant: "destructive"
                                    });
                                  }
                                } catch (error) {
                                  console.error('Error saving containers:', error);
                                  toast({
                                    title: "Ошибка",
                                    description: "Не удалось сохранить изменения",
                                    variant: "destructive"
                                  });
                                } finally {
                                  setIsSaving(false);
                                }
                              } else {
                                // Выходим из режима редактирования
                                setIsAdminEditMode(false);
                                localStorage.removeItem('admin_containers');
                                window.dispatchEvent(new Event('storage'));
                              }
                            } else {
                              setIsAdminEditMode(true);
                              initialContainersRef.current = JSON.parse(JSON.stringify(containers));
                            }
                          }}
                          variant="outline"
                          disabled={isSaving}
                          className={`flex-1 border-2 font-semibold ${
                            isAdminEditMode
                              ? hasUnsavedChanges
                                ? 'border-orange-500 bg-orange-50 text-orange-700 hover:bg-orange-600 hover:text-white'
                                : 'border-green-500 bg-green-50 text-green-700 hover:bg-green-600 hover:text-white'
                              : 'border-gray-400 bg-white text-gray-700 hover:bg-gray-600 hover:text-white'
                          }`}
                        >
                          {isSaving ? (
                            <>
                              <Icon name="Loader2" size={18} className="mr-2 animate-spin" />
                              Сохранение...
                            </>
                          ) : (
                        <>
                          <Icon name={isAdminEditMode ? (hasUnsavedChanges ? "Save" : "EyeOff") : "Edit"} size={18} className="mr-2" />
                          {isAdminEditMode 
                            ? (hasUnsavedChanges ? "Сохранить изменения" : "Выйти из режима редактирования")
                            : "Редактировать каталог"
                          }
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Настройка стоимости кабеля для админа */}
                  {isAdminEditMode && (
                    <Card className="p-4 bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-300">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                            <Icon name="DollarSign" size={18} />
                            Стоимость монтажа кабеля
                          </h3>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setShowCablePriceEditor(!showCablePriceEditor)}
                          >
                            <Icon name={showCablePriceEditor ? 'ChevronUp' : 'ChevronDown'} size={16} />
                          </Button>
                        </div>
                        {showCablePriceEditor && (
                          <div className="space-y-3">
                            <div>
                              <Label className="text-xs">Цена за 1 метр кабеля (₽)</Label>
                              <Input
                                type="number"
                                value={cablePricePerMeter}
                                onChange={(e) => {
                                  const newPrice = parseFloat(e.target.value) || 0;
                                  setCablePricePerMeter(newPrice);
                                }}
                                className="mt-1"
                              />
                            </div>
                            <Button
                              size="sm"
                              onClick={() => {
                                localStorage.setItem('admin_cable_price_per_meter', cablePricePerMeter.toString());
                                toast({
                                  title: 'Сохранено',
                                  description: `Цена за метр кабеля: ${cablePricePerMeter} ₽`
                                });
                                setShowCablePriceEditor(false);
                              }}
                              className="w-full bg-green-600 hover:bg-green-700"
                            >
                              <Icon name="Check" size={16} className="mr-2" />
                              Сохранить
                            </Button>
                          </div>
                        )}
                      </div>
                    </Card>
                  )}
                  <div>
                    {isAdminEditMode && hasUnsavedChanges && (
                      <Button
                        onClick={() => {
                          // Отменяем изменения - восстанавливаем из начального состояния
                          if (initialContainersRef.current.length > 0) {
                            setContainers(JSON.parse(JSON.stringify(initialContainersRef.current)));
                            localStorage.setItem('admin_containers', JSON.stringify(initialContainersRef.current));
                            setHasUnsavedChanges(false);
                            toast({
                              title: "Отменено",
                              description: "Изменения отменены"
                            });
                          }
                        }}
                        variant="outline"
                        className="border-2 border-red-500 text-red-700 hover:bg-red-50 hover:border-red-600"
                      >
                        <Icon name="X" size={18} className="mr-2" />
                        Отменить
                      </Button>
                    )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Разделитель перед DiscountTimer - в самом конце страницы */}
          {cart && cart.length > 0 && !isSearchOpen && !isAdminEditMode && (
            <div className="relative flex justify-center" style={{ marginTop: '12px', marginBottom: '25px' }}>
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative bg-gradient-to-br from-gray-50 to-gray-100 px-3">
                <span className="text-xs text-gray-500 uppercase font-medium">СПЕЦИАЛЬНОЕ ПРЕДЛОЖЕНИЕ</span>
              </div>
            </div>
          )}

          {/* DiscountTimer - показывается только если не в режиме редактирования */}
          {cart && cart.length > 0 && !isSearchOpen && !isAdminEditMode && (
            <div className="mb-20">
              <DiscountTimer
                discountAmount={500}
                promoCode="FIRST500"
              />
            </div>
          )}

        </div>
      </div>

      <ContactModal open={showContactModal} onClose={() => setShowContactModal(false)} />
      <SurveyDialog 
        open={showSurveyDialog} 
        onClose={() => setShowSurveyDialog(false)} 
        onAddToCart={handleAddToCartFromSurvey}
      />
      <AddCategoryModal 
        open={showAddCategoryModal} 
        onClose={() => setShowAddCategoryModal(false)}
        onAdd={handleAddCategory}
      />
      
      <AddSubcategoryModal
        open={showAddSubcategoryModal}
        onClose={() => {
          setShowAddSubcategoryModal(false);
          setSelectedContainerForSubcategory(null);
          setEditingSubcategory(null);
        }}
        onSave={handleSaveSubcategory}
        editingSubcategory={editingSubcategory?.subcategory}
        containerName={selectedContainerForSubcategory?.productName || ''}
      />
      
      {/* Модальное окно подтверждения удаления контейнера */}
      {deleteConfirmContainerId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-800">
              Удалить категорию?
            </h3>
            <p className="text-gray-600">
              Вы действительно хотите удалить эту категорию? Это действие нельзя отменить.
            </p>
            <div className="flex gap-3 pt-2">
              <Button
                onClick={() => {
                  handleDeleteContainer(deleteConfirmContainerId);
                  setIsEditing(null);
                  setEditForm(null);
                }}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              >
                Удалить
              </Button>
              <Button
                onClick={() => setDeleteConfirmContainerId(null)}
                variant="outline"
                className="flex-1 border-gray-300"
              >
                Отменить
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {/* Модальное окно подтверждения удаления */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-800">
              Удалить выбранные товары из корзины?
            </h3>
            <p className="text-gray-600">
              Вы действительно хотите удалить выбранные товары из корзины?
            </p>
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <Button
                onClick={() => setShowDeleteConfirm(false)}
                variant="outline"
                className="flex-1 border-gray-300"
              >
                Отменить
              </Button>
              <Button
                onClick={() => {
                  clearAllOptions();
                  setShowDeleteConfirm(false);
                }}
                variant="outline"
                className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-200 hover:text-gray-900"
              >
                Удалить
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {/* Модальное окно редактирования услуги */}
      <Dialog open={showEditServiceModal} onOpenChange={setShowEditServiceModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Редактировать услугу</DialogTitle>
          </DialogHeader>
          {editingServiceData && (
            <div className="space-y-4 py-4">
              <div>
                <Label>Название услуги *</Label>
                <Input
                  value={editingServiceData.name}
                  onChange={(e) => setEditingServiceData({ ...editingServiceData, name: e.target.value })}
                  placeholder="Например: Установить розетку"
                />
              </div>
              <div>
                <Label>Описание</Label>
                <Textarea
                  value={editingServiceData.description || ''}
                  onChange={(e) => setEditingServiceData({ ...editingServiceData, description: e.target.value })}
                  placeholder="Дополнительная информация об услуге"
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Цена * (₽)</Label>
                  <Input
                    type="number"
                    value={editingServiceData.price}
                    onChange={(e) => setEditingServiceData({ ...editingServiceData, price: parseFloat(e.target.value) || 0 })}
                    placeholder="1000"
                  />
                </div>
                <div>
                  <Label>Единица измерения</Label>
                  <Input
                    value={editingServiceData.unit || ''}
                    onChange={(e) => setEditingServiceData({ ...editingServiceData, unit: e.target.value })}
                    placeholder="шт, м, час"
                  />
                </div>
              </div>
              
              {/* Дополнительные опции, влияющие на стоимость */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-base font-semibold">Дополнительные опции</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const newOption: AdditionalOption = {
                        id: `add-opt-${Date.now()}`,
                        name: '',
                        price: 0,
                        quantity: 0
                      };
                      setEditingServiceData({
                        ...editingServiceData,
                        additionalOptions: [...(editingServiceData.additionalOptions || []), newOption]
                      });
                    }}
                    className="h-8 text-xs"
                  >
                    <Icon name="Plus" size={14} className="mr-1" />
                    Добавить опцию
                  </Button>
                </div>
                
                {editingServiceData.additionalOptions && editingServiceData.additionalOptions.length > 0 ? (
                  <div className="space-y-3">
                    {editingServiceData.additionalOptions.map((addOpt, idx) => (
                      <div key={addOpt.id} className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-start gap-2 mb-2">
                          <div className="flex-1 grid grid-cols-2 gap-2">
                            <div>
                              <Label className="text-xs">Название опции</Label>
                              <Input
                                value={addOpt.name}
                                onChange={(e) => {
                                  const updated = [...(editingServiceData.additionalOptions || [])];
                                  updated[idx] = { ...updated[idx], name: e.target.value };
                                  setEditingServiceData({ ...editingServiceData, additionalOptions: updated });
                                }}
                                placeholder="Например: С кабелем"
                                className="h-8 text-xs"
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Цена (₽)</Label>
                              <Input
                                type="number"
                                value={addOpt.price}
                                onChange={(e) => {
                                  const updated = [...(editingServiceData.additionalOptions || [])];
                                  updated[idx] = { ...updated[idx], price: parseFloat(e.target.value) || 0 };
                                  setEditingServiceData({ ...editingServiceData, additionalOptions: updated });
                                }}
                                placeholder="500"
                                className="h-8 text-xs"
                              />
                            </div>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              const updated = (editingServiceData.additionalOptions || []).filter((_, i) => i !== idx);
                              setEditingServiceData({ ...editingServiceData, additionalOptions: updated });
                            }}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50 mt-5"
                          >
                            <Icon name="Trash2" size={14} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-sm text-gray-500">
                    Нет дополнительных опций
                  </div>
                )}
              </div>
              <div className="space-y-2 pt-4 border-t">
                <div className="flex gap-2">
                  <Button onClick={handleSaveServiceEdit} className="flex-1">
                    Сохранить
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setShowEditServiceModal(false);
                      setEditingServiceData(null);
                      setEditingServiceId(null);
                      setEditingServiceContainerIndex(null);
                    }} 
                    className="flex-1"
                  >
                    Отмена
                  </Button>
                </div>
                <Button
                  variant="destructive"
                  onClick={async () => {
                    if (!window.confirm('Вы уверены, что хотите удалить эту услугу? Это действие нельзя отменить.')) {
                      return;
                    }
                    
                    if (editingServiceContainerIndex === null || !editingServiceId) return;
                    
                    const saved = localStorage.getItem('admin_containers');
                    if (saved) {
                      try {
                        const containers = JSON.parse(saved);
                        const container = containers[editingServiceContainerIndex];
                        if (container) {
                          // Удаляем услугу из контейнера
                          container.options = container.options.filter((opt: ServiceOption) => opt.id !== editingServiceId);
                          localStorage.setItem('admin_containers', JSON.stringify(containers));
                          
                          // Сохраняем в Supabase для глобального доступа
                          if (isAdminEditMode) {
                            try {
                              await catalogAPI.saveContainers(containers);
                              toast({
                                title: "Услуга удалена",
                                description: "Услуга успешно удалена глобально"
                              });
                            } catch (error) {
                              console.error('Error saving to Supabase:', error);
                              toast({
                                title: "Ошибка",
                                description: "Не удалось сохранить изменения в базу данных",
                                variant: "destructive"
                              });
                            }
                          }
                          
                          // Обновляем состояние
                          setContainers([...containers]);
                          setShowEditServiceModal(false);
                          setEditingServiceData(null);
                          setEditingServiceId(null);
                          setEditingServiceContainerIndex(null);
                          
                          toast({
                            title: "Успешно",
                            description: "Услуга удалена"
                          });
                        }
                      } catch (e) {
                        console.error('Error deleting service:', e);
                        toast({
                          title: "Ошибка",
                          description: "Не удалось удалить услугу",
                          variant: "destructive"
                        });
                      }
                    }
                  }}
                  className="w-full"
                >
                  <Icon name="Trash2" size={16} className="mr-2" />
                  Удалить услугу
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Кнопка "Вызвать мастера на дом" */}
      <div className="flex justify-center items-center py-4">
        <button
          onClick={() => {
            // Добавляем услугу "Вызов мастера"
            const masterVisitProduct = PRODUCTS.find(p => p.id === MASTER_VISIT_ID);
            if (masterVisitProduct) {
              // Добавляем услугу с правильными параметрами (не очищаем корзину!)
              addToCart(masterVisitProduct, 1, 'finish', []);
              // Переходим к оформлению БЕЗ перезагрузки страницы
              navigate('/checkout');
            }
          }}
          className="bg-transparent border-2 border-transparent text-gray-700 px-8 py-3 rounded-full text-base font-semibold hover:bg-gray-100 transition-all"
        >
          Вызвать мастера на дом
        </button>
      </div>

      <BottomNavigation />
    </div>
    </>
  );
}