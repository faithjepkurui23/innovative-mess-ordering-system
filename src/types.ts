export type MenuCategory = 'Mains' | 'Breads & Snacks' | 'Drinks';

export type PaymentMethod = 'M-Pesa';

export type PaymentStatus = 'Confirmed';

export type OrderStatus = 'Preparing' | 'Ready for Pickup' | 'Picked Up';

export type AuthRole = 'staff' | 'admin';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  price: number;
  initialStock: number;
  soldCount: number;
  availableStock: number;
  imageUrl: string;
}

export interface ActiveTrayItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface ActiveTraySession {
  sessionId: string;
  customerName: string;
  items: ActiveTrayItem[];
  totalAmount: number;
  updatedAt: string;
}

export interface OrderItem {
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  ready: boolean;
}

export interface Order {
  id: string;
  ticketNumber: number;
  customerName: string;
  items: OrderItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: string;
  readyAt: string | null;
  pickedUpAt: string | null;
}
