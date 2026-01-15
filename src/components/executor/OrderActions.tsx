import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Icon from '@/components/ui/icon';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Order, useOrderActions } from '@/hooks/useOrders';
import { toast } from 'sonner';

interface OrderActionsProps {
  order: Order;
  onActionComplete?: () => void;
}

export default function OrderActions({ order, onActionComplete }: OrderActionsProps) {
  const { acceptOrder, departForOrder, arriveAtOrder, completeOrder, rejectOrder, actionLoading } = useOrderActions();
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(order.estimated_cost || 0);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [rejectReason, setRejectReason] = useState('');

  const handleAction = async (action: () => Promise<any>, successMessage: string) => {
    try {
      await action();
      toast.success(successMessage);
      onActionComplete?.();
    } catch (error) {
      toast.error('Произошла ошибка. Попробуйте ещё раз.');
    }
  };

  const handleAccept = () => {
    handleAction(
      () => acceptOrder(order.id),
      'Заказ принят! Теперь вы можете выехать к клиенту.'
    );
  };

  const handleDepart = () => {
    handleAction(
      () => departForOrder(order.id),
      'Отметка о выезде сохранена. Не забудьте отправить скриншот навигатора.'
    );
  };

  const handleArrive = () => {
    handleAction(
      () => arriveAtOrder(order.id),
      'Вы отметились на месте. Можете приступать к работе.'
    );
  };

  const handleComplete = async () => {
    try {
      await completeOrder(order.id, { amount: paymentAmount, method: paymentMethod });
      toast.success('Заказ завершён! Оплата подтверждена.');
      setShowCompleteDialog(false);
      onActionComplete?.();
    } catch (error) {
      toast.error('Ошибка при завершении заказа');
    }
  };

  const handleReject = async () => {
    try {
      await rejectOrder(order.id, rejectReason);
      toast.success('Заказ отклонён');
      setShowRejectDialog(false);
      onActionComplete?.();
    } catch (error) {
      toast.error('Ошибка при отклонении заказа');
    }
  };

  const getStatusInfo = (status: string) => {
    const statusMap = {
      new: { label: 'Новая', color: 'bg-blue-500', icon: 'Bell' },
      assigned: { label: 'Назначена', color: 'bg-purple-500', icon: 'UserCheck' },
      accepted: { label: 'Принята', color: 'bg-green-500', icon: 'Check' },
      in_progress: { label: 'В работе', color: 'bg-orange-500', icon: 'Zap' },
      completed: { label: 'Завершена', color: 'bg-green-700', icon: 'CheckCircle' },
      cancelled: { label: 'Отменена', color: 'bg-red-500', icon: 'XCircle' },
    };
    return statusMap[status as keyof typeof statusMap] || statusMap.new;
  };

  const statusInfo = getStatusInfo(order.status);

  return (
    <div className="space-y-3">
      {/* Статус заказа */}
      <div className="flex items-center gap-2">
        <Badge className={`${statusInfo.color} text-white`}>
          <Icon name={statusInfo.icon as any} size={14} className="mr-1" />
          {statusInfo.label}
        </Badge>
      </div>

      {/* Кнопки действий */}
      <div className="flex flex-wrap gap-2">
        {/* Новая заявка - можно принять или отклонить */}
        {(order.status === 'new' || order.status === 'assigned') && (
          <>
            <Button
              onClick={handleAccept}
              disabled={actionLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              <Icon name="Check" size={16} className="mr-2" />
              Принять заказ
            </Button>
            <Button
              onClick={() => setShowRejectDialog(true)}
              disabled={actionLoading}
              variant="outline"
              className="text-red-600 hover:text-red-700"
            >
              <Icon name="X" size={16} className="mr-2" />
              Отклонить
            </Button>
          </>
        )}

        {/* Принята - можно выехать */}
        {order.status === 'accepted' && (
          <Button
            onClick={handleDepart}
            disabled={actionLoading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Icon name="Car" size={16} className="mr-2" />
            Я выехал
          </Button>
        )}

        {/* В пути - можно отметить прибытие */}
        {order.status === 'in_progress' && !order.scheduled_date && (
          <Button
            onClick={handleArrive}
            disabled={actionLoading}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Icon name="MapPin" size={16} className="mr-2" />
            Я прибыл
          </Button>
        )}

        {/* На месте - можно завершить */}
        {order.status === 'in_progress' && order.scheduled_date && (
          <Button
            onClick={() => setShowCompleteDialog(true)}
            disabled={actionLoading}
            className="bg-green-600 hover:bg-green-700"
          >
            <Icon name="CheckCircle" size={16} className="mr-2" />
            Завершить работу
          </Button>
        )}
      </div>

      {/* Диалог завершения заказа */}
      <Dialog open={showCompleteDialog} onOpenChange={setShowCompleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Завершение заказа</DialogTitle>
            <DialogDescription>
              Подтвердите получение оплаты от клиента
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Сумма оплаты (₽)</Label>
              <Input
                id="amount"
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(Number(e.target.value))}
                placeholder="Введите сумму"
              />
            </div>

            <div className="space-y-2">
              <Label>Способ оплаты</Label>
              <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="card" id="card" />
                  <Label htmlFor="card" className="font-normal cursor-pointer">
                    💳 Карта (через терминал)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="cash" id="cash" />
                  <Label htmlFor="cash" className="font-normal cursor-pointer">
                    💵 Наличные
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="transfer" id="transfer" />
                  <Label htmlFor="transfer" className="font-normal cursor-pointer">
                    🏦 Перевод
                  </Label>
                </div>
              </RadioGroup>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompleteDialog(false)}>
              Отмена
            </Button>
            <Button onClick={handleComplete} disabled={actionLoading}>
              Подтвердить оплату
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Диалог отклонения заказа */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Отклонение заказа</DialogTitle>
            <DialogDescription>
              Укажите причину отклонения (необязательно)
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Причина</Label>
              <Input
                id="reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Например: занят другим заказом"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
              Отмена
            </Button>
            <Button 
              onClick={handleReject} 
              disabled={actionLoading}
              variant="destructive"
            >
              Отклонить заказ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
