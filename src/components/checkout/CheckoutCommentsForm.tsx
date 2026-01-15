import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';

interface CheckoutCommentsFormProps {
  formData: {
    comments: string;
    projectFiles: File[];
  };
  onFormDataChange: (data: Partial<{ comments: string; projectFiles: File[] }>) => void;
}

export default function CheckoutCommentsForm({ formData, onFormDataChange }: CheckoutCommentsFormProps) {
  return (
    <Card className="p-6 bg-blue-50 border-blue-200 animate-fadeIn">
      <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
        <Icon name="MessageSquare" size={20} className="text-blue-600" />
        РАССКАЖИТЕ О ЗАДАЧЕ, И ПРОФИ ПОМОГУТ
      </h3>
      <p className="text-sm text-gray-700 mb-4">
        ЛЮБЫЕ ИНТЕРЕСУЮЩИЕ ВАС ВОПРОСЫ И КОММЕНТАРИИ ПО ВАШЕМУ ЗАКАЗУ (если есть), ТАКЖЕ здесь Вы можете СВОИМИ СЛОВАМИ описать работы, которые вам нужны.
      </p>
      
      <div className="space-y-4">
        <div>
          <textarea
            placeholder="Опишите задачу своими словами..."
            value={formData.comments}
            onChange={(e) => onFormDataChange({ comments: e.target.value })}
            className="w-full p-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all min-h-[100px] bg-white"
            rows={4}
          />
        </div>

        <div>
          <label className="text-sm font-medium mb-2 block">
            Прикрепить проект (если есть)
          </label>
          <input
            type="file"
            multiple
            accept="image/*,.pdf,.dwg,.dxf"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              onFormDataChange({ projectFiles: files });
            }}
            className="w-full p-2 border-2 border-gray-300 rounded-lg text-sm"
          />
          {formData.projectFiles.length > 0 && (
            <div className="mt-2 space-y-1">
              {formData.projectFiles.map((file, idx) => (
                <p key={idx} className="text-xs text-green-600 flex items-center gap-1">
                  <Icon name="FileCheck" size={14} />
                  {file.name}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
