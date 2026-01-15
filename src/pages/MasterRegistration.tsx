import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import PageHeader from '@/components/PageHeader';
import PageNavigation from '@/components/PageNavigation';
import { IMaskInput } from 'react-imask';

export default function MasterRegistration() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    experience: '',
    specialization: [] as string[],
    hasTools: false,
    hasCar: false,
    telegram: '',
    passportPhoto: null as File | null,
    agreementAccepted: false
  });

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const specializations = [
    { id: 'wiring', name: 'Прокладка проводки', icon: 'Zap' },
    { id: 'outlets', name: 'Розетки и выключатели', icon: 'Power' },
    { id: 'lighting', name: 'Установка светильников', icon: 'Lightbulb' },
    { id: 'panels', name: 'Электрощиты и счётчики', icon: 'Activity' },
    { id: 'repair', name: 'Ремонт и диагностика', icon: 'Wrench' },
  ];

  const toggleSpecialization = (id: string) => {
    setFormData(prev => ({
      ...prev,
      specialization: prev.specialization.includes(id)
        ? prev.specialization.filter(s => s !== id)
        : [...prev.specialization, id]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // 1. Отправка на backend API (основное)
      const API_BASE = import.meta.env.VITE_API_URL || '/api';
      const response = await fetch(`${API_BASE}/v1/job-applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: formData.fullName,
          phone: formData.phone,
          experience_years: parseInt(formData.experience) || 0,
          specialization: formData.specialization.join(', '),
          has_tools: formData.hasTools,
          has_transport: formData.hasCar,
          status: 'new'
        })
      });

      if (response.ok) {
        // 2. Дублирование на email
        const emailBody = `
Новая заявка ПРОФИ:

ФИО: ${formData.fullName}
Телефон: ${formData.phone}
Опыт: ${formData.experience} лет
Специализация: ${formData.specialization.map(id => specializations.find(s => s.id === id)?.name).join(', ')}
Свой инструмент: ${formData.hasTools ? 'Да' : 'Нет'}
Транспорт: ${formData.hasCar ? 'Да' : 'Нет'}
        `.trim();

        const mailtoLink = `mailto:electro.me@yandex.ru?subject=Новая заявка ПРОФИ - ${formData.fullName}&body=${encodeURIComponent(emailBody)}`;
        window.open(mailtoLink, '_blank');
        
        setSubmitted(true);
      } else {
        alert('Ошибка при отправке заявки. Попробуйте позже.');
      }
    } catch (error) {
      console.error('Error submitting application:', error);
      alert('Ошибка соединения. Проверьте подключение к интернету.');
    } finally {
      setSubmitting(false);
    }
  };

  const isStep1Valid = formData.fullName && formData.phone;
  const isStep2Valid = formData.experience && formData.specialization.length > 0;

  if (submitted) {
    return (
      <div className="min-h-screen flex">
        {/* Левая часть - тёмная с изображением */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-gray-900 via-gray-800 to-black relative overflow-hidden">
          <div className="absolute inset-0">
            <img 
              src="https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=1200&q=80" 
              alt="Электрик" 
              className="w-full h-full object-cover opacity-40"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-green-900/60 via-blue-900/40 to-black/80" />
          </div>
          <div className="relative z-10 flex flex-col justify-center items-center p-12 text-white">
            <div className="max-w-md text-center">
              <Icon name="CheckCircle" size={80} className="mb-8 text-green-400 mx-auto" />
              <h2 className="text-4xl font-bold mb-4">БАЛТСЕТЬ</h2>
              <p className="text-xl text-gray-300">Добро пожаловать в команду!</p>
            </div>
          </div>
        </div>

        {/* Правая часть - белая с контентом */}
        <div className="flex-1 flex items-center justify-center p-4 bg-white">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Icon name="Check" size={40} className="text-green-600" />
              </div>
              <h1 className="text-3xl font-bold mb-3 text-gray-900">Заявка принята!</h1>
              <p className="text-gray-600 mb-6">
                Отлично! Мы свяжемся с вами в течение 1-2 рабочих дней. Подготовьте документы и ждите первых заказов.
              </p>
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                  <p className="text-sm text-gray-700">
                    📱 Все уведомления приходят в Telegram:
                  </p>
                  <p className="font-semibold text-blue-600 mt-1">t.me/konigelectric</p>
                </div>
                <button
                  onClick={() => navigate('/')}
                  className="w-full py-3 px-6 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-md hover:shadow-lg"
                >
                  Вернуться на главную
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Левая часть - тёмная с фоновым изображением */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-gray-900 via-gray-800 to-black relative overflow-hidden">
        {/* Фоновое изображение - электрик за работой */}
        <div className="absolute inset-0">
          <img 
            src="https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=1200&q=80" 
            alt="Электрик" 
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/60 via-indigo-900/40 to-black/80" />
        </div>
        
        {/* Контент */}
        <div className="relative z-10 flex flex-col justify-center items-start p-12 text-white">
          <div className="max-w-md">
            {/* Логотип */}
            <div className="flex items-center gap-3 mb-12">
              <Icon name="Zap" size={48} className="text-blue-400" />
              <h1 className="text-4xl font-bold">БАЛТСЕТЬ</h1>
            </div>
            
            {/* Заголовок */}
            <h2 className="text-3xl font-bold mb-6">Работа для профессиональных электриков</h2>
            
            {/* Преимущества */}
            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <Icon name="TrendingUp" size={20} className="text-blue-400" />
                </div>
                <div>
                  <p className="font-semibold">Высокий доход</p>
                  <p className="text-sm text-gray-400">От 100,000₽ в месяц</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                  <Icon name="Clock" size={20} className="text-green-400" />
                </div>
                <div>
                  <p className="font-semibold">Гибкий график</p>
                  <p className="text-sm text-gray-400">Работайте когда удобно</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
                  <Icon name="Users" size={20} className="text-purple-400" />
                </div>
                <div>
                  <p className="font-semibold">Команда профессионалов</p>
                  <p className="text-sm text-gray-400">Обучение и поддержка</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Правая часть - белая с формой */}
      <div className="flex-1 flex items-center justify-center p-4 lg:p-8 bg-white">
        <div className="w-full max-w-md">
          {/* Мобильный логотип */}
          <div className="lg:hidden flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <Icon name="Zap" size={32} className="text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">БАЛТСЕТЬ</h1>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/')}
              title="Вернуться назад"
            >
              <Icon name="X" size={24} />
            </Button>
          </div>

          {/* Заголовок */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              {step === 1 && 'Зарегистрироваться'}
              {step === 2 && 'Ваш опыт'}
              {step === 3 && 'Дополнительно'}
            </h2>
            <p className="text-gray-600">
              {step === 1 && 'Укажите ваши контактные данные'}
              {step === 2 && 'Расскажите о своём опыте работы'}
              {step === 3 && 'Последний шаг до регистрации'}
            </p>
          </div>

          {/* Прогресс */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-semibold uppercase tracking-wide ${
                step >= 1 ? 'text-blue-600' : 'text-gray-400'
              }`}>
                Контакты
              </span>
              <span className={`text-xs font-semibold uppercase tracking-wide ${
                step >= 2 ? 'text-blue-600' : 'text-gray-400'
              }`}>
                Опыт
              </span>
              <span className={`text-xs font-semibold uppercase tracking-wide ${
                step >= 3 ? 'text-blue-600' : 'text-gray-400'
              }`}>
                Подтверждение
              </span>
            </div>
            <div className="h-1 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-600 transition-all duration-500 ease-out"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
          </div>

          {/* Форма */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Шаг 1: Контактная информация */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    ФИО
                  </label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Иванов Иван Иванович"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Телефон
                  </label>
                  <IMaskInput
                    mask="8 (000) 000-00-00"
                    value={formData.phone}
                    onAccept={(value: string) => setFormData({ ...formData, phone: value })}
                    placeholder="8 (___) ___-__-__"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                    required
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="flex-1 py-3 px-6 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    disabled={!isStep1Valid}
                    className="flex-1 py-3 px-6 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
                  >
                    Продолжить
                  </button>
                </div>
              </div>
            )}

            {/* Шаг 2: Опыт и специализация */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Опыт работы (лет)
                  </label>
                  <select
                    value={formData.experience}
                    onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900 bg-white"
                    required
                  >
                    <option value="">Выберите опыт</option>
                    <option value="0">Без опыта</option>
                    <option value="1">1 год</option>
                    <option value="2">2 года</option>
                    <option value="3">3 года</option>
                    <option value="5">5+ лет</option>
                    <option value="10">10+ лет</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-3">
                    Специализация
                  </label>
                  <p className="text-xs text-gray-500 mb-3">Выберите виды работ, которые вы умеете выполнять</p>
                  <div className="space-y-2">
                    {specializations.map(spec => (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => toggleSpecialization(spec.id)}
                        className={`w-full p-4 border-2 rounded-xl text-left transition-all flex items-center gap-3 ${
                          formData.specialization.includes(spec.id)
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
                        }`}
                      >
                        <Icon name={spec.icon as any} size={22} className={formData.specialization.includes(spec.id) ? 'text-blue-600' : 'text-gray-400'} />
                        <span className="font-medium flex-1">{spec.name}</span>
                        {formData.specialization.includes(spec.id) && (
                          <Icon name="Check" size={20} className="text-blue-600" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 py-3 px-6 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all"
                  >
                    Назад
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    disabled={!isStep2Valid}
                    className="flex-1 py-3 px-6 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
                  >
                    Продолжить
                  </button>
                </div>
              </div>
            )}

            {/* Шаг 3: Дополнительная информация */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="space-y-3">
                  <label className="flex items-start gap-3 p-4 border-2 border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-gray-50 transition-all">
                    <input
                      type="checkbox"
                      checked={formData.hasTools}
                      onChange={(e) => setFormData({ ...formData, hasTools: e.target.checked })}
                      className="mt-1 w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">Есть свой инструмент</div>
                      <div className="text-sm text-gray-600 mt-1">Перфоратор, шуруповёрт, измерительные приборы</div>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-4 border-2 border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-gray-50 transition-all">
                    <input
                      type="checkbox"
                      checked={formData.hasCar}
                      onChange={(e) => setFormData({ ...formData, hasCar: e.target.checked })}
                      className="mt-1 w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">Есть личный транспорт</div>
                      <div className="text-sm text-gray-600 mt-1">Для быстрой доставки до объекта</div>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-4 border-2 border-blue-300 rounded-xl cursor-pointer bg-blue-50/50 hover:bg-blue-50 transition-all">
                    <input
                      type="checkbox"
                      checked={formData.agreementAccepted}
                      onChange={(e) => setFormData({ ...formData, agreementAccepted: e.target.checked })}
                      className="mt-1 w-5 h-5 text-blue-600 border-blue-400 rounded focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">
                        Согласен с условиями работы
                      </div>
                      <div className="text-sm text-gray-700 mt-1">
                        Я подтверждаю, что предоставленная информация верна
                      </div>
                    </div>
                  </label>
                </div>

                <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-5">
                  <h4 className="font-bold text-blue-900 mb-3 flex items-center gap-2">
                    <Icon name="Rocket" size={20} />
                    Что дальше?
                  </h4>
                  <ul className="text-sm text-blue-800 space-y-2">
                    <li className="flex items-start gap-2">
                      <Icon name="Check" size={16} className="text-blue-600 mt-0.5" />
                      <span>Проверим вашу заявку (1-2 дня)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Icon name="Check" size={16} className="text-blue-600 mt-0.5" />
                      <span>Проведём короткое собеседование по телефону</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Icon name="Check" size={16} className="text-blue-600 mt-0.5" />
                      <span>Подключим вас к системе заказов</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Icon name="Check" size={16} className="text-blue-600 mt-0.5" />
                      <span>Вы начнёте получать заказы в Telegram</span>
                    </li>
                  </ul>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="flex-1 py-3 px-6 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all"
                  >
                    Назад
                  </button>
                  <button
                    type="submit"
                    disabled={!formData.agreementAccepted || submitting}
                    className="flex-1 py-3 px-6 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
                  >
                    {submitting ? 'Отправка...' : 'Отправить заявку'}
                  </button>
                </div>
              </div>
            )}
          </form>

          {/* Ссылка на Telegram */}
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-500">
              Вопросы? Напишите нам в{' '}
              <a href="https://t.me/konigelectric" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-semibold">
                Telegram
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
