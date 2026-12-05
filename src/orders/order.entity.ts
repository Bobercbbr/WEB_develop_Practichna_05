export interface Order {
  orderId: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  currency: string;
  status: string;
  customerEmail: string;
  createdAt: string;
}
