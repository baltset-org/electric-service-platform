import { z } from 'zod';

// Схема для Product
export const ProductSchema = z.object({
  id: z.string().min(1, 'Product ID is required'),
  type: z.enum(['switch-single', 'switch-double', 'outlet-single', 'outlet-double', 'outlet-triple', 'outlet-quad', 'outlet-penta', 'cable', 'chandelier']),
  name: z.string().min(1, 'Product name is required'),
  image: z.string().optional(),
  description: z.string().optional(),
  category: z.enum(['switch', 'outlet', 'cable', 'chandelier']),
  serviceCategory: z.enum(['popular', 'construction']).optional(),
  installType: z.enum(['rough', 'finish']).optional(),
  slots: z.number().int().min(0).optional(),
  priceInstallOnly: z.number().min(0, 'Price must be non-negative'),
  priceWithWiring: z.number().min(0, 'Price must be non-negative'),
  discountApplied: z.boolean().optional(),
  options: z.array(z.object({
    id: z.string(),
    name: z.string(),
    price: z.number().min(0)
  })).optional()
});

// Схема для CartItem
export const CartItemSchema = z.object({
  product: ProductSchema,
  quantity: z.number().int().positive('Quantity must be positive'),
  selectedOption: z.enum(['install-only', 'full-wiring', 'repair']),
  additionalOptions: z.array(z.string()).optional()
});

// Схема для массива CartItem
export const CartSchema = z.array(CartItemSchema);

// Функция для безопасной валидации корзины из localStorage
export function validateCartFromStorage(data: unknown): CartItem[] {
  try {
    // Сначала проверяем, что это массив
    if (!Array.isArray(data)) {
      console.warn('Cart data is not an array, returning empty cart');
      return [];
    }

    // Валидируем каждый элемент
    const validatedCart = data
      .map((item, index) => {
        try {
          return CartItemSchema.parse(item);
        } catch (error) {
          console.warn(`Invalid cart item at index ${index}:`, error);
          return null;
        }
      })
      .filter((item): item is z.infer<typeof CartItemSchema> => item !== null);

    // Дополнительная проверка: удаляем товары с базовым ID без опции
    const filteredCart = validatedCart.filter(item => {
      // Удаляем товары, которые могли быть добавлены автоматически по ошибке
      if (item.product.id === 'chandelier-1') {
        console.warn('Removing invalid cart item (base product without option):', item.product.id);
        return false;
      }
      return true;
    });

    return filteredCart;
  } catch (error) {
    console.error('Error validating cart from storage:', error);
    return [];
  }
}

// Функция для безопасной загрузки корзины из localStorage
export function loadCartFromStorage(key: string = 'electrical-cart'): CartItem[] {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) {
      return [];
    }

    const parsed = JSON.parse(saved);
    return validateCartFromStorage(parsed);
  } catch (error) {
    console.error('Error loading cart from localStorage:', error);
    // Очищаем поврежденные данные
    localStorage.removeItem(key);
    return [];
  }
}

// Схема для Order (базовая, для валидации из localStorage)
export const OrderSchema = z.object({
  id: z.string().min(1),
  customerName: z.string().min(1),
  customerPhone: z.string().min(1),
  customerEmail: z.string().email().optional().or(z.literal('')),
  date: z.string(),
  time: z.string(),
  address: z.string(),
  phone: z.string(),
  items: z.array(z.object({
    name: z.string(),
    price: z.number().min(0),
    quantity: z.number().int().positive(),
    category: z.string().optional(),
    description: z.string().optional()
  })),
  status: z.enum(['pending', 'confirmed', 'on-the-way', 'arrived', 'in-progress', 'completed']),
  totalSwitches: z.number().int().min(0).optional(),
  totalOutlets: z.number().int().min(0).optional(),
  totalPoints: z.number().int().min(0).optional(),
  estimatedCable: z.number().min(0).optional(),
  estimatedFrames: z.number().int().min(0).optional(),
  createdAt: z.number(),
  preferredDate: z.string().optional(),
  notes: z.string().optional(),
  assignedTo: z.string().optional(),
  assignedToName: z.string().optional(),
  assignedExecutors: z.array(z.object({
    id: z.string(),
    name: z.string()
  })).optional(),
  totalAmount: z.number().min(0).optional(),
  paymentStatus: z.enum(['pending', 'partial', 'paid', 'refunded']).optional(),
  paidAmount: z.number().min(0).optional(),
  isDemo: z.boolean().optional()
});

export const OrdersSchema = z.array(OrderSchema);

// Функция для безопасной загрузки заказов из localStorage
export function loadOrdersFromStorage(key: string = 'electrical-orders'): z.infer<typeof OrdersSchema> {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) {
      return [];
    }

    const parsed = JSON.parse(saved);
    
    if (!Array.isArray(parsed)) {
      console.warn('Orders data is not an array, returning empty array');
      return [];
    }

    const validatedOrders = parsed
      .map((order, index) => {
        try {
          return OrderSchema.parse(order);
        } catch (error) {
          console.warn(`Invalid order at index ${index}:`, error);
          return null;
        }
      })
      .filter((order): order is z.infer<typeof OrderSchema> => order !== null);

    return validatedOrders;
  } catch (error) {
    console.error('Error loading orders from localStorage:', error);
    localStorage.removeItem(key);
    return [];
  }
}



