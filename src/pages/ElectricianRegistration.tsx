import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IMaskInput } from 'react-imask';
import { Button } from '@/components/ui/button';
import Icon from '@/components/ui/icon';

const ElectricianRegistration = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    experience: '',
    specialization: '',
    city: '',
    certificate: '',
    portfolio: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Логика отправки формы
    console.log('Form submitted:', formData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="flex h-screen overflow-hidden">
      {/* Левая часть - Информация с фото */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        {/* Градиентный фон (fallback вместо отсутствующего изображения) */}
        <div 
          className="absolute inset-0"
          style={{ 
            background: 'linear-gradient(135deg, #1e40af 0%, #3b82f6 50%, #60a5fa 100%)'
          }}
        />
        {/* Градиент оверлей */}
        <div className="absolute inset-0 bg-gradient-to-br from-red-600/90 via-red-700/90 to-red-800/90" />
        
        <div className="relative z-10 text-white p-12 flex flex-col justify-between">
        {/* Декоративные элементы */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2"></div>
        
        <div className="relative z-10">
          <button 
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-white/80 hover:text-white transition-colors mb-12"
          >
            <Icon name="ArrowLeft" size={20} />
            <span>Вернуться на главную</span>
          </button>
          
          <h1 className="text-5xl font-bold mb-6 leading-tight">
            Станьте частью<br />команды ПРОФИ
          </h1>
          
          <p className="text-xl text-white/90 mb-12">
            Зарегистрируйтесь как профессиональный электрик и начните получать заказы уже сегодня
          </p>
          
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                <Icon name="CheckCircle" size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Стабильный поток заказов</h3>
                <p className="text-white/80">Получайте заказы от проверенных клиентов ежедневно</p>
              </div>
            </div>
            
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                <Icon name="TrendingUp" size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Увеличьте доход</h3>
                <p className="text-white/80">Работайте напрямую с клиентами без посредников</p>
              </div>
            </div>
            
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                <Icon name="Shield" size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Защита и поддержка</h3>
                <p className="text-white/80">Гарантированная оплата и техподдержка 24/7</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold">500+</div>
              <div className="text-white/70 text-sm">Активных мастеров</div>
            </div>
            <div className="w-px h-12 bg-white/20"></div>
            <div className="text-center">
              <div className="text-3xl font-bold">5000+</div>
              <div className="text-white/70 text-sm">Заказов в месяц</div>
            </div>
            <div className="w-px h-12 bg-white/20"></div>
            <div className="text-center">
              <div className="text-3xl font-bold">4.9</div>
              <div className="text-white/70 text-sm">Средний рейтинг</div>
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* Правая часть - Форма */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-lg py-8">
          {/* Кнопка назад - видна на всех устройствах */}
          <button 
            onClick={() => navigate('/')}
            className="flex lg:hidden items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors mb-8"
          >
            <Icon name="ArrowLeft" size={20} />
            <span>Назад</span>
          </button>

          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Регистрация электрика</h2>
            <p className="text-gray-600">Заполните форму, чтобы начать работать с нами</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ФИО <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                placeholder="Иванов Иван Иванович"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-red-600">*</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                placeholder="example@email.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Телефон <span className="text-red-600">*</span>
              </label>
              <IMaskInput
                mask="8 (000) 000-00-00"
                name="phone"
                value={formData.phone}
                onAccept={(value: string) => setFormData({ ...formData, phone: value })}
                placeholder="8 (___) ___-__-__"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Опыт работы (лет) <span className="text-red-600">*</span>
              </label>
              <select
                name="experience"
                value={formData.experience}
                onChange={handleChange}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
              >
                <option value="">Выберите опыт</option>
                <option value="1-3">1-3 года</option>
                <option value="3-5">3-5 лет</option>
                <option value="5-10">5-10 лет</option>
                <option value="10+">Более 10 лет</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Специализация
              </label>
              <input
                type="text"
                name="specialization"
                value={formData.specialization}
                onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                placeholder="Например: монтаж, ремонт, проектирование"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Город <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                placeholder="Калининград"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Наличие сертификатов
              </label>
              <textarea
                name="certificate"
                value={formData.certificate}
                onChange={handleChange}
                rows={2}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all resize-none"
                placeholder="Укажите ваши сертификаты и квалификации"
              />
            </div>

            <Button 
              type="submit"
              className="w-full h-11 bg-red-600 hover:bg-red-700 text-white font-semibold text-base rounded-lg shadow-lg hover:shadow-xl transition-all"
            >
              Отправить заявку
            </Button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-4">
            Уже зарегистрированы?{' '}
            <button 
              onClick={() => navigate('/admin-dashboard')}
              className="text-red-600 hover:text-red-700 font-medium underline"
            >
              Войти в личный кабинет
            </button>
          </p>
        </div>
      </div>
      </div>
    </div>
  );
};

export default ElectricianRegistration;
