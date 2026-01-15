import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import Icon from '@/components/ui/icon';
import { toast } from '@/hooks/use-toast';
import AdminHeader from '@/components/AdminHeader';
import AdminNavigation from '@/components/AdminNavigation';
import BottomNavigation from '@/components/BottomNavigation';
import { getAdminClient } from '@/lib/supabase';

interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'client' | 'executor' | 'admin';
  status: 'active' | 'blocked';
  ordersCount: number;
  rating?: number;
  joinDate: string;
}

const mockUsers: User[] = [
  {
    id: 1,
    name: 'Алексей Иванов',
    email: 'alexey@example.com',
    phone: '+7 (912) 345-67-89',
    role: 'executor',
    status: 'active',
    ordersCount: 156,
    rating: 4.9,
    joinDate: '15.01.2023'
  },
  {
    id: 2,
    name: 'Мария Петрова',
    email: 'maria@example.com',
    phone: '+7 (923) 456-78-90',
    role: 'client',
    status: 'active',
    ordersCount: 12,
    joinDate: '20.06.2023'
  },
  {
    id: 3,
    name: 'Дмитрий Смирнов',
    email: 'dmitry@example.com',
    phone: '+7 (934) 567-89-01',
    role: 'executor',
    status: 'active',
    ordersCount: 98,
    rating: 4.8,
    joinDate: '10.03.2023'
  },
  {
    id: 4,
    name: 'Анна Козлова',
    email: 'anna@example.com',
    phone: '+7 (945) 678-90-12',
    role: 'client',
    status: 'blocked',
    ordersCount: 3,
    joinDate: '05.09.2024'
  }
];

const AdminUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'client' | 'executor' | 'admin'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'blocked'>('all');
  const [isAddUserDialogOpen, setIsAddUserDialogOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'client' as 'client' | 'executor' | 'admin'
  });

  // Загрузка реальных пользователей из Supabase Auth
  useEffect(() => {
    const loadUsers = async () => {
      try {
        setLoading(true);
        const adminClient = getAdminClient();
        
        // Получаем всех пользователей из Supabase Auth
        const { data: authUsers, error: authError } = await adminClient.auth.admin.listUsers();
        
        if (authError) {
          console.error('Error loading users from Supabase Auth:', authError);
          toast({
            title: "Ошибка загрузки",
            description: "Не удалось загрузить пользователей из Supabase",
            variant: "destructive"
          });
          // Fallback на localStorage или mock данные
          const storedUsers = localStorage.getItem('admin_users');
          if (storedUsers) {
            try {
              const parsedUsers = JSON.parse(storedUsers);
              if (Array.isArray(parsedUsers) && parsedUsers.length > 0) {
                setUsers(parsedUsers);
                setLoading(false);
                return;
              }
            } catch (e) {
              console.warn('Failed to parse stored users:', e);
            }
          }
          setUsers(mockUsers);
          setLoading(false);
          return;
        }
        
        // Преобразуем пользователей из Supabase Auth в формат User
        const realUsers: User[] = (authUsers?.users || []).map((authUser, index) => {
          const userMetadata = authUser.user_metadata || {};
          const appMetadata = authUser.app_metadata || {};
          
          // Получаем роль из metadata или по умолчанию 'client'
          const role = (appMetadata.role || userMetadata.role || 'client') as 'client' | 'executor' | 'admin';
          
          // Получаем имя из metadata
          const name = userMetadata.full_name || 
                     userMetadata.name || 
                     `${userMetadata.first_name || ''} ${userMetadata.last_name || ''}`.trim() ||
                     authUser.email?.split('@')[0] || 
                     `Пользователь ${index + 1}`;
          
          // Получаем телефон из metadata или email
          const phone = userMetadata.phone || 
                       authUser.phone || 
                       userMetadata.telegram_phone ||
                       '+7 (___) ___-__-__';
          
          // Получаем email
          const email = authUser.email || userMetadata.email || '';
          
          // Определяем статус (активен если не заблокирован)
          // В Supabase Auth пользователь заблокирован если есть banned_until или email_confirmed_at отсутствует
          const status = (authUser as any).banned_until || !authUser.email_confirmed_at ? 'blocked' : 'active';
          
          // Дата регистрации
          const joinDate = authUser.created_at 
            ? new Date(authUser.created_at).toLocaleDateString('ru-RU')
            : new Date().toLocaleDateString('ru-RU');
          
          return {
            id: parseInt(authUser.id.replace(/-/g, '').substring(0, 10), 16) || index + 1, // Генерируем числовой ID из UUID
            name,
            email,
            phone,
            role,
            status,
            ordersCount: 0, // TODO: Подсчитать из таблицы orders
            rating: role === 'executor' ? 4.5 + Math.random() * 0.5 : undefined, // TODO: Получить реальный рейтинг
            joinDate
          };
        });
        
        if (realUsers.length > 0) {
          setUsers(realUsers);
          // Сохраняем в localStorage для быстрого доступа
          localStorage.setItem('admin_users', JSON.stringify(realUsers));
        } else {
          // Если нет пользователей, используем mock данные
          setUsers(mockUsers);
        }
      } catch (error) {
        console.error('Error loading users:', error);
        toast({
          title: "Ошибка загрузки",
          description: "Не удалось загрузить пользователей",
          variant: "destructive"
        });
        // Fallback на mock данные
        setUsers(mockUsers);
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, []);

  const handleToggleStatus = (userId: number) => {
    const updatedUsers = users.map(user => 
      user.id === userId 
        ? { ...user, status: user.status === 'active' ? 'blocked' : 'active' as 'active' | 'blocked' }
        : user
    );
    setUsers(updatedUsers);
    // Сохраняем в localStorage
    localStorage.setItem('admin_users', JSON.stringify(updatedUsers));
    toast({
      title: "Статус изменен",
      description: "Статус пользователя обновлен"
    });
  };

  const handleChangeRole = (userId: number, newRole: 'client' | 'executor' | 'admin') => {
    const updatedUsers = users.map(user => 
      user.id === userId ? { ...user, role: newRole } : user
    );
    setUsers(updatedUsers);
    // Сохраняем в localStorage
    localStorage.setItem('admin_users', JSON.stringify(updatedUsers));
    toast({
      title: "Роль изменена",
      description: "Роль пользователя обновлена"
    });
  };

  const handleAddUser = () => {
    if (!newUser.name || !newUser.email || !newUser.phone) {
      toast({
        title: "Ошибка",
        description: "Заполните все поля",
        variant: "destructive"
      });
      return;
    }

    const user: User = {
      id: Math.max(...users.map(u => u.id), 0) + 1,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      role: newUser.role,
      status: 'active',
      ordersCount: 0,
      joinDate: new Date().toLocaleDateString('ru-RU')
    };

    const updatedUsers = [...users, user];
    setUsers(updatedUsers);
    // Сохраняем в localStorage
    localStorage.setItem('admin_users', JSON.stringify(updatedUsers));
    setNewUser({ name: '', email: '', phone: '', role: 'client' });
    setIsAddUserDialogOpen(false);
    
    toast({
      title: "Пользователь добавлен",
      description: `${user.name} успешно добавлен в систему`
    });
  };

  const getRoleName = (role: string) => {
    const roles = {
      client: 'Клиент',
      executor: 'Исполнитель',
      admin: 'Администратор'
    };
    return roles[role as keyof typeof roles] || role;
  };

  const getRoleColor = (role: string) => {
    const colors = {
      client: 'secondary',
      executor: 'default',
      admin: 'destructive'
    };
    return colors[role as keyof typeof colors] as any || 'secondary';
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.phone.includes(searchQuery);
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-32">
        <AdminHeader />
        <AdminNavigation />
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3 py-4">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent mb-4"></div>
              <p className="text-gray-600">Загрузка пользователей...</p>
            </div>
          </div>
        </div>
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-32">
      <AdminHeader />
      <AdminNavigation />

      <main className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3 py-4">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="mb-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Input
                placeholder="Поиск по имени, email или телефону..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 flex-1"
              />
              <Dialog open={isAddUserDialogOpen} onOpenChange={setIsAddUserDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="h-10">
                    <Icon name="Plus" className="mr-2" size={16} />
                    Добавить пользователя
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Добавить нового пользователя</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <div>
                      <Label htmlFor="name">Имя</Label>
                      <Input
                        id="name"
                        placeholder="Введите имя"
                        value={newUser.name}
                        onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Введите email"
                        value={newUser.email}
                        onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Телефон</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+7 (XXX) XXX-XX-XX"
                        value={newUser.phone}
                        onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="role">Роль</Label>
                      <Select
                        value={newUser.role}
                        onValueChange={(value: 'client' | 'executor' | 'admin') => 
                          setNewUser({ ...newUser, role: value })
                        }
                      >
                        <SelectTrigger id="role">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="client">Клиент</SelectItem>
                          <SelectItem value="executor">Исполнитель</SelectItem>
                          <SelectItem value="admin">Администратор</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex gap-2 pt-4">
                      <Button onClick={handleAddUser} className="flex-1">
                        Добавить
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setIsAddUserDialogOpen(false)}
                        className="flex-1"
                      >
                        Отмена
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            <div className="mb-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Select value={roleFilter} onValueChange={(v: any) => setRoleFilter(v)}>
                <SelectTrigger className="h-10 w-full sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все роли</SelectItem>
                  <SelectItem value="client">Клиенты</SelectItem>
                  <SelectItem value="executor">Исполнители</SelectItem>
                  <SelectItem value="admin">Администраторы</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
                <SelectTrigger className="h-10 w-full sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все статусы</SelectItem>
                  <SelectItem value="active">Активные</SelectItem>
                  <SelectItem value="blocked">Заблокированные</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              {filteredUsers.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Icon name="Users" size={64} className="mx-auto mb-4 opacity-30" />
                  <p>Пользователи не найдены</p>
                </div>
              ) : (
                filteredUsers.map((user) => (
                  <Card key={user.id} className="p-5 hover:shadow-md transition-shadow">
                    <div className="flex items-start gap-4">
                      {/* Avatar */}
                      <div className="flex-shrink-0">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xl font-bold shadow-md">
                          {user.name.split(' ').map(n => n[0]).join('')}
                        </div>
                      </div>

                      {/* Main Content */}
                      <div className="flex-1 min-w-0">
                        {/* Header: Name & Status */}
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div>
                            <h3 className="font-bold text-lg text-gray-900 mb-1">{user.name}</h3>
                            <div className="flex items-center gap-2">
                              <Badge variant={getRoleColor(user.role)} className="text-xs">
                                {getRoleName(user.role)}
                              </Badge>
                              <Badge 
                                variant={user.status === 'active' ? 'default' : 'destructive'}
                                className="text-xs"
                              >
                                <Icon 
                                  name={user.status === 'active' ? 'CheckCircle2' : 'Ban'} 
                                  size={12} 
                                  className="mr-1" 
                                />
                                {user.status === 'active' ? 'Активен' : 'Заблокирован'}
                              </Badge>
                            </div>
                          </div>
                          
                          {/* Stats */}
                          <div className="text-right space-y-1">
                            <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-700">
                              <Icon name="ShoppingBag" size={14} className="text-blue-600" />
                              <span>{user.ordersCount}</span>
                            </div>
                            {user.rating && (
                              <div className="flex items-center gap-1 text-sm font-semibold">
                                <Icon name="Star" size={14} className="text-yellow-500 fill-yellow-500" />
                                <span className="text-gray-900">{user.rating}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Contact Info Grid */}
                        <div className="grid grid-cols-1 gap-2 mb-4 bg-gray-50 rounded-lg p-3">
                          <div className="flex items-center gap-2 text-sm">
                            <Icon name="Mail" size={14} className="text-gray-500 flex-shrink-0" />
                            <span className="text-gray-700 truncate" title={user.email}>{user.email}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Icon name="Phone" size={14} className="text-gray-500 flex-shrink-0" />
                            <span className="text-gray-700">{user.phone}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Icon name="Calendar" size={14} className="text-gray-500 flex-shrink-0" />
                            <span className="text-gray-500">Регистрация: {user.joinDate}</span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap gap-2 border-t pt-3">
                          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                            <Icon name="UserCog" size={16} className="text-gray-500" />
                            <Select 
                              value={user.role} 
                              onValueChange={(v: any) => handleChangeRole(user.id, v)}
                            >
                              <SelectTrigger className="h-9 flex-1">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="client">
                                  <div className="flex items-center gap-2">
                                    <Icon name="User" size={14} />
                                    Клиент
                                  </div>
                                </SelectItem>
                                <SelectItem value="executor">
                                  <div className="flex items-center gap-2">
                                    <Icon name="Wrench" size={14} />
                                    Исполнитель
                                  </div>
                                </SelectItem>
                                <SelectItem value="admin">
                                  <div className="flex items-center gap-2">
                                    <Icon name="Shield" size={14} />
                                    Администратор
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <Button 
                            size="sm" 
                            variant={user.status === 'active' ? 'outline' : 'default'}
                            onClick={() => handleToggleStatus(user.id)}
                            className={user.status === 'active' ? 'text-red-600 hover:bg-red-50 border-red-200' : 'bg-green-600 hover:bg-green-700'}
                          >
                            <Icon name={user.status === 'active' ? 'Ban' : 'CheckCircle2'} size={16} className="mr-2" />
                            {user.status === 'active' ? 'Заблокировать' : 'Разблокировать'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </Card>
        </div>
      </main>

      <BottomNavigation />
    </div>
  );
};

export default AdminUsers;
