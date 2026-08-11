import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CouponService } from '../../../services/coupon.service';
import { Coupon, DiscountType } from '../../../models/coupon.model';

function defaultForm(): Coupon {
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + 30);
  return {
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 0,
    expiryDate: expiry.toISOString().slice(0, 10),
    usageLimit: 100,
    usageCount: 0,
    active: true,
  };
}

@Component({
  selector: 'app-admin-coupons',
  imports: [DecimalPipe, DatePipe, FormsModule],
  templateUrl: './admin-coupons.component.html',
  styleUrl: './admin-coupons.component.css',
})
export class AdminCouponsComponent implements OnInit {
  private readonly couponService = inject(CouponService);
  readonly coupons = this.couponService.coupons;
  readonly loading = signal(true);

  readonly showForm = signal(false);
  readonly editingCode = signal<string | null>(null);
  readonly form = signal<Coupon>(defaultForm());
  readonly formError = signal('');
  readonly saving = signal(false);

  ngOnInit(): void {
    this.couponService.loadAll().subscribe(() => this.loading.set(false));
  }

  openCreateForm(): void {
    this.form.set(defaultForm());
    this.editingCode.set(null);
    this.formError.set('');
    this.showForm.set(true);
  }

  openEditForm(coupon: Coupon): void {
    this.form.set({ ...coupon });
    this.editingCode.set(coupon.code);
    this.formError.set('');
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
  }

  updateField<K extends keyof Coupon>(key: K, value: Coupon[K]): void {
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  save(): void {
    const value = this.form();
    this.saving.set(true);
    const editing = this.editingCode();
    const save$ = editing ? this.couponService.update(editing, value) : this.couponService.create(value);

    save$.subscribe((result) => {
      this.saving.set(false);
      if (!result.success) {
        this.formError.set(result.message);
        return;
      }
      this.showForm.set(false);
    });
  }

  toggleActive(code: string): void {
    this.couponService.toggleActive(code);
  }

  remove(code: string): void {
    this.couponService.delete(code);
  }

  isExpired(coupon: Coupon): boolean {
    return new Date(coupon.expiryDate) < new Date();
  }

  discountTypes: DiscountType[] = ['percentage', 'fixed'];
}
