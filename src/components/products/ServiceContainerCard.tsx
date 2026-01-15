import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import { Checkbox } from '@/components/ui/checkbox';
import { ServiceContainer, ServiceOption } from './types';
import { useState } from 'react';

import { COLOR_SCHEMES } from '@/components/IconColorPicker';
import AddServiceModal from './AddServiceModal';

interface ServiceContainerCardProps {
  container: ServiceContainer;
  actualIndex: number;
  toggleContainer: (index: number) => void;
  toggleOption: (containerIndex: number, optionId: string) => void;
  updateOptionQuantity: (containerIndex: number, optionId: string, newQuantity: number) => void;
  updateVoltage: (containerIndex: number, optionId: string, voltage: '220V' | '380V') => void;
  updateAdditionalOptionQuantity?: (containerIndex: number, optionId: string, additionalOptionId: string, newQuantity: number) => void;
  calculateContainerTotal: (container: ServiceContainer) => number;
  isAdmin?: boolean;
  onAddService?: (containerIndex: number, service: ServiceOption) => void;
  onEditService?: (containerIndex: number, optionId: string) => void;
}

export default function ServiceContainerCard({
  container,
  actualIndex,
  toggleContainer,
  toggleOption,
  updateOptionQuantity,
  updateVoltage,
  updateAdditionalOptionQuantity,
  calculateContainerTotal,
  isAdmin = false,
  onAddService,
  onEditService
}: ServiceContainerCardProps) {
  const [expandedSections, setExpandedSections] = useState<{ [key: string]: boolean }>({
    main: true,
    construction: false,
    panel: false
  });
  
  // Проверяем, есть ли выбранные услуги в контейнере
  const hasSelectedServices = container.options.some(opt => opt.enabled && !opt.isInfo);
  const [showAddServiceModal, setShowAddServiceModal] = useState(false);

  // Обёртки для функций с проверкой индекса
  const safeToggleOption = (optionId: string) => {
    if (actualIndex >= 0) {
      toggleOption(actualIndex, optionId);
    } else {
      console.warn(`Cannot toggle option ${optionId}: invalid actualIndex ${actualIndex}`);
    }
  };

  const safeUpdateOptionQuantity = (optionId: string, newQuantity: number) => {
    if (actualIndex >= 0) {
      updateOptionQuantity(actualIndex, optionId, newQuantity);
    } else {
      console.warn(`Cannot update quantity for option ${optionId}: invalid actualIndex ${actualIndex}`);
    }
  };

  const safeUpdateVoltage = (optionId: string, voltage: '220V' | '380V') => {
    if (actualIndex >= 0) {
      updateVoltage(actualIndex, optionId, voltage);
    } else {
      console.warn(`Cannot update voltage for option ${optionId}: invalid actualIndex ${actualIndex}`);
    }
  };

  const safeUpdateAdditionalOptionQuantity = (optionId: string, additionalOptionId: string, newQuantity: number) => {
    if (actualIndex >= 0 && updateAdditionalOptionQuantity) {
      updateAdditionalOptionQuantity(actualIndex, optionId, additionalOptionId, newQuantity);
    } else if (actualIndex < 0) {
      console.warn(`Cannot update additional option quantity: invalid actualIndex ${actualIndex}`);
    }
  };

  const handleSectionToggle = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const isSingleOption = container.options.length === 1;
  const singleOption = isSingleOption ? container.options[0] : null;

  const renderOption = (option: ServiceOption) => {
    
    if (option.id === 'crystal') {
      return (
        <div key={option.id} className="p-3 bg-blue-50 border border-blue-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-1">
              <Icon name="Info" size={16} className="text-blue-500 flex-shrink-0" />
              <span className="text-xs text-gray-600">
                {option.name} — {option.price} ₽
              </span>
            </div>
          </div>
        </div>
      );
    }
    
    if (option.isInfo) {
      // Переименовываем текст для "Обязательные расходы..."
      const displayText = option.name.includes('Обязательные расходы') 
        ? 'Надбавка за вредные условия труда'
        : option.name;
      
      // Если это "Подвес хрусталя", делаем кликабельным
      const isCrystal = option.name.includes('Подвес хрусталя') || option.id === 'crystal';
      
      return (
        <div 
          key={option.id} 
          className={`p-3 border transition-all ${
            isCrystal 
              ? 'bg-blue-50 border-blue-100 cursor-pointer hover:bg-green-100 hover:border-green-300' 
              : 'bg-blue-50 border-blue-200'
          }`}
          onClick={isCrystal ? () => {
            // Добавляем услугу при клике
            safeToggleOption(option.id);
          } : undefined}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-1">
              <Icon name="Info" size={16} className="text-blue-500 flex-shrink-0" />
              <span className="text-xs text-gray-700 font-medium">
                {displayText}
              </span>
            </div>
            {option.price > 0 && (
              <span className="text-sm font-bold text-blue-700 ml-2">
                +{option.price} ₽
              </span>
            )}
          </div>
        </div>
      );
    }
    
    return (
      <div 
        key={option.id}
        className={`p-3 transition-all ${
          option.enabled ? 'bg-green-100' : 'bg-white'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1">
            {isAdmin && onEditService && (
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  console.log('Edit button clicked!', { actualIndex, optionId: option.id, isAdmin, onEditService });
                  e.stopPropagation();
                  e.preventDefault();
                  onEditService(actualIndex, option.id);
                }}
                className="h-6 w-6 p-0 hover:bg-blue-500 hover:text-white"
                title="Редактировать услугу"
              >
                <Icon name="Edit" size={12} />
              </Button>
            )}
            <div onClick={(e) => e.stopPropagation()}>
              <Checkbox
                id={`${container.productId}-${option.id}`}
                checked={option.enabled}
                onCheckedChange={() => safeToggleOption(option.id)}
              />
            </div>
            <label 
              htmlFor={`${container.productId}-${option.id}`}
              className="text-sm font-medium cursor-pointer flex-1"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2">
                <span>{option.name}</span>
                {option.unit && <span className="text-xs text-gray-500">({option.unit})</span>}
              </div>
              {/* Описание всегда видно под пунктом (ненавязчиво) */}
              {option.description && (
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  {option.description}
                </p>
              )}
              {option.customPrice && (
                <p className="text-xs text-blue-600 mt-1">
                  Полная замена старого вводного кабеля, либо наращивание существующего
                </p>
              )}
              {option.id === 'gas-sensor' && (
                <p className="text-xs text-blue-600 mt-1">
                  Газоанализаторы с перекладкой проводки
                </p>
              )}
            </label>
          </div>
          
          {option.enabled ? (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  safeUpdateOptionQuantity(option.id, option.quantity - 1);
                }}
                className="h-8 w-8 p-0 rounded-full bg-gray-200 hover:bg-gray-700 hover:text-white"
              >
                <Icon name="Minus" size={16} />
              </Button>
              <span className="font-bold text-lg min-w-[2rem] text-center">{option.quantity}</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  safeUpdateOptionQuantity(option.id, option.quantity + 1);
                }}
                className="h-8 w-8 p-0 rounded-full bg-orange-500 hover:bg-orange-600 text-white"
              >
                <Icon name="Plus" size={16} />
              </Button>
            </div>
          ) : (
            <span className="text-green-600 font-bold text-sm">
              {option.customPrice ? 'По запросу' : `+${option.price} ₽`}
            </span>
          )}
        </div>
        
        {option.enabled && option.voltageOptions && (
          <div className="mt-3 ml-8 flex gap-2">
            <Button
              size="sm"
              variant={option.selectedVoltage === '220V' ? 'default' : 'outline'}
              onClick={(e) => {
                e.stopPropagation();
                safeUpdateVoltage(option.id, '220V');
              }}
              className="h-7 text-xs"
            >
              220V ({option.voltageOptions['220V']} ₽)
            </Button>
            <Button
              size="sm"
              variant={option.selectedVoltage === '380V' ? 'default' : 'outline'}
              onClick={(e) => {
                e.stopPropagation();
                safeUpdateVoltage(option.id, '380V');
              }}
              className="h-7 text-xs"
            >
              380V ({option.voltageOptions['380V']} ₽)
            </Button>
          </div>
        )}

        
        {option.enabled && option.additionalOptions && updateAdditionalOptionQuantity && (
          <div className="mt-3 ml-8 space-y-2 border-t pt-2">
            {option.additionalOptions.map((addOpt) => (
              <div key={addOpt.id} className="flex items-center justify-between p-2 bg-blue-50">
                <div className="flex items-center gap-2 flex-1">
                  <div>
                    <Checkbox
                      id={`${container.productId}-${option.id}-${addOpt.id}`}
                      checked={addOpt.quantity > 0}
                      onCheckedChange={(checked) => {
                        safeUpdateAdditionalOptionQuantity(
                          option.id,
                          addOpt.id,
                          checked ? Math.min(1, option.quantity) : 0
                        );
                      }}
                    />
                  </div>
                  <label 
                    htmlFor={`${container.productId}-${option.id}-${addOpt.id}`}
                    className="text-xs font-medium cursor-pointer flex-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {addOpt.name} (+{addOpt.price} ₽/ед.)
                  </label>
                </div>
                {addOpt.quantity > 0 && (
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        safeUpdateAdditionalOptionQuantity(option.id, addOpt.id, addOpt.quantity - 1);
                      }}
                      className="h-6 w-6 p-0 rounded-full bg-gray-200 hover:bg-gray-700 hover:text-white"
                    >
                      <Icon name="Minus" size={12} />
                    </Button>
                    <span className="font-bold text-sm min-w-[1.5rem] text-center">{addOpt.quantity}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        const newQty = Math.min(addOpt.quantity + 1, option.quantity);
                        safeUpdateAdditionalOptionQuantity(option.id, addOpt.id, newQty);
                      }}
                      className="h-6 w-6 p-0 rounded-full bg-orange-500 hover:bg-orange-600 text-white"
                    >
                      <Icon name="Plus" size={12} />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  if (isSingleOption && singleOption) {
    const hasSingleIcon = container.icon && container.icon.trim() !== '';
    const singleIconName: string = (hasSingleIcon && container.icon) || 'Package'; // Default icon if not set
    const singleColorScheme = COLOR_SCHEMES.find(c => c.id === container.iconColor) || COLOR_SCHEMES[0] || { bg: 'from-blue-100 to-cyan-100', icon: 'text-blue-600' };
    
    return (
      <Card 
        key={container.productId} 
        className={`overflow-hidden bg-white border-2 transition-all shadow-sm ${
          hasSelectedServices ? 'border-green-400 bg-green-50' : 'border-gray-100 hover:border-blue-200'
        }`}
      >
        <div 
          className="flex items-center gap-3 cursor-pointer hover:bg-blue-50 transition-colors p-3"
          onClick={() => toggleContainer(actualIndex)}
        >
            {hasSingleIcon && (
            <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${singleColorScheme.bg} flex items-center justify-center flex-shrink-0 transition-all ${container.expanded ? 'scale-110 shadow-lg' : ''}`}>
              <Icon name={singleIconName} size={24} className={`${singleColorScheme.icon} transition-all`} />
            </div>
            )}
            
            <div className="flex-1">
              <h4 className="font-bold text-gray-800 hover:text-gray-900 text-xs uppercase tracking-wide" style={{ lineHeight: '1.2' }}>
                {container.productName}
              </h4>
              {/* Option badge for single option when NOT expanded */}
              {!container.expanded && singleOption && !singleOption.isInfo && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    safeToggleOption(singleOption.id);
                  }}
                  className={`inline-flex px-2 py-1 mt-1 rounded-full text-xs font-medium transition-all ${
                    singleOption.enabled 
                      ? 'bg-green-500 text-white hover:bg-green-600' 
                      : 'bg-gray-100 text-gray-700 hover:bg-blue-500 hover:text-white'
                  }`}
                  title={singleOption.name}
                >
                  {singleOption.name}
                </button>
              )}
            </div>
            
            <div className="text-right">
              <div className="text-xs text-gray-500 mb-0.5">от</div>
              <div className="text-xl font-bold text-amber-600">
                {singleOption.price} <span className="text-base">₽</span>
              </div>
            </div>
            
            <div className="w-8 h-8 rounded-full bg-blue-100 hover:bg-blue-500 flex items-center justify-center transition-all group">
              <Icon 
                name={container.expanded ? 'ChevronUp' : 'ChevronDown'} 
                size={20} 
                className="text-blue-600 group-hover:text-white transition-colors flex-shrink-0"
              />
            </div>
          </div>
          
          {container.expanded && (
            <div className="mt-3 pt-3 border-t border-gray-100 px-3 pb-3">
              {renderOption(singleOption)}
              
              {/* Кнопка добавления услуги для админа */}
              {isAdmin && onAddService && (
                <div className="mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowAddServiceModal(true);
                    }}
                    className="w-full border-dashed border-2 border-green-300 text-green-700 hover:bg-green-700 hover:text-white"
                  >
                    <Icon name="Plus" size={16} className="mr-2" />
                    Добавить услугу
                  </Button>
                </div>
              )}
              
              {calculateContainerTotal(container) > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm text-gray-800">Итого за услугу:</span>
                    <span className="text-xl font-bold text-green-600">
                      {calculateContainerTotal(container).toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
      </Card>
    );
  }

  // Группируем опции по подкатегориям
  const subcategories = container.subcategories || [];
  const optionsBySubcategory = new Map<string, ServiceOption[]>();
  const optionsWithoutSubcategory: ServiceOption[] = [];
  
  container.options.forEach(opt => {
    if (opt.isInfo) return;
    
    if (opt.subcategoryId) {
      const subcatId = opt.subcategoryId;
      if (!optionsBySubcategory.has(subcatId)) {
        optionsBySubcategory.set(subcatId, []);
      }
      optionsBySubcategory.get(subcatId)!.push(opt);
    } else if (opt.group) {
      // Для обратной совместимости с группами
      if (opt.group === 'construction') {
        if (!optionsBySubcategory.has('construction')) {
          optionsBySubcategory.set('construction', []);
        }
        optionsBySubcategory.get('construction')!.push(opt);
      } else if (opt.group === 'panel') {
        if (!optionsBySubcategory.has('panel')) {
          optionsBySubcategory.set('panel', []);
        }
        optionsBySubcategory.get('panel')!.push(opt);
      }
    } else {
      optionsWithoutSubcategory.push(opt);
    }
  });
  
  // Для обратной совместимости
  const constructionOptions = optionsBySubcategory.get('construction') || [];
  const panelOptions = optionsBySubcategory.get('panel') || [];
  const otherOptions = optionsWithoutSubcategory;
  const infoOptions = container.options.filter(opt => opt.isInfo);
  const hasIcon = container.icon && container.icon.trim() !== '';
  const mainIconName: string = (hasIcon && container.icon) || 'Package'; // Default icon if not set
  const mainColorScheme = COLOR_SCHEMES.find(c => c.id === container.iconColor) || COLOR_SCHEMES[1] || { bg: 'from-blue-100 to-cyan-100', icon: 'text-blue-600' };

  return (
      <Card 
        key={container.productId} 
        className={`overflow-hidden bg-white border-2 transition-all shadow-sm w-full ${
          hasSelectedServices ? 'border-green-400 bg-green-50' : 'border-gray-100 hover:border-blue-200'
        }`}
      >
        <div 
          className="flex items-center gap-4 cursor-pointer bg-white hover:bg-blue-50 rounded-t-lg transition-colors p-4 overflow-hidden"
          onClick={() => toggleContainer(actualIndex)}
        >
        {/* Скрываем иконку для "ЭЛЕКТРОМОНТАЖНЫЕ РАБОТЫ", но админ может вернуть через редактирование */}
        {hasIcon && container.productName !== 'ЭЛЕКТРОМОНТАЖНЫЕ РАБОТЫ' && (
          <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${mainColorScheme.bg} flex items-center justify-center flex-shrink-0 transition-all ${container.expanded ? 'scale-110 shadow-lg' : ''}`}>
            <Icon name={mainIconName} size={32} className={`${mainColorScheme.icon} transition-all`} />
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-gray-900 text-xs tracking-wide uppercase" style={{ lineHeight: '1.2' }}>
            {container.productName}
          </h4>
          {container.productDescription && (
            <p className="text-sm text-gray-600 mt-1 leading-relaxed line-clamp-2 break-words">
              {container.productDescription}
            </p>
          )}
          {/* Option badges - displayed when container is NOT expanded */}
          {!container.expanded && container.options.filter(opt => !opt.isInfo && !opt.id.includes('crystal')).length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {/* Мобильная версия: только 1 зелёный бейдж + счётчик */}
              <div className="md:hidden flex gap-1.5">
                {(() => {
                  const enabledOptions = container.options.filter(opt => !opt.isInfo && !opt.id.includes('crystal') && opt.enabled);
                  const firstEnabled = enabledOptions[0];
                  
                  return (
                    <>
                      {firstEnabled && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            safeToggleOption(firstEnabled.id);
                          }}
                          className="px-2 py-1 rounded-full text-xs font-medium transition-all bg-green-500 text-white hover:bg-green-600"
                          title={firstEnabled.name}
                        >
                          {firstEnabled.name.length > 20 ? firstEnabled.name.substring(0, 20) + '...' : firstEnabled.name}
                        </button>
                      )}
                      {enabledOptions.length > 1 && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-200 text-gray-600">
                          +{enabledOptions.length - 1}
                        </span>
                      )}
                    </>
                  );
                })()}
              </div>
              
              {/* Десктопная версия: до 4-х бейджей + счётчик */}
              <div className="hidden md:flex flex-wrap gap-1.5">
                {container.options
                  .filter(opt => !opt.isInfo && !opt.id.includes('crystal'))
                  .slice(0, 4)
                  .map((opt) => (
                    <button
                      key={opt.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        safeToggleOption(opt.id);
                      }}
                      className={`px-2 py-1 rounded-full text-xs font-medium transition-all ${
                        opt.enabled 
                          ? 'bg-green-500 text-white hover:bg-green-600' 
                          : 'bg-gray-100 text-gray-700 hover:bg-blue-500 hover:text-white'
                      }`}
                      title={opt.name}
                    >
                      {opt.name.length > 20 ? opt.name.substring(0, 20) + '...' : opt.name}
                    </button>
                  ))}
                {(() => {
                  const enabledOptions = container.options.filter(opt => !opt.isInfo && !opt.id.includes('crystal') && opt.enabled);
                  const totalOptions = container.options.filter(opt => !opt.isInfo && !opt.id.includes('crystal')).length;
                  const shownCount = Math.min(4, enabledOptions.length);
                  const remaining = enabledOptions.length - shownCount;
                  return remaining > 0 && totalOptions > 4 ? (
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-200 text-gray-600">
                      +{remaining}
                    </span>
                  ) : null;
                })()}
              </div>
            </div>
          )}
          {container.videoUrl && (
            <a
              href={container.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white text-xs font-semibold rounded-full shadow-md hover:shadow-lg transition-all"
            >
              <Icon name="PlayCircle" size={14} />
              Видео-инструкция 60 сек
            </a>
          )}
        </div>
        
        <div className="w-8 h-8 rounded-full bg-blue-100 hover:bg-blue-500 flex items-center justify-center transition-all group">
          <Icon 
            name={container.expanded ? 'ChevronUp' : 'ChevronDown'} 
            size={20} 
            className="text-blue-600 group-hover:text-white transition-colors flex-shrink-0"
          />
        </div>
        </div>

        {/* Helper blocks display - OUTSIDE clickable header */}
        {container.helperBlocks && container.helperBlocks.length > 0 && (
          <div className="px-3 pb-2 space-y-1.5">
            {container.helperBlocks.map((block, index) => (
              <div key={index} className="p-3 bg-blue-50 border border-blue-100">
                <div className="flex items-start gap-2">
                  <Icon name="Info" size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-900">{block}</p>
                </div>
              </div>
            ))}
          </div>
        )}

      {container.expanded && (
        <div className="pb-3 space-y-2" onClick={(e) => e.stopPropagation()}>
          {otherOptions.length > 0 && (
            <div className="space-y-1.5">
              {otherOptions.map(renderOption)}
            </div>
          )}

          {constructionOptions.length > 0 && (
            <div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleSectionToggle('construction');
                }}
                className="w-full flex items-center justify-between p-3 bg-blue-50 hover:bg-blue-100 transition-colors"
              >
                <span className="font-semibold text-sm text-blue-900">
                  Строительные работы
                </span>
                <Icon 
                  name={expandedSections.construction ? 'ChevronUp' : 'ChevronDown'} 
                  size={18} 
                  className="text-blue-600"
                />
              </button>
              {expandedSections.construction && (
                <div className="mt-1.5 space-y-1.5">
                  {constructionOptions.map(renderOption)}
                </div>
              )}
            </div>
          )}

          {/* Отображаем подкатегории */}
          {subcategories
            .sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
            .map((subcat) => {
              const subcatOptions = optionsBySubcategory.get(subcat.id) || [];
              if (subcatOptions.length === 0) return null;
              
              return (
                <div key={subcat.id}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSectionToggle(subcat.id);
                    }}
                    className="w-full flex items-center justify-between p-3 bg-purple-50 hover:bg-purple-100 transition-colors"
                  >
                    <span className="font-semibold text-sm text-purple-900">
                      {subcat.name}
                    </span>
                    <Icon 
                      name={expandedSections[subcat.id] ? 'ChevronUp' : 'ChevronDown'} 
                      size={18} 
                      className="text-purple-600"
                    />
                  </button>
                  {expandedSections[subcat.id] && (
                    <div className="mt-1.5 space-y-1.5">
                      {subcatOptions.map(renderOption)}
                    </div>
                  )}
                </div>
              );
            })}
          
          {/* Для обратной совместимости - отображаем группы если нет подкатегорий */}
          {subcategories.length === 0 && panelOptions.length > 0 && (
            <div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleSectionToggle('panel');
                }}
                className="w-full flex items-center justify-between p-3 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
              >
                <span className="font-semibold text-sm text-purple-900">
                  Работы в электрощите
                </span>
                <Icon 
                  name={expandedSections.panel ? 'ChevronUp' : 'ChevronDown'} 
                  size={18} 
                  className="text-purple-600"
                />
              </button>
              {expandedSections.panel && (
                <div className="mt-1.5 space-y-1.5">
                  {panelOptions.map(renderOption)}
                </div>
              )}
            </div>
          )}

          {infoOptions.length > 0 && (
            <div className="space-y-1.5 mt-2">
              {infoOptions.map(renderOption)}
            </div>
          )}

          {/* Кнопка добавления услуги для админа */}
          {isAdmin && onAddService && (
            <div className="mt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowAddServiceModal(true);
                }}
                className="w-full border-0 bg-gray-50 hover:bg-gray-200 rounded-xl text-gray-800 hover:text-gray-900 font-medium shadow-sm hover:shadow-md transition-all"
              >
                <Icon name="Plus" size={16} className="mr-2" />
                Добавить услугу
              </Button>
            </div>
          )}

          {calculateContainerTotal(container) > 0 && (
            <div className="mt-3 pt-3 border-t-2 border-gray-200 px-3">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-sm text-gray-800">Итого за услугу:</span>
                <span className="text-xl font-bold text-green-600">
                  {calculateContainerTotal(container).toLocaleString('ru-RU')} ₽
                </span>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Модальное окно добавления услуги */}
      {isAdmin && onAddService && (
        <AddServiceModal
          open={showAddServiceModal}
          onClose={() => setShowAddServiceModal(false)}
          onAdd={(service) => onAddService(actualIndex, service)}
          containerName={container.productName}
        />
      )}
    </Card>
  );
}