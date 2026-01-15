import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Icon from '@/components/ui/icon';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';

const OrderHistory = () => {
  const navigate = useNavigate();
  const { orders } = useCart();
  const { user } = useAuth();

  // Фильтруем заказы пользователя
  const userOrders = user 
    ? orders.filter(order => 
        order.customerPhone === user.phone || 
        order.phone === user.phone
      )
    : [];

  const getStatusLabel = (status: string) => {
    const labels = {
      pending: 'Ожидает',
      confirmed: 'Подтверждён',
      'in-progress': 'В работе',
      completed: 'Завершён',
      cancelled: 'Отменён'
    };
    return labels[status as keyof typeof labels] || 'Неизвестен';
  };

  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'bg-yellow-500',
      confirmed: 'bg-blue-500',
      'in-progress': 'bg-orange-500',
      completed: 'bg-green-500',
      cancelled: 'bg-gray-500'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-500';
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card sticky top-0 z-50 shadow-sm">
        <div className="w-full px-4 py-4">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
              <Icon name="ArrowLeft" size={20} />
              Назад
            </Button>
            <h1 className="font-heading font-bold text-lg">История заявок</h1>
            <Button variant="ghost" onClick={() => navigate('/')} className="gap-2">
              <Icon name="Home" size={20} />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="max-w-3xl mx-auto space-y-4">
          {userOrders.length === 0 ? (
            <Card className="p-12 text-center bg-gradient-to-br from-blue-50 to-indigo-50">
              <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto">
                <Icon name="FileText" size={64} className="mx-auto mb-6 text-blue-400" />
                
                <h3 className="font-bold text-2xl mb-3 text-gray-800">История заявок пуста</h3>
                
                <div className="space-y-4 text-left bg-white p-6 rounded-xl shadow-sm mb-6">
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">1</div>
                    <div>
                      <p className="font-semibold text-gray-800 mb-1">Создайте заявку</p>
                      <p className="text-sm text-gray-600">Нажмите кнопку "Новая заявка" и выберите нужные услуги из каталога</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold">2</div>
                    <div>
                      <p className="font-semibold text-gray-800 mb-1">Укажите детали</p>
                      <p className="text-sm text-gray-600">Заполните адрес, дату и время визита электрика</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold">3</div>
                    <div>
                      <p className="font-semibold text-gray-800 mb-1">Отправьте заявку</p>
                      <p className="text-sm text-gray-600">После отправки ваша заявка попадёт в очередь и мастер свяжется с вами</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold">4</div>
                    <div>
                      <p className="font-semibold text-gray-800 mb-1">Отслеживайте статус</p>
                      <p className="text-sm text-gray-600">Все ваши заявки будут отображаться здесь с актуальным статусом выполнения</p>
                    </div>
                  </div>
                </div>
                
                <Button 
                  onClick={() => navigate('/products')} 
                  size="lg"
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 shadow-lg"
                >
                  <Icon name="Plus" size={20} className="mr-2" />
                  Создать первую заявку
                </Button>
                
                <p className="mt-4 text-sm text-gray-500">
                  Или позвоните нам по телефону{' '}
                  <a href="tel:+74012520725" className="text-blue-600 hover:underline font-semibold">
                    +7 (4012) 52-07-25
                  </a>
                </p>
              </div>
            </Card>
          ) : (
            userOrders.map(order => (
              <Card key={order.id} className="p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="font-bold text-lg">Заявка №{order.id.slice(0, 8)}</div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString('ru-RU', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                  <Badge className={`${getStatusColor(order.status)} text-white`}>
                    {getStatusLabel(order.status)}
                  </Badge>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="text-sm font-medium text-muted-foreground mb-1">Услуги:</div>
                    <div className="flex flex-wrap gap-1">
                      {order.items.slice(0, 3).map((item, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {item.name} {item.quantity > 1 ? `×${item.quantity}` : ''}
                        </Badge>
                      ))}
                      {order.items.length > 3 && (
                        <Badge variant="outline" className="text-xs text-gray-500">
                          +{order.items.length - 3} ещё
                        </Badge>
                      )}
                    </div>
                  </div>

                  {order.assignedToName && (
                    <div className="flex items-center gap-2 text-sm">
                      <Icon name="User" size={16} className="text-muted-foreground" />
                      <span className="text-muted-foreground">Мастер:</span>
                      <span className="font-medium">{order.assignedToName}</span>
                    </div>
                  )}

                  {order.address && (
                    <div className="flex items-center gap-2 text-sm">
                      <Icon name="MapPin" size={16} className="text-muted-foreground" />
                      <span className="text-gray-600">{order.address}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t">
                    <span className="font-bold text-xl text-primary">
                      {order.totalAmount?.toLocaleString() || 0} ₽
                    </span>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => navigate(`/order/${order.id}`)}
                    >
                      <Icon name="Eye" size={16} className="mr-2" />
                      Подробнее
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  );
};

export default OrderHistory;