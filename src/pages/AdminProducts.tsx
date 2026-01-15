import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import Icon from '@/components/ui/icon';
import { ServiceContainer, ServiceOption } from '@/components/products/types';
import { getInitialContainers } from '@/components/products/initialContainers';
import { toast } from '@/hooks/use-toast';
import AdminHeader from '@/components/AdminHeader';
import AdminNavigation from '@/components/AdminNavigation';
import IconColorPicker, { COLOR_SCHEMES } from '@/components/IconColorPicker';
import BottomNavigation from '@/components/BottomNavigation';

export default function AdminProductsNew() {
  const [containers, setContainers] = useState<ServiceContainer[]>([]);
  const [isContainerDialogOpen, setIsContainerDialogOpen] = useState(false);
  const [isOptionDialogOpen, setIsOptionDialogOpen] = useState(false);
  const [editingContainer, setEditingContainer] = useState<ServiceContainer | null>(null);
  const [editingOption, setEditingOption] = useState<ServiceOption | null>(null);
  const [selectedContainerId, setSelectedContainerId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Загружаем данные из localStorage или используем начальные
    const savedContainers = localStorage.getItem('admin_containers');
    if (savedContainers) {
      try {
        setContainers(JSON.parse(savedContainers));
      } catch (e) {
        setContainers(getInitialContainers());
      }
    } else {
      setContainers(getInitialContainers());
    }
  }, []);

  // Сохраняем в localStorage при каждом изменении
  useEffect(() => {
    if (containers.length > 0) {
      localStorage.setItem('admin_containers', JSON.stringify(containers));
      // Отправляем событие чтобы страница /products обновилась
      window.dispatchEvent(new Event('storage'));
    }
  }, [containers]);

  // Форма для контейнера (категории)
  const [containerForm, setContainerForm] = useState({
    productId: '',
    productName: '',
    productDescription: '',
    category: '',
    sectionCategory: 'services' as 'services' | 'wiring',
    icon: 'Package',
    iconColor: 'blue',
    column: 'left' as 'left' | 'right',
    expanded: false
  });

  // Форма для услуги (опции)
  const [optionForm, setOptionForm] = useState<{
    id: string;
    name: string;
    price: string;
    description: string;
    unit: string;
    attributes: Array<{ name: string; value: string; unit?: string }>;
    subcategorySlug?: string;
  }>({
    id: '',
    name: '',
    price: '',
    description: '',
    unit: 'Ед.',
    attributes: [],
    subcategorySlug: ''
  });

  // Форма для подкатегории
  const [subcategoryForm, setSubcategoryForm] = useState<{
    name: string;
    slug: string;
    description: string;
  }>({
    name: '',
    slug: '',
    description: ''
  });
  const [isSubcategoryDialogOpen, setIsSubcategoryDialogOpen] = useState(false);
  const [editingSubcategory, setEditingSubcategory] = useState<{ containerId: string; subcategory: any } | null>(null);

  const handleOpenContainerDialog = (container?: ServiceContainer) => {
    if (container) {
      setEditingContainer(container);
      setContainerForm({
        productId: container.productId,
        productName: container.productName,
        productDescription: container.productDescription,
        category: container.category,
        sectionCategory: container.sectionCategory,
        icon: container.icon || 'Package',
        iconColor: container.iconColor || 'blue',
        column: container.column || 'left',
        expanded: container.expanded || false
      });
    } else {
      setEditingContainer(null);
      setContainerForm({
        productId: '',
        productName: '',
        productDescription: '',
        category: '',
        sectionCategory: 'services',
        icon: 'Package',
        iconColor: 'blue',
        column: 'left',
        expanded: false
      });
    }
    setIsContainerDialogOpen(true);
  };

  const handleOpenOptionDialog = (containerId: string, option?: ServiceOption) => {
    setSelectedContainerId(containerId);
    if (option) {
      setEditingOption(option);
      setOptionForm({
        id: option.id,
        name: option.name,
        price: option.price.toString(),
        description: option.description || '',
        unit: option.unit || 'Ед.',
        attributes: option.attributes || []
      });
    } else {
      setEditingOption(null);
      setOptionForm({
        id: '',
        name: '',
        price: '',
        description: '',
        unit: 'Ед.',
        attributes: []
      });
    }
    setIsOptionDialogOpen(true);
  };

  const handleSaveContainer = () => {
    if (!containerForm.productName || !containerForm.productDescription) {
      toast({
        title: "Ошибка",
        description: "Заполните все обязательные поля",
        variant: "destructive"
      });
      return;
    }

    const maxOrder = containers.reduce((max, c) => Math.max(max, c.order || 0), 0);

    const newContainer: ServiceContainer = {
      productId: editingContainer?.productId || `container-${Date.now()}`,
      productName: containerForm.productName,
      productDescription: containerForm.productDescription,
      category: containerForm.category,
      sectionCategory: containerForm.sectionCategory,
      expanded: containerForm.expanded,
      options: editingContainer?.options || [],
      icon: containerForm.icon,
      iconColor: containerForm.iconColor,
      column: containerForm.column,
      order: editingContainer?.order ?? maxOrder + 1
    };

    if (editingContainer) {
      setContainers(containers.map(c => 
        c.productId === editingContainer.productId ? newContainer : c
      ));
      toast({
        title: "Сохранено",
        description: "Категория обновлена"
      });
    } else {
      setContainers([...containers, newContainer]);
      toast({
        title: "Добавлено",
        description: "Новая категория создана"
      });
    }

    setIsContainerDialogOpen(false);
  };

  const handleSaveOption = () => {
    if (!optionForm.name || !optionForm.price) {
      toast({
        title: "Ошибка",
        description: "Заполните название и цену",
        variant: "destructive"
      });
      return;
    }

    const newOption: ServiceOption = {
      id: editingOption?.id || `option-${Date.now()}`,
      name: optionForm.name,
      price: parseFloat(optionForm.price),
      quantity: 1,
      enabled: false,
      description: optionForm.description,
      unit: optionForm.unit || 'Ед.',
      attributes: optionForm.attributes.filter(attr => attr.name && attr.value)
    };

    setContainers(containers.map(container => {
      if (container.productId === selectedContainerId) {
        const updatedOptions = editingOption
          ? container.options.map(opt => opt.id === editingOption.id ? newOption : opt)
          : [...container.options, newOption];
        
        return { ...container, options: updatedOptions };
      }
      return container;
    }));

    toast({
      title: "Сохранено",
      description: editingOption ? "Услуга обновлена" : "Новая услуга добавлена"
    });

    setIsOptionDialogOpen(false);
  };

  const handleDeleteContainer = (containerId: string) => {
    if (confirm('Удалить эту категорию и все её услуги?')) {
      setContainers(containers.filter(c => c.productId !== containerId));
      toast({
        title: "Удалено",
        description: "Категория удалена"
      });
    }
  };

  const handleResetToDefault = () => {
    if (confirm('Вернуть все данные к начальным? Все ваши изменения будут утеряны!')) {
      localStorage.removeItem('admin_containers');
      setContainers(getInitialContainers());
      toast({
        title: "Сброшено",
        description: "Данные возвращены к начальным"
      });
    }
  };

  const handleMoveContainer = (containerId: string, direction: 'up' | 'down') => {
    const containersCopy = [...containers];
    const currentIndex = containersCopy.findIndex(c => c.productId === containerId);
    
    if (currentIndex === -1) return;
    
    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    
    if (newIndex < 0 || newIndex >= containersCopy.length) return;
    
    // Меняем местами
    [containersCopy[currentIndex], containersCopy[newIndex]] = [containersCopy[newIndex], containersCopy[currentIndex]];
    
    // Обновляем order
    containersCopy.forEach((c, idx) => {
      c.order = idx;
    });
    
    setContainers(containersCopy);
    toast({
      title: "Перемещено",
      description: "Порядок категорий изменён"
    });
  };

  const handleDeleteOption = (containerId: string, optionId: string) => {
    if (confirm('Удалить эту услугу?')) {
      setContainers(containers.map(container => {
        if (container.productId === containerId) {
          return {
            ...container,
            options: container.options.filter(opt => opt.id !== optionId)
          };
        }
        return container;
      }));
      toast({
        title: "Удалено",
        description: "Услуга удалена"
      });
    }
  };

  const filteredContainers = containers.filter(container =>
    container.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    container.productDescription.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const servicesContainers = filteredContainers.filter(c => c.sectionCategory === 'services');
  const wiringContainers = filteredContainers.filter(c => c.sectionCategory === 'wiring');

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-32">
      <AdminHeader />
      <AdminNavigation />

      <main className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3 py-4">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1">
                <Input
                  placeholder="Поиск категорий..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-12"
                />
              </div>
              <Dialog open={isContainerDialogOpen} onOpenChange={setIsContainerDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="lg" onClick={() => handleOpenContainerDialog()} className="gap-2">
                    <Icon name="Plus" size={20} />
                    Добавить категорию
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>
                      {editingContainer ? 'Редактировать категорию' : 'Новая категория'}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    {/* Collapse/Expand Toggle */}
                    <div className="flex items-center gap-2 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                      <Checkbox
                        id="container-expanded"
                        checked={containerForm.expanded}
                        onCheckedChange={(checked: boolean) => {
                          setContainerForm({ ...containerForm, expanded: checked });
                        }}
                        className="h-4 w-4"
                      />
                      <label 
                        htmlFor="container-expanded"
                        className="text-sm font-medium text-purple-700 cursor-pointer select-none flex-1"
                      >
                        {containerForm.expanded ? 'Развернуто по умолчанию' : 'Свернуто по умолчанию'}
                      </label>
                      <span className="text-xs text-purple-600">
                        Начальное состояние контейнера
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <Label>Название категории *</Label>
                          <Input
                            value={containerForm.productName}
                            onChange={(e) => setContainerForm({ ...containerForm, productName: e.target.value })}
                            placeholder="Например: Установить розетку"
                          />
                        </div>
                        <div>
                          <Label>Описание *</Label>
                          <Textarea
                            value={containerForm.productDescription}
                            onChange={(e) => setContainerForm({ ...containerForm, productDescription: e.target.value })}
                            placeholder="Краткое описание категории"
                            rows={3}
                          />
                        </div>
                        <div>
                          <Label>Тип раздела *</Label>
                          <select
                            value={containerForm.sectionCategory}
                            onChange={(e) => setContainerForm({ ...containerForm, sectionCategory: e.target.value as 'services' | 'wiring' })}
                            className="w-full px-3 py-2 border rounded-md"
                          >
                            <option value="services">Быстрые услуги</option>
                            <option value="wiring">Электромонтаж</option>
                          </select>
                        </div>
                        <div>
                          <Label>Колонка отображения *</Label>
                          <select
                            value={containerForm.column}
                            onChange={(e) => setContainerForm({ ...containerForm, column: e.target.value as 'left' | 'right' })}
                            className="w-full px-3 py-2 border rounded-md"
                          >
                            <option value="left">Колонка слева</option>
                            <option value="right">Колонка справа</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <Label className="mb-3 block">Иконка и цвет</Label>
                        <IconColorPicker
                          selectedIcon={containerForm.icon}
                          selectedColor={containerForm.iconColor}
                          onIconChange={(icon) => setContainerForm({ ...containerForm, icon })}
                          onColorChange={(color) => setContainerForm({ ...containerForm, iconColor: color })}
                        />
                      </div>
                    </div>
                    <div className="flex gap-2 pt-4 border-t">
                      <Button onClick={handleSaveContainer} className="flex-1">
                        Сохранить
                      </Button>
                      <Button variant="outline" onClick={() => setIsContainerDialogOpen(false)} className="flex-1">
                        Отмена
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Tabs defaultValue="services">
              <div className="mb-4">
                <TabsList className="grid w-full max-w-md grid-cols-1 sm:grid-cols-2">
                  <TabsTrigger value="services">Быстрые услуги ({servicesContainers.length})</TabsTrigger>
                  <TabsTrigger value="wiring">Электромонтаж ({wiringContainers.length})</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="services" className="space-y-4 mt-4">
                {servicesContainers.map((container, index) => (
                  <ContainerCard
                    key={container.productId}
                    container={container}
                    onEditContainer={() => handleOpenContainerDialog(container)}
                    onDeleteContainer={() => handleDeleteContainer(container.productId)}
                    onAddOption={() => handleOpenOptionDialog(container.productId)}
                    onEditOption={(option) => handleOpenOptionDialog(container.productId, option)}
                    onDeleteOption={(optionId) => handleDeleteOption(container.productId, optionId)}
                    onMoveUp={index > 0 ? () => handleMoveContainer(container.productId, 'up') : undefined}
                    onMoveDown={index < servicesContainers.length - 1 ? () => handleMoveContainer(container.productId, 'down') : undefined}
                  />
                ))}
              </TabsContent>

              <TabsContent value="wiring" className="space-y-4 mt-4">
                {wiringContainers.map((container, index) => (
                  <ContainerCard
                    key={container.productId}
                    container={container}
                    onEditContainer={() => handleOpenContainerDialog(container)}
                    onDeleteContainer={() => handleDeleteContainer(container.productId)}
                    onAddOption={() => handleOpenOptionDialog(container.productId)}
                    onEditOption={(option) => handleOpenOptionDialog(container.productId, option)}
                    onDeleteOption={(optionId) => handleDeleteOption(container.productId, optionId)}
                    onMoveUp={index > 0 ? () => handleMoveContainer(container.productId, 'up') : undefined}
                    onMoveDown={index < wiringContainers.length - 1 ? () => handleMoveContainer(container.productId, 'down') : undefined}
                  />
                ))}
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </main>

      {/* Диалог для добавления/редактирования услуги */}
      <Dialog open={isOptionDialogOpen} onOpenChange={setIsOptionDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingOption ? 'Редактировать услугу' : 'Новая услуга'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Название услуги *</Label>
              <Input
                value={optionForm.name}
                onChange={(e) => setOptionForm({ ...optionForm, name: e.target.value })}
                placeholder="Например: Установить розетку"
              />
            </div>
            <div>
              <Label>Описание</Label>
              <Textarea
                value={optionForm.description}
                onChange={(e) => setOptionForm({ ...optionForm, description: e.target.value })}
                placeholder="Дополнительная информация об услуге"
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Цена * (₽)</Label>
                <Input
                  type="number"
                  value={optionForm.price}
                  onChange={(e) => setOptionForm({ ...optionForm, price: e.target.value })}
                  placeholder="1000"
                />
              </div>
              <div>
                <Label>Единица измерения</Label>
                <select
                  value={optionForm.unit}
                  onChange={(e) => setOptionForm({ ...optionForm, unit: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md h-10 bg-white text-sm"
                >
                  <option value="Ед.">Ед. (единица)</option>
                  <option value="шт">шт (штука)</option>
                  <option value="м">м (метр)</option>
                  <option value="м²">м² (квадратный метр)</option>
                  <option value="м³">м³ (кубический метр)</option>
                  <option value="п.м">п.м (погонный метр)</option>
                  <option value="час">час</option>
                  <option value="день">день</option>
                  <option value="кг">кг (килограмм)</option>
                  <option value="т">т (тонна)</option>
                  <option value="л">л (литр)</option>
                  <option value="компл.">компл. (комплект)</option>
                  <option value="услуга">услуга</option>
                  <option value="работа">работа</option>
                  <option value="точка">точка</option>
                </select>
              </div>
            </div>
            
            {/* Атрибуты */}
            <div className="space-y-3 border-t pt-4">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2">
                  <Icon name="Settings" size={16} />
                  Атрибуты услуги
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setOptionForm({
                      ...optionForm,
                      attributes: [...optionForm.attributes, { name: '', value: '', unit: '' }]
                    });
                  }}
                  className="gap-1 h-7 text-xs"
                >
                  <Icon name="Plus" size={12} />
                  Добавить атрибут
                </Button>
              </div>
              
              {optionForm.attributes.length > 0 && (
                <div className="space-y-2">
                  {optionForm.attributes.map((attr, index) => (
                    <div key={index} className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1 grid grid-cols-3 gap-2">
                        <Input
                          placeholder="Название"
                          value={attr.name}
                          onChange={(e) => {
                            const newAttributes = [...optionForm.attributes];
                            newAttributes[index].name = e.target.value;
                            setOptionForm({ ...optionForm, attributes: newAttributes });
                          }}
                          className="w-full px-3 py-2 border rounded-md h-10 bg-white text-sm"
                        />
                        <Input
                          placeholder="Значение"
                          value={attr.value}
                          onChange={(e) => {
                            const newAttributes = [...optionForm.attributes];
                            newAttributes[index].value = e.target.value;
                            setOptionForm({ ...optionForm, attributes: newAttributes });
                          }}
                          className="w-full px-3 py-2 border rounded-md h-10 bg-white text-sm"
                        />
                        <Input
                          placeholder="Ед. (опц.)"
                          value={attr.unit || ''}
                          onChange={(e) => {
                            const newAttributes = [...optionForm.attributes];
                            newAttributes[index].unit = e.target.value;
                            setOptionForm({ ...optionForm, attributes: newAttributes });
                          }}
                          className="w-full px-3 py-2 border rounded-md h-10 bg-white text-sm"
                        />
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setOptionForm({
                            ...optionForm,
                            attributes: optionForm.attributes.filter((_, i) => i !== index)
                          });
                        }}
                        className="text-red-600 hover:bg-red-50 h-9 w-9 p-0"
                      >
                        <Icon name="Trash2" size={14} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button onClick={handleSaveOption} className="flex-1">
                Сохранить
              </Button>
              <Button variant="outline" onClick={() => setIsOptionDialogOpen(false)} className="flex-1">
                Отмена
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <BottomNavigation />
    </div>
  );
}

interface ContainerCardProps {
  container: ServiceContainer;
  onEditContainer: () => void;
  onDeleteContainer: () => void;
  onAddOption: () => void;
  onEditOption: (option: ServiceOption) => void;
  onDeleteOption: (optionId: string) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

function ContainerCard({
  container,
  onEditContainer,
  onDeleteContainer,
  onAddOption,
  onEditOption,
  onDeleteOption,
  onMoveUp,
  onMoveDown
}: ContainerCardProps) {
  const [expanded, setExpanded] = useState(false);
  
  // Получаем цветовую схему
  const colorScheme = COLOR_SCHEMES.find(c => c.id === container.iconColor) || COLOR_SCHEMES[1];

  return (
    <Card className="p-5 hover:shadow-lg transition-shadow">
      <div 
        className="flex items-start justify-between mb-4 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorScheme.bg} flex items-center justify-center shadow-lg flex-shrink-0`}>
              <Icon name={container.icon || 'Package'} size={24} className={colorScheme.icon} />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg text-gray-800">{container.productName}</h3>
              <p className="text-sm text-muted-foreground">{container.productDescription}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-3">
            {/* Informational badges */}
            <span className="text-xs px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
              {container.sectionCategory === 'services' ? 'Быстрые услуги' : 'Электромонтаж'}
            </span>
            <span className="text-xs px-3 py-1 bg-gray-100 text-gray-700 rounded-full font-medium">
              {container.column === 'left' ? 'Слева' : 'Справа'}
            </span>
            <span className="text-xs px-3 py-1 bg-green-100 text-green-700 rounded-full font-medium flex items-center gap-1">
              <Icon name="ListChecks" size={14} />
              {container.options.length} услуг
            </span>
            <span className="text-xs px-3 py-1 bg-purple-100 text-purple-700 rounded-full font-medium">
              {container.expanded ? 'Развернуто' : 'Свернуто'}
            </span>
          </div>
        </div>
        <div className="flex gap-1 ml-3" onClick={(e) => e.stopPropagation()}>
          {onMoveUp && (
            <Button size="sm" variant="ghost" onClick={onMoveUp} className="h-8 w-8 p-0">
              <Icon name="ChevronUp" size={16} />
            </Button>
          )}
          {onMoveDown && (
            <Button size="sm" variant="ghost" onClick={onMoveDown} className="h-8 w-8 p-0">
              <Icon name="ChevronDown" size={16} />
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onEditContainer} className="h-6 w-6 p-0 hover:bg-blue-500 hover:text-white">
            <Icon name="Edit" size={16} />
          </Button>
          <Button size="sm" variant="outline" onClick={onDeleteContainer} className="h-8 w-8 p-0 text-red-600 hover:bg-red-50">
            <Icon name="Trash2" size={16} />
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3 mt-4 pt-4 border-t">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <Icon name="List" size={16} className="text-blue-600" />
              Услуги в категории:
            </h4>
            <Button size="sm" onClick={onAddOption} className="gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700">
              <Icon name="Plus" size={14} />
              Добавить услугу
            </Button>
          </div>
          {container.options.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-lg">
              <Icon name="PackageOpen" size={48} className="mx-auto mb-3 text-gray-300" />
              <p className="text-sm text-muted-foreground">Услуги ещё не добавлены</p>
              <p className="text-xs text-muted-foreground mt-1">Нажмите кнопку "Добавить услугу" чтобы создать первую</p>
            </div>
          ) : (
            <div className="space-y-2">
              {container.options.map(option => (
                <div key={option.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-white rounded-lg border border-gray-200 hover:border-blue-300 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Icon name="Zap" size={14} className="text-blue-600" />
                      <p className="font-medium text-sm">{option.name}</p>
                    </div>
                    {option.description && (
                      <p className="text-xs text-muted-foreground ml-5">{option.description}</p>
                    )}
                    {option.unit && (
                      <span className="text-xs text-blue-600 ml-5">Единица: {option.unit}</span>
                    )}
                    {/* Attributes display */}
                    {option.attributes && option.attributes.length > 0 && (
                      <div className="mt-3 ml-8 space-y-2 border-t pt-2">
                        <p className="text-xs font-semibold text-gray-600 flex items-center gap-1">
                          <Icon name="Settings" size={12} />
                          Атрибуты:
                        </p>
                        {option.attributes.map((attr: { name: string; value: string; unit?: string }, idx: number) => (
                          <div key={idx} className="flex items-center gap-2 text-xs">
                            <span className="text-gray-600">•</span>
                            <span className="font-medium text-gray-700">{attr.name}:</span>
                            <span className="text-gray-600">{attr.value}</span>
                            {attr.unit && <span className="text-gray-500">({attr.unit})</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-green-600 text-lg">{option.price} ₽</span>
                    <Button size="sm" variant="ghost" onClick={() => onEditOption(option)} className="h-6 w-6 p-0 hover:bg-blue-500 hover:text-white">
                      <Icon name="Edit" size={14} />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onDeleteOption(option.id)} className="text-red-600 hover:bg-red-50">
                      <Icon name="Trash2" size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
