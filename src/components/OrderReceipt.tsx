import { useAuth } from '@/contexts/AuthContext';
import Icon from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

interface OrderItem {
  name: string;
  quantity: number;
  price?: number;
}

interface OrderReceiptProps {
  items: OrderItem[];
  orderId?: string;
  orderDate?: Date;
  status?: 'new' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  totalAmount?: number;
  onViewDetails?: () => void;
  onAddItems?: () => void;
  onEditItem?: (index: number) => void;
  onDeleteItem?: (index: number) => void;
  onClearAll?: () => void;
  compact?: boolean;
}

const OrderReceipt = ({
  items,
  orderId,
  orderDate = new Date(),
  status = 'new',
  totalAmount,
  onViewDetails,
  onAddItems,
  onEditItem,
  onDeleteItem,
  onClearAll,
  compact = false
}: OrderReceiptProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isClient = !user || user.role === 'client';
  const isMaster = user?.role === 'electrician';
  const isAdmin = user?.role === 'admin';

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const calculatedTotal = items.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0);
  const displayTotal = totalAmount !== undefined ? totalAmount : calculatedTotal;

  // Status configuration
  const statusConfig = {
    new: {
      icon: 'Clock',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-100',
      label: 'Новая заявка',
      clientAction: 'Ожидает подтверждения',
      masterAction: 'Требует принятия'
    },
    confirmed: {
      icon: 'CheckCircle2',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-100',
      label: 'Подтверждена',
      clientAction: 'Ожидаем мастера',
      masterAction: 'Подготовить материалы'
    },
    in_progress: {
      icon: 'Wrench',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-100',
      label: 'В работе',
      clientAction: 'Мастер выполняет работу',
      masterAction: 'Завершить и закрыть'
    },
    completed: {
      icon: 'CheckCircle',
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-100',
      label: 'Завершена',
      clientAction: 'Оставить отзыв',
      masterAction: 'Получить оплату'
    },
    cancelled: {
      icon: 'XCircle',
      color: 'text-gray-600',
      bgColor: 'bg-gray-50',
      borderColor: 'border-gray-200',
      label: 'Отменена',
      clientAction: '',
      masterAction: ''
    }
  };

  const currentStatus = statusConfig[status];

  return (
    <div className={`bg-white rounded-xl border-2 ${currentStatus.borderColor} shadow-sm overflow-hidden`}>
      {/* Receipt Header - Чек как в магазине */}
      <div className={`${items.length === 0 ? 'bg-white' : currentStatus.bgColor} px-4 md:px-6 lg:px-8 py-3 md:py-4 lg:py-5 border-b border-dashed ${currentStatus.borderColor}`}>
        <div className="flex items-center justify-between">
          {items.length === 0 ? (
            <button
              onClick={() => navigate('/products')}
              className="flex items-center gap-2 md:gap-3 lg:gap-4 hover:opacity-80 transition-opacity"
            >
              <Icon name="Plus" size={16} className="text-green-600 md:!w-6 md:!h-6 lg:!w-7 lg:!h-7" />
              <span className="text-sm md:text-base lg:text-lg font-bold text-green-600 uppercase tracking-wide">
                Добавить услуги
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-2 md:gap-3 lg:gap-4">
              <input
                type="datetime-local"
                defaultValue={orderDate.toISOString().slice(0, 16)}
                className="text-sm md:text-base lg:text-lg font-bold text-blue-600 bg-transparent border-2 border-blue-200 rounded-lg px-3 py-1 md:px-4 md:py-2 lg:px-5 lg:py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          )}
          {orderId && (
            <span className="text-xs md:text-sm lg:text-base text-gray-500 font-mono">#{orderId}</span>
          )}
        </div>
      </div>

      {/* Receipt Body */}
      <div className={`${items.length === 0 ? 'bg-white' : ''} p-6 md:p-8 space-y-6`}>
        {/* Header with Actions */}
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-700 text-base md:text-xl lg:text-2xl">Задачи</h3>
          <div className="flex items-center gap-2">
            {onClearAll && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearAll}
                className="text-gray-500 hover:text-red-600 hover:bg-red-50"
                title="Очистить всё"
              >
                <Icon name="Trash2" size={18} className="md:!w-6 md:!h-6 lg:!w-7 lg:!h-7" />
              </Button>
            )}
            {(onEditItem || onDeleteItem) && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs md:text-sm lg:text-base"
              >
                <Icon name="SquarePen" size={14} className="mr-1 md:!w-5 md:!h-5 lg:!w-6 lg:!h-6" />
                Редактировать
              </Button>
            )}
          </div>
        </div>

        {/* Date subheader */}
        <div className="text-center pb-4 md:pb-6 lg:pb-8 mb-4 md:mb-6 lg:mb-8 border-b-2 border-gray-200">
          <h3 className="text-lg md:text-2xl lg:text-3xl font-bold text-gray-900 mb-1 md:mb-2 lg:mb-3">Состав заявки</h3>
          <div className="text-xs md:text-base lg:text-lg text-gray-500">
            {orderDate.toLocaleDateString('ru-RU', { 
              day: '2-digit', 
              month: 'long', 
              year: 'numeric' 
            })} г.
          </div>
        </div>

        {/* Items List */}
        {items.slice(0, compact ? 3 : items.length).map((item, index) => (
          <div key={index} className="border-b-2 border-gray-200 pb-4 md:pb-6 lg:pb-8">
            <div className="flex items-start justify-between gap-3 md:gap-6 lg:gap-8">
              <div className="flex-1">
                <div className="flex items-center gap-2 md:gap-3 lg:gap-4">
                  <span className="text-sm md:text-lg lg:text-xl font-bold text-gray-400">#{index + 1}</span>
                  <h4 className="font-semibold text-sm md:text-lg lg:text-xl">{item.name}</h4>
                </div>
                <div className="mt-1 md:mt-2 lg:mt-3">
                  <p className="text-xs md:text-base lg:text-lg text-gray-600"></p>
                </div>
              </div>
              <div className="text-right">
                {item.price !== undefined && (
                  <div className="font-bold text-primary text-base md:text-xl lg:text-2xl">
                    {(item.price * item.quantity).toLocaleString('ru-RU')}&nbsp;₽
                  </div>
                )}
                <div className="text-xs md:text-base lg:text-lg text-gray-500 mt-0.5 md:mt-1 lg:mt-2">
                  {item.quantity} шт
                </div>
                {onEditItem && onDeleteItem && (
                  <div className="flex items-center gap-1 md:gap-2 lg:gap-3 mt-2 md:mt-3 lg:mt-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEditItem(index)}
                      className="h-7 w-7 md:h-9 md:w-9 lg:h-11 lg:w-11 p-0 hover:bg-blue-50"
                      title="Редактировать"
                    >
                      <Icon name="Edit" size={14} className="text-blue-600 md:!w-5 md:!h-5 lg:!w-6 lg:!h-6" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDeleteItem(index)}
                      className="h-7 w-7 md:h-9 md:w-9 lg:h-11 lg:w-11 p-0 hover:bg-red-50"
                      title="Удалить"
                    >
                      <Icon name="Trash2" size={14} className="text-red-600 md:!w-5 md:!h-5 lg:!w-6 lg:!h-6" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        
        {compact && items.length > 3 && (
          <button
            onClick={onViewDetails}
            className="w-full text-sm md:text-base lg:text-lg text-blue-600 hover:text-blue-700 py-2 md:py-3 lg:py-4 flex items-center justify-center gap-1 md:gap-2 lg:gap-3 mt-2 md:mt-3 lg:mt-4 rounded-lg hover:bg-blue-50 transition-colors"
          >
            <span>ещё {items.length - 3} позиц{items.length - 3 === 1 ? 'ия' : items.length - 3 < 5 ? 'ии' : 'ий'}</span>
            <Icon name="ChevronDown" size={14} className="md:!w-5 md:!h-5 lg:!w-6 lg:!h-6" />
          </button>
        )}

        {/* Summary Section */}
        <div className="space-y-2 md:space-y-3 lg:space-y-4 pt-2 md:pt-4 lg:pt-6">
          <div className="flex justify-between text-sm md:text-lg lg:text-xl">
            <span className="text-gray-600">Работы без учёта кабеля:</span>
            <span className="font-semibold">{displayTotal > 0 ? displayTotal.toLocaleString('ru-RU') : calculatedTotal.toLocaleString('ru-RU')}&nbsp;₽</span>
          </div>
          <div className="border-t-2 border-dashed border-gray-300 pt-3 md:pt-4 lg:pt-6 mt-3 md:mt-4 lg:mt-6">
            <div className="flex justify-between items-center">
              <span className="text-lg md:text-2xl lg:text-3xl font-bold text-gray-800">ИТОГО</span>
              <span className="text-2xl md:text-4xl lg:text-5xl font-bold text-primary">
                {(displayTotal > 0 ? displayTotal : calculatedTotal).toLocaleString('ru-RU')}&nbsp;₽
              </span>
            </div>
          </div>
        </div>

        {/* Role-specific action indicator */}
        <div className={`mt-4 md:mt-6 lg:mt-8 ${currentStatus.bgColor} rounded-lg p-3 md:p-4 lg:p-6 border-2 ${currentStatus.borderColor}`}>
          <div className="flex items-start gap-2 md:gap-3 lg:gap-4">
            <Icon 
              name={isClient ? 'User' : isMaster ? 'Wrench' : 'Shield'} 
              size={16} 
              className={`${currentStatus.color} mt-0.5 flex-shrink-0 md:!w-6 md:!h-6 lg:!w-8 lg:!h-8`}
            />
            <div className="flex-1 min-w-0">
              <div className="text-xs md:text-sm lg:text-base text-gray-500 mb-1 lg:mb-2">
                {isClient ? 'Для вас:' : isMaster ? 'Ваша задача:' : 'Статус:'}
              </div>
              <div className={`text-sm md:text-lg lg:text-xl font-medium ${currentStatus.color}`}>
                {isClient ? currentStatus.clientAction : isMaster ? currentStatus.masterAction : currentStatus.label}
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons - Different for each role */}
        <div className="mt-4 md:mt-6 lg:mt-8 space-y-2 md:space-y-3 lg:space-y-4">
          {isClient && status === 'new' && (
            <Button
              onClick={onViewDetails}
              className="w-full h-10 md:h-12 lg:h-14 text-sm md:text-base lg:text-lg bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
            >
              Посмотреть детали заявки
              <Icon name="ArrowRight" size={16} className="ml-2 md:!w-5 md:!h-5 lg:!w-6 lg:!h-6" />
            </Button>
          )}

          {isClient && status === 'completed' && (
            <Button
              onClick={() => navigate('/reviews/new')}
              className="w-full h-10 md:h-12 lg:h-14 text-sm md:text-base lg:text-lg bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white"
            >
              <Icon name="Star" size={16} className="mr-2 md:!w-5 md:!h-5 lg:!w-6 lg:!h-6" />
              Оставить отзыв
            </Button>
          )}

          {isMaster && status === 'new' && (
            <div className="flex gap-2 md:gap-3 lg:gap-4">
              <Button
                onClick={() => {/* Accept order */}}
                className="flex-1 h-10 md:h-12 lg:h-14 text-sm md:text-base lg:text-lg bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
              >
                <Icon name="Check" size={16} className="mr-2 md:!w-5 md:!h-5 lg:!w-6 lg:!h-6" />
                Принять
              </Button>
              <Button
                onClick={() => {/* Reject order */}}
                variant="outline"
                className="px-4 md:px-6 lg:px-8 h-10 md:h-12 lg:h-14 border-2 border-red-200 text-red-600 hover:bg-red-50"
              >
                <Icon name="X" size={16} className="md:!w-5 md:!h-5 lg:!w-6 lg:!h-6" />
              </Button>
            </div>
          )}

          {isMaster && status === 'in_progress' && (
            <Button
              onClick={() => {/* Complete order */}}
              className="w-full h-10 md:h-12 lg:h-14 text-sm md:text-base lg:text-lg bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
            >
              <Icon name="CheckCircle" size={16} className="mr-2 md:!w-5 md:!h-5 lg:!w-6 lg:!h-6" />
              Завершить работу
            </Button>
          )}

          {onAddItems && (
            <Button
              onClick={onAddItems}
              variant="outline"
              className="w-full h-10 md:h-12 lg:h-14 text-sm md:text-base lg:text-lg border-2 border-gray-200 hover:bg-gray-50"
            >
              <Icon name="Plus" size={16} className="mr-2 md:!w-5 md:!h-5 lg:!w-6 lg:!h-6" />
              Добавить услуги
            </Button>
          )}
        </div>
      </div>

      {/* Receipt Footer - Barcode style decoration */}
      <div className="px-4 md:px-6 lg:px-8 py-2 md:py-3 lg:py-4 bg-gray-50 border-t border-dashed border-gray-200">
        <div className="flex items-center justify-center gap-1 md:gap-1.5 lg:gap-2">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="w-0.5 bg-gray-400"
              style={{ height: `${Math.random() * 12 + 8}px` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default OrderReceipt;
