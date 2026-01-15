export interface AdditionalOption {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface ServiceSubOption {
  id: string;
  name: string;
  priceModifier: number; // Amount to add/subtract from base service price
  enabled: boolean;
}

export interface ServiceOption {
  id: string;
  name: string;
  price: number;
  quantity: number;
  enabled: boolean;
  description?: string;
  unit?: string;
  group?: 'construction' | 'panel';
  discount?: {
    minQuantity: number;
    percent: number;
  };
  customPrice?: boolean;
  voltageOptions?: {
    '220V': number;
    '380V': number;
  };
  selectedVoltage?: '220V' | '380V';
  additionalOptions?: AdditionalOption[];
  subOptions?: ServiceSubOption[]; // Sub-options that affect service price
  noCable?: boolean;
  isInfo?: boolean;
  attributes?: Array<{ name: string; value: string; unit?: string }>;
  subcategoryId?: string; // ID подкатегории в Supabase
  subcategorySlug?: string; // Slug подкатегории для связи
}

export interface ServiceSubcategory {
  id: string;
  container_id: string;
  name: string;
  slug: string;
  description?: string;
  order?: number;
  order_index?: number;
}

export interface ServiceContainer {
  productId: string;
  productName: string;
  productDescription: string;
  videoUrl?: string;
  category: string;
  sectionCategory: 'services' | 'wiring';
  options: ServiceOption[];
  expanded: boolean;
  // UI fields
  icon?: string; // Icon name from lucide-react
  iconColor?: string; // Background gradient: 'amber', 'blue', 'green', 'purple', 'red', 'pink'
  column?: 'left' | 'right'; // Display column
  order?: number; // Display order
  helperBlocks?: string[]; // Helper text blocks
  subcategories?: ServiceSubcategory[]; // Подкатегории для группировки опций
}