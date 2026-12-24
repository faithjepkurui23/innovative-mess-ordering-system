export type AppView = 'customer' | 'kitchen' | 'admin';

export type MenuCategory = string;

export type PaymentMethod = 'M-Pesa';

export type PaymentStatus = 'Confirmed' | 'Refunded';

export type OrderStatus = 'Preparing' | 'Ready for Pickup' | 'Picked Up';

export type AdminSectionId =
  | 'dashboard'
  | 'menu'
  | 'orders'
  | 'payments'
  | 'kitchen'
  | 'staff'
  | 'customers'
  | 'reports'
  | 'inventory'
  | 'notifications'
  | 'settings'
  | 'roles'
  | 'logs';

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  price: number;
  initialStock: number;
  soldCount: number;
  availableStock: number;
  isAvailable: boolean;
  imageUrl: string;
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
  phoneMasked: string;
  items: OrderItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: string;
  readyAt: string | null;
  pickedUpAt: string | null;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  ticketNumber: number;
  customerName: string;
  phoneMasked: string;
  mpesaRef: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  createdAt: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  roleId: string;
  active: boolean;
  addedAt: string;
}

export interface PermissionSet {
  manageMenu: boolean;
  manageInventory: boolean;
  manageOrders: boolean;
  manageKitchen: boolean;
  managePayments: boolean;
  manageStaff: boolean;
  manageSettings: boolean;
  viewReports: boolean;
  viewLogs: boolean;
}

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  permissions: PermissionSet;
  isSystem?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  kind: 'order' | 'stock' | 'payment' | 'system';
  createdAt: string;
  read: boolean;
}

export interface ActivityLog {
  id: string;
  actor: string;
  area: 'Orders' | 'Menu' | 'Inventory' | 'Payments' | 'Kitchen' | 'Staff' | 'Roles' | 'Settings' | 'Auth';
  action: string;
  createdAt: string;
}

export interface SystemSettings {
  messName: string;
  tagline: string;
  currency: 'KES';
  orderingOpen: boolean;
  kitchenAccepting: boolean;
  mpesaPaybillOrTill: string;
  estimatedPrepMinutes: number;
  lowStockThreshold: number;
}

export interface AuthSession {
  role: 'staff' | 'admin';
  name: string;
  signedInAt: string;
}
