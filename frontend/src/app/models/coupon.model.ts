export type DiscountType = 'percentage' | 'fixed';

export interface Coupon {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  expiryDate: string;
  usageLimit: number;
  usageCount: number;
  active: boolean;
}

export interface CouponValidationResult {
  valid: boolean;
  message: string;
  discountAmount: number;
}
