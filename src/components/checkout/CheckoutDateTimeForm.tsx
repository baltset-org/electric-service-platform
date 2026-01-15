import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';

interface CheckoutDateTimeFormProps {
  formData: {
    date: string;
    time: string;
    address?: string;
  };
  errors: {
    date: string;
    time: string;
    address?: string;
  };
  onFormDataChange: (data: Partial<{ date: string; time: string; address?: string }>) => void;
}

// Генерация доступных дат (минимум неделя вперёд, максимум 30 дней)
function generateAvailableDates(): Array<{ date: string; label: string; available: boolean }> {
  const dates: Array<{ date: string; label: string; available: boolean }> = [];
  const today = new Date();
  const minDate = new Date(today);
  minDate.setDate(today.getDate() + 7); // Минимум неделя вперёд
  
  for (let i = 0; i < 30; i++) {
    const date = new Date(minDate);
    date.setDate(minDate.getDate() + i);
    
    // Пропускаем выходные (суббота и воскресенье) - можно настроить
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    
    dates.push({
      date: date.toISOString().split('T')[0],
      label: formatDateLabel(date),
      available: !isWeekend // Можно добавить проверку графика работников
    });
  }
  
  return dates;
}

function formatDateLabel(date: Date): string {
  const days = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  
  const dayName = days[date.getDay()];
  const day = date.getDate();
  const month = months[date.getMonth()];
  
  return `${dayName}, ${day} ${month}`;
}

// Генерация доступных временных слотов
function generateAvailableTimes(selectedDate: string): Array<{ time: string; label: string; available: boolean }> {
  if (!selectedDate) return [];
  
  // Базовые рабочие часы (8:00 - 21:00)
  const baseHours = [
    { time: '08:00', label: 'с 08:00', available: true },
    { time: '09:00', label: 'с 09:00', available: true },
    { time: '10:00', label: 'с 10:00', available: true },
    { time: '11:00', label: 'с 11:00', available: true },
    { time: '12:00', label: 'с 12:00', available: true },
    { time: '13:00', label: 'с 13:00', available: true },
    { time: '14:00', label: 'с 14:00', available: true },
    { time: '15:00', label: 'с 15:00', available: true },
    { time: '16:00', label: 'с 16:00', available: true },
    { time: '17:00', label: 'с 17:00', available: true },
    { time: '18:00', label: 'с 18:00', available: true },
    { time: '19:00', label: 'с 19:00', available: true },
    { time: '20:00', label: 'с 20:00', available: true },
    { time: '21:00', label: 'с 21:00', available: true },
  ];
  
  // TODO: Здесь должна быть логика синхронизации с графиком работников
  // Пока возвращаем все базовые часы
  // В будущем нужно получать доступные слоты из API на основе графика мастеров
  
  return baseHours;
}

export default function CheckoutDateTimeForm({ formData, errors, onFormDataChange }: CheckoutDateTimeFormProps) {
  const [availableDates, setAvailableDates] = useState<Array<{ date: string; label: string; available: boolean }>>([]);
  const [availableTimes, setAvailableTimes] = useState<Array<{ time: string; label: string; available: boolean }>>([]);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  useEffect(() => {
    const dates = generateAvailableDates();
    setAvailableDates(dates);
  }, []);

  useEffect(() => {
    if (formData.date) {
      const times = generateAvailableTimes(formData.date);
      setAvailableTimes(times);
      
      // Если выбранное время не доступно, сбросить его
      if (formData.time && !times.find(t => t.time === formData.time)) {
        onFormDataChange({ time: '' });
      }
    } else {
      setAvailableTimes([]);
    }
  }, [formData.date]);

  const handleDateClick = (date: string) => {
    if (expandedDate === date) {
      setExpandedDate(null);
    } else {
      setExpandedDate(date);
      onFormDataChange({ date, time: '' }); // Сбрасываем время при смене даты
    }
  };

  return (
    <div className="space-y-6">
      {/* Адрес */}
    <Card className="p-6 animate-fadeIn">
      <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
          <Icon name="MapPin" size={20} className="text-primary" />
          Адрес
      </h2>
      
        <div>
          <label className="text-sm font-medium mb-2 block">
            Адрес <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            placeholder="Улица, дом, квартира"
            value={formData.address || ''}
            onChange={(e) => onFormDataChange({ address: e.target.value })}
            className={`w-full p-3 border-2 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-gray-400 ${
              errors.address ? 'border-red-500' : 'border-gray-300'
            }`}
            style={{ 
              background: formData.address ? 'white' : 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'100%25\' height=\'100%25\'%3E%3Ctext x=\'0\' y=\'15\' font-family=\'sans-serif\' font-size=\'14\' fill=\'%239CA3AF\'%3EУлица, дом, квартира%3C/text%3E%3C/svg%3E") no-repeat left 12px center',
              backgroundSize: 'auto 20px',
              paddingLeft: formData.address ? '12px' : '12px',
            }}
          />
          {errors.address && (
            <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
              <Icon name="AlertCircle" size={14} />
              {errors.address}
            </p>
          )}
        </div>
      </Card>

      {/* Дата и время */}
      <Card className="p-6 animate-fadeIn">
        <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
          <Icon name="Calendar" size={20} className="text-primary" />
          Дата и время самовывоза
        </h2>
        
        {/* Сетка дат */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {availableDates.map((dateOption) => {
            const isSelected = formData.date === dateOption.date;
            const isExpanded = expandedDate === dateOption.date;
            const isClosed = !dateOption.available;
            
            return (
              <div key={dateOption.date} className="relative">
                <button
                  type="button"
                  onClick={() => !isClosed && handleDateClick(dateOption.date)}
                  disabled={isClosed}
                  className={`w-full p-4 border-2 rounded-lg text-left transition-all ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50'
                      : isClosed
                      ? 'border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed'
                      : 'border-gray-300 bg-white hover:border-blue-300 hover:bg-blue-50'
            }`}
          >
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-medium ${isClosed ? 'text-gray-400' : 'text-gray-900'}`}>
                      {dateOption.label}
                    </span>
                    {!isClosed && (
                      <Icon 
                        name={isExpanded ? "ChevronUp" : "ChevronDown"} 
                        size={16} 
                        className={isSelected ? "text-blue-500" : "text-gray-400"}
                      />
                    )}
                    {isClosed && (
                      <span className="text-xs text-gray-400">Закрыто</span>
                    )}
                  </div>
                </button>
                
                {/* Выпадающий список времени */}
                {isExpanded && !isClosed && (
                  <div className="absolute z-10 w-full mt-1 bg-white border-2 border-blue-500 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {availableTimes.map((timeOption) => {
                      const isTimeSelected = formData.time === timeOption.time;
                      return (
                        <button
                          key={timeOption.time}
                          type="button"
                          onClick={() => {
                            onFormDataChange({ time: timeOption.time });
                            setExpandedDate(null);
                          }}
                          className={`w-full p-3 text-left hover:bg-blue-50 transition-colors ${
                            isTimeSelected ? 'bg-blue-100 text-blue-700 font-medium' : 'text-gray-700'
                          }`}
                        >
                          {timeOption.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        {errors.date && (
          <p className="text-sm text-red-500 mt-2 flex items-center gap-1">
            <Icon name="AlertCircle" size={14} />
            {errors.date}
          </p>
        )}
        {errors.time && (
          <p className="text-sm text-red-500 mt-2 flex items-center gap-1">
            <Icon name="AlertCircle" size={14} />
            {errors.time}
          </p>
        )}
      </Card>
      </div>
  );
}
