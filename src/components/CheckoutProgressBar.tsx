import Icon from '@/components/ui/icon';

interface CheckoutProgressBarProps {
  currentStep: number;
  totalSteps?: number;
  formData?: {
    name?: string;
    phone?: string;
    address?: string;
    date?: string;
    time?: string;
  };
}

export default function CheckoutProgressBar({ currentStep, totalSteps = 3, formData }: CheckoutProgressBarProps) {
  const steps = [
    { id: 1, label: 'Ваши данные', shortLabel: 'Данные', icon: 'User', description: 'Имя и телефон' },
    { id: 2, label: 'Детали заказа', shortLabel: 'Детали', icon: 'Calendar', description: 'Адрес и время' },
    { id: 3, label: 'Подтверждение', shortLabel: 'Готово', icon: 'CheckCircle', description: 'Проверка заказа' }
  ];

  const progress = (currentStep / totalSteps) * 100;

  // Определяем релевантные подсказки на основе заполненных полей
  const getHint = () => {
    if (currentStep === 1) {
      const hasName = formData?.name?.trim() || false;
      const hasPhone = formData?.phone && formData.phone.replace(/[^0-9]/g, '').length >= 11;
      
      if (!hasName && !hasPhone) {
        return 'Начните с указания вашего имени и телефона';
      } else if (!hasName) {
        return 'Осталось указать ваше имя';
      } else if (!hasPhone) {
        return 'Осталось указать номер телефона';
      } else {
        return 'Отлично! Теперь переходим к адресу и времени';
      }
    } else if (currentStep === 2) {
      const hasAddress = formData?.address?.trim() || false;
      const hasDate = formData?.date || false;
      const hasTime = formData?.time || false;
      
      if (!hasAddress && !hasDate && !hasTime) {
        return 'Укажите адрес и выберите удобное время';
      } else if (!hasAddress) {
        return 'Осталось указать адрес';
      } else if (!hasDate || !hasTime) {
        return 'Осталось выбрать дату и время';
      } else if (hasAddress && hasDate && hasTime) {
        return 'Всё готово! Проверьте данные и подтвердите заявку';
      } else {
        return 'Заполните все поля для продолжения';
      }
    } else {
      // Шаг 3 показывается только после успешной отправки заявки
      return 'После оформления заявки, мы свяжемся с вами в ближайшее время';
    }
  };

  return (
    <div className="w-full mb-6 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-6 py-4">
        {/* Шаги */}
        <div className="relative mb-4">
        {/* Линия прогресса с анимацией */}
        <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-200 rounded-full z-0">
          <div
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-green-500 to-green-600 rounded-full transition-all duration-700 ease-out shadow-sm"
            style={{ width: `${progress}%` }}
          >
          </div>
        </div>

        <div className="relative flex items-center justify-between z-10">
          {steps.map((step) => {
            const isActive = step.id === currentStep;
            const isCompleted = step.id < currentStep;
            const isPending = step.id > currentStep;

            return (
              <div
                key={step.id}
                className="flex flex-col items-center flex-1"
              >
                {/* Круг с иконкой */}
                <div
                  className={`relative w-10 h-10 rounded-full flex items-center justify-center mb-2 transition-all duration-200 ${
                    isCompleted
                      ? 'bg-green-500 text-white shadow-sm'
                      : isActive
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'bg-gray-200 text-gray-400'
                  }`}
                >
                  {isCompleted ? (
                    <Icon name="Check" size={18} className="text-white" />
                  ) : (
                    <Icon name={step.icon as any} size={16} />
                  )}
                </div>

                {/* Название шага */}
                <div className="text-center max-w-[80px]">
                  <div className={`text-xs font-medium ${
                    isActive || isCompleted
                      ? 'text-gray-800'
                      : 'text-gray-400'
                  }`}>
                    {step.shortLabel}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

        {/* Милое описание что осталось сделать */}
        <div className="text-center">
          <p className="text-sm text-gray-600">
            {getHint()}
          </p>
        </div>
      </div>
    </div>
  );
}
