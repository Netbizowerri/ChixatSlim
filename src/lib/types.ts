export interface Product {
  id: number;
  name: string;
  price: number;
  sizes: string[];
  colors: string[];
  images: string[];
  category: string;
  badge?: string;
  description: string;
  videoUrl?: string;
}

export interface CartItem {
  productId: number;
  size: string;
  color: string;
  quantity: number;
}

export interface ToastMessage {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}