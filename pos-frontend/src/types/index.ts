export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  phone?: string;
  profile_image?: string;
  role: string;
  restaurant_id?: number;
  is_active: number;
  is_online?: number;
  last_login?: string;
  created_at?: string;
  restaurant_name?: string;
}

export interface Restaurant {
  id: number;
  name: string;
  logo?: string;
  address?: string;
  phone?: string;
  email?: string;
  telegram?: string;
  tax_number?: string;
  currency: string;
  tax_rate: number;
  service_charge: number;
  owner_id?: number;
  is_active: number;
  is_suspended: number;
  receipt_show_logo: number;
  receipt_show_tax: number;
  receipt_width: number;
  receipt_footer: string;
  receipt_auto_print: number;
  owner_name?: string;
  total_orders?: number;
  license_expiry?: string;
}

export interface Category {
  id: number;
  restaurant_id: number;
  name: string;
  icon?: string;
  sort_order: number;
  is_active: number;
}

export interface MenuItem {
  id: number;
  restaurant_id: number;
  category_id?: number;
  category_name?: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  is_available: number;
  is_combo: number;
  variants: string;
  addons: string;
  recipe: string;
}

export interface Order {
  id: number;
  restaurant_id: number;
  table_id?: number;
  table_number?: string;
  user_id?: number;
  waiter_id?: number;
  order_type: string;
  status: string;
  subtotal: number;
  discount: number;
  discount_type: string;
  tax: number;
  service_charge: number;
  grand_total: number;
  customer_name?: string;
  customer_phone?: string;
  customer_note?: string;
  coupon_code?: string;
  invoice_number: string;
  items: OrderItem[];
  payments?: Payment[];
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  item_name: string;
  item_image?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  variant?: string;
  addons: string;
  notes?: string;
  kitchen_status: string;
}

export interface TableInfo {
  id: number;
  restaurant_id: number;
  table_number: string;
  capacity: number;
  status: string;
  qr_code?: string;
  floor: string;
  active_orders?: number;
}

export interface Payment {
  id: number;
  order_id: number;
  restaurant_id: number;
  amount: number;
  payment_method: string;
  payment_ref?: string;
  status: string;
  paid_amount: number;
  change_amount: number;
  created_at: string;
  invoice_number?: string;
}

export interface KitchenOrder {
  order_id: number;
  invoice_number: string;
  table_number?: string;
  order_type: string;
  customer_note?: string;
  created_at: string;
  items: KitchenItem[];
}

export interface KitchenItem {
  id: number;
  order_item_id: number;
  item_name: string;
  item_image?: string;
  quantity: number;
  variant?: string;
  addons: string;
  notes?: string;
  status: string;
  priority: number;
  started_at?: string;
  completed_at?: string;
}

export interface Inventory {
  id: number;
  restaurant_id: number;
  name: string;
  unit: string;
  quantity: number;
  min_quantity: number;
  cost_per_unit: number;
  supplier_id?: number;
  supplier_name?: string;
  expiry_date?: string;
}

export interface Supplier {
  id: number;
  restaurant_id: number;
  name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface Receipt {
  id: number;
  order_id: number;
  restaurant_id: number;
  invoice_number: string;
  receipt_data: ReceiptData;
  cashier_name: string;
  is_refunded: number;
  created_at: string;
  restaurant_name?: string;
}

export interface ReceiptData {
  restaurant: {
    name: string;
    logo?: string;
    address?: string;
    phone?: string;
    email?: string;
    telegram?: string;
  };
  order: {
    invoice_number: string;
    table_number?: string;
    order_type: string;
    date: string;
  };
  cashier: string;
  items: {
    name: string;
    quantity: number;
    price: number;
    total: number;
  }[];
  payment: {
    subtotal: number;
    discount: number;
    tax: number;
    service_charge: number;
    grand_total: number;
    payment_method: string;
    paid_amount: number;
    change: number;
  };
  settings: {
    show_logo: number;
    show_tax: number;
    width: number;
    footer: string;
    auto_print: number;
  };
}

export interface Subscription {
  id: number;
  restaurant_id: number;
  plan_name: string;
  months: number;
  price: number;
  license_key?: string;
  status: string;
  payment_method?: string;
  payment_ref?: string;
  start_date: string;
  expiry_date: string;
  restaurant_name?: string;
}

export interface Plan {
  months: number;
  price: number;
  name: string;
}

export interface Notification {
  id: number;
  restaurant_id?: number;
  user_id?: number;
  title: string;
  message?: string;
  type: string;
  is_read: number;
  created_at: string;
}

export interface Shift {
  id: number;
  user_id: number;
  restaurant_id: number;
  start_time: string;
  end_time?: string;
  opening_cash: number;
  closing_cash: number;
  total_sales: number;
  total_orders: number;
  status: string;
  user_name?: string;
}

export interface CartItem {
  menu_item_id: number;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  variant?: string;
  addons: string;
  notes?: string;
}
