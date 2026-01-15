import { useState } from 'react';
import PageHeader from '@/components/PageHeader';
import BottomNavigation from '@/components/BottomNavigation';
import OrderReceipt from '@/components/OrderReceipt';
import { Button } from '@/components/ui/button';
import Icon from '@/components/ui/icon';
import { useAuth } from '@/contexts/AuthContext';

const OrderDemo = () => {
  const { user, updateUser } = useAuth();
  const [selectedRole, setSelectedRole] = useState<'client' | 'electrician' | 'admin'>(
    user?.role || 'client'
  );

  // Sample order data based on MVP plan
  const sampleOrders = [
    {
      id: 'ORD-000001',
      items: [
        { name: 'Установить светильник', quantity: 3 },
        { name: 'Вызов мастера на осмотр', quantity: 1 },
        { name: 'Монтаж кабеля (15м)', quantity: 1 },
        { name: 'Демонтаж светильника', quantity: 2 },
        { name: 'Сборка люстры', quantity: 1 }
      ],
      status: 'new' as const,
      totalAmount: 3000,
      date: new Date('2024-12-26')
    },
    {
      id: 'ORD-000002',
      items: [
        { name: 'Установка розетки двойной', quantity: 4 },
        { name: 'Прокладка кабеля под плинтус', quantity: 1 }
      ],
      status: 'confirmed' as const,
      totalAmount: 2500,
      date: new Date('2024-12-25')
    },
    {
      id: 'ORD-000003',
      items: [
        { name: 'Ремонт щитка', quantity: 1 },
        { name: 'Замена автоматов', quantity: 3 }
      ],
      status: 'in_progress' as const,
      totalAmount: 4200,
      date: new Date('2024-12-24')
    },
    {
      id: 'ORD-000004',
      items: [
        { name: 'Установка выключателя одноклавишного', quantity: 2 }
      ],
      status: 'completed' as const,
      totalAmount: 1200,
      date: new Date('2024-12-20')
    }
  ];

  const handleRoleSwitch = (role: 'client' | 'electrician' | 'admin') => {
    setSelectedRole(role);
    // Simulate role switch for demo
    if (user) {
      updateUser({ role });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50">
      <PageHeader />
      
      <div className="px-4 pt-6 pb-24 max-w-4xl mx-auto">
        {/* Title */}
        <div className="mb-6">
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <Icon name="ArrowLeft" size={20} />
            <span className="text-sm font-medium">Назад</span>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Демо: Воронка заказов</h1>
        </div>
        {/* Role Selector */}
        <div className="mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm border-2 border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">
              Выберите роль для демонстрации
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <Button
                onClick={() => handleRoleSwitch('client')}
                variant={selectedRole === 'client' ? 'default' : 'outline'}
                className={`${
                  selectedRole === 'client'
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'border-2'
                }`}
              >
                <Icon name="User" size={16} className="mr-2" />
                Клиент
              </Button>
              <Button
                onClick={() => handleRoleSwitch('electrician')}
                variant={selectedRole === 'electrician' ? 'default' : 'outline'}
                className={`${
                  selectedRole === 'electrician'
                    ? 'bg-orange-600 hover:bg-orange-700 text-white'
                    : 'border-2'
                }`}
              >
                <Icon name="Wrench" size={16} className="mr-2" />
                Мастер
              </Button>
              <Button
                onClick={() => handleRoleSwitch('admin')}
                variant={selectedRole === 'admin' ? 'default' : 'outline'}
                className={`${
                  selectedRole === 'admin'
                    ? 'bg-purple-600 hover:bg-purple-700 text-white'
                    : 'border-2'
                }`}
              >
                <Icon name="Shield" size={16} className="mr-2" />
                Админ
              </Button>
            </div>
          </div>
        </div>

        {/* Info Card */}
        <div className="mb-6 bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <Icon name="Info" size={20} className="text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-900">
              <p className="font-semibold mb-1">Как работает воронка:</p>
              <ul className="space-y-1 text-blue-800">
                <li><span className="font-medium">Клиент:</span> видит статус заявки и следующее действие</li>
                <li><span className="font-medium">Мастер:</span> может принимать, выполнять и завершать заказы</li>
                <li><span className="font-medium">Админ:</span> видит все заказы в системе</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Orders Grid */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-gray-900">
            Заказы ({selectedRole === 'client' ? 'Мои' : selectedRole === 'electrician' ? 'Назначенные' : 'Все'})
          </h2>
          
          {sampleOrders.map((order) => (
            <div key={order.id}>
              <OrderReceipt
                items={order.items}
                orderId={order.id}
                orderDate={order.date}
                status={order.status}
                totalAmount={order.totalAmount}
                compact={false}
                onViewDetails={() => console.log('View details:', order.id)}
                onAddItems={() => console.log('Add items to:', order.id)}
              />
            </div>
          ))}
        </div>

        {/* Workflow Diagram */}
        <div className="mt-8 bg-white rounded-xl p-6 shadow-sm border-2 border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Схема работы системы</h3>
          
          <div className="space-y-3">
            {/* New Order */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="Clock" size={16} className="text-blue-600" />
              </div>
              <div className="flex-1">
                <div className="font-semibold text-sm text-gray-900">Новая заявка</div>
                <div className="text-xs text-gray-600">
                  Клиент создал → Мастер получил уведомление
                </div>
              </div>
            </div>

            <div className="ml-4 border-l-2 border-dashed border-gray-300 h-4"></div>

            {/* Confirmed */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="CheckCircle2" size={16} className="text-green-600" />
              </div>
              <div className="flex-1">
                <div className="font-semibold text-sm text-gray-900">Подтверждена</div>
                <div className="text-xs text-gray-600">
                  Мастер принял → Согласована дата и время
                </div>
              </div>
            </div>

            <div className="ml-4 border-l-2 border-dashed border-gray-300 h-4"></div>

            {/* In Progress */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="Wrench" size={16} className="text-orange-600" />
              </div>
              <div className="flex-1">
                <div className="font-semibold text-sm text-gray-900">В работе</div>
                <div className="text-xs text-gray-600">
                  Мастер на объекте → Выполняет услуги
                </div>
              </div>
            </div>

            <div className="ml-4 border-l-2 border-dashed border-gray-300 h-4"></div>

            {/* Completed */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="CheckCircle" size={16} className="text-emerald-600" />
              </div>
              <div className="flex-1">
                <div className="font-semibold text-sm text-gray-900">Завершена</div>
                <div className="text-xs text-gray-600">
                  Работа выполнена → Клиент оставляет отзыв
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Integration with Google Sheets info */}
        <div className="mt-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border-2 border-green-200">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <Icon name="Database" size={24} className="text-white" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-2">Интеграция с Google Sheets</h4>
              <p className="text-sm text-gray-700 mb-3">
                Все заказы автоматически записываются в Google Sheets согласно плану MVP:
              </p>
              <ul className="space-y-1 text-xs text-gray-600">
                <li className="flex items-start gap-2">
                  <Icon name="Check" size={12} className="text-green-600 mt-0.5" />
                  <span>Лист "Заявки" - вся информация о заказах</span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="Check" size={12} className="text-green-600 mt-0.5" />
                  <span>Лист "Клиенты" - автоматическое создание/обновление</span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="Check" size={12} className="text-green-600 mt-0.5" />
                  <span>Лист "Финансы" - расчёт прибыли с учётом комиссии</span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="Check" size={12} className="text-green-600 mt-0.5" />
                  <span>Уведомления в Telegram при новой заявке</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <BottomNavigation />
    </div>
  );
};

export default OrderDemo;
