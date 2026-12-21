export type UserRole = "super_admin" | "staff" | "customer";

export interface StaffPermissions {
  can_manage_complaints: boolean;
  can_manage_products: boolean;
  can_moderate_reviews: boolean;
}

export const DEFAULT_PERMISSIONS: StaffPermissions = {
  can_manage_complaints: false,
  can_manage_products: false,
  can_moderate_reviews: false,
};

export const ALL_PERMISSIONS: StaffPermissions = {
  can_manage_complaints: true,
  can_manage_products: true,
  can_moderate_reviews: true,
};

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  role: UserRole;
  permissions: StaffPermissions;
  created_at: string;
}

export interface StaffInvite {
  id: string;
  email: string | null;
  phone: string | null;
  full_name: string;
  permissions: StaffPermissions;
  invited_by: string | null;
  created_at: string;
}

export interface MediaItem {
  url: string;
  type: "image" | "video";
  name?: string;
  fileId?: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  price: number;
  compare_price: number | null;
  stock: number;
  media_urls: (MediaItem | string)[];
  is_live: boolean;
  created_at: string;
  updated_at?: string;
}

export interface ProductWithStats extends Product {
  avg_rating: number;
  review_count: number;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string | null;
  reviewer_name: string;
  reviewer_location: string;
  rating: number;
  comment: string;
  media_urls: (MediaItem | string)[];
  is_verified_purchase: boolean;
  is_admin_seeded: boolean;
  created_at: string;
  products?: {
    id: string;
    title: string;
    slug: string;
  } | null;
}

export interface OrderItem {
  product_id: string;
  slug: string;
  title: string;
  price: number;
  quantity: number;
  image_url: string;
}

export interface ShippingAddress {
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export type PaymentGatewayCode =
  | "razorpay"
  | "cashfree"
  | "freepay_phonepe"
  | "manual_upi";

export type PaymentStatus =
  | "pending"
  | "awaiting_verification"
  | "paid"
  | "failed"
  | "refunded";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface Order {
  id: string;
  user_id: string;
  items: OrderItem[];
  total_amount: number;
  payment_gateway: string;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  shipping_address: ShippingAddress;
  payment_reference: string | null;
  created_at: string;
  updated_at?: string;
  profiles?: {
    full_name: string;
    email: string | null;
    phone: string | null;
  } | null;
}

export type ComplaintStatus = "pending" | "working" | "resolved";

export interface Complaint {
  id: string;
  order_id: string;
  user_id: string;
  assigned_staff_id: string | null;
  subject: string;
  description: string;
  status: ComplaintStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
  orders?: {
    id: string;
    total_amount: number;
    order_status: OrderStatus;
    created_at: string;
  } | null;
  customer?: {
    full_name: string;
    email: string | null;
    phone: string | null;
  } | null;
  assigned_staff?: {
    id: string;
    full_name: string;
    email: string | null;
    role: UserRole;
  } | null;
}

export interface PaymentGateway {
  id: string;
  gateway_code: PaymentGatewayCode;
  display_name: string;
  api_key: string;
  secret_key?: string;
  secret_key_masked?: string;
  has_secret_key?: boolean;
  is_enabled: boolean;
  updated_at: string;
}

export interface PublicPaymentGateway {
  gateway_code: PaymentGatewayCode;
  display_name: string;
  upi_id?: string;
}
