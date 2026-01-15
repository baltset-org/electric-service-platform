import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Icon from '@/components/ui/icon';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/contexts/AuthContext';

export default function FeatureDev() {
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [error, setError] = useState('');

  // Проверяем, является ли пользователь суперадмином
  const isSuperAdmin = user?.phone === '89110721519' || !user;

  if (!isSuperAdmin && user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="p-6 max-w-md w-full">
          <div className="text-center space-y-4">
            <Icon name="Lock" size={48} className="mx-auto text-gray-400" />
            <h2 className="text-2xl font-bold text-gray-900">Доступ запрещён</h2>
            <p className="text-gray-600">
              Эта страница доступна только для суперадминистратора
            </p>
            <Button onClick={() => navigate('/')} className="w-full">
              Вернуться на главную
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const handleRoleSelect = async (role: UserRole) => {
    setError('');
    
    // Если пользователь не авторизован, сначала логиним
    if (!user) {
      const success = await login('89110721519', '2126');
      if (!success) {
        setError('Ошибка авторизации');
        return;
      }
    }

    // Обновляем роль пользователя
    const updatedUser = {
      ...user!,
      role: role
    };
    
    localStorage.setItem('user', JSON.stringify(updatedUser));
    window.location.reload(); // Перезагружаем для применения новой роли
  };

  const roles: Array<{ role: UserRole; name: string; description: string; icon: string; color: string }> = [
    {
      role: 'client',
      name: 'Клиент',
      description: 'Просмотр сайта как обычный пользователь',
      icon: 'User',
      color: 'blue'
    },
    {
      role: 'electrician',
      name: 'Исполнитель',
      description: 'Доступ к панели исполнителя и заказам',
      icon: 'Wrench',
      color: 'green'
    },
    {
      role: 'admin',
      name: 'Администратор',
      description: 'Полный доступ к админ-панели и управлению',
      icon: 'Shield',
      color: 'purple'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gray-900">Режим разработки</h1>
          <p className="text-gray-600">Выберите роль для тестирования функционала</p>
          {user && (
            <p className="text-sm text-gray-500">
              Текущий пользователь: {user.name} ({user.phone})
            </p>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {roles.map((roleInfo) => (
            <Card
              key={roleInfo.role}
              className="p-6 cursor-pointer hover:shadow-lg transition-all border-2"
              style={{
                borderColor: selectedRole === roleInfo.role 
                  ? (roleInfo.color === 'blue' ? '#3b82f6' : roleInfo.color === 'green' ? '#22c55e' : '#a855f7')
                  : '#e5e7eb',
                backgroundColor: selectedRole === roleInfo.role
                  ? (roleInfo.color === 'blue' ? '#eff6ff' : roleInfo.color === 'green' ? '#f0fdf4' : '#faf5ff')
                  : 'white',
              }}
              onClick={() => setSelectedRole(roleInfo.role)}
            >
              <div className="space-y-4">
                <div 
                  className="p-3 rounded-lg w-fit"
                  style={{
                    backgroundColor: roleInfo.color === 'blue' ? '#dbeafe' : roleInfo.color === 'green' ? '#dcfce7' : '#f3e8ff',
                  }}
                >
                  <Icon 
                    name={roleInfo.icon as any} 
                    className="h-8 w-8"
                    style={{
                      color: roleInfo.color === 'blue' ? '#2563eb' : roleInfo.color === 'green' ? '#16a34a' : '#9333ea',
                    }}
                  />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {roleInfo.name}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {roleInfo.description}
                  </p>
                </div>
                {selectedRole === roleInfo.role && (
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRoleSelect(roleInfo.role);
                    }}
                    className={`w-full bg-${roleInfo.color}-600 hover:bg-${roleInfo.color}-700 text-white`}
                  >
                    Войти как {roleInfo.name}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>

        {error && (
          <Card className="p-4 bg-red-50 border-red-200">
            <p className="text-sm text-red-600">{error}</p>
          </Card>
        )}

        <div className="text-center">
          <Button
            variant="outline"
            onClick={() => navigate('/')}
            className="text-gray-600"
          >
            Вернуться на главную
          </Button>
        </div>
      </div>
    </div>
  );
}

