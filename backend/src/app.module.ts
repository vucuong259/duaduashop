import { AppModuleDefinition } from './core';
import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { CouponsModule } from './modules/coupons/coupons.module';
import { CrmModule } from './modules/crm/crm.module';
import { FinanceModule } from './modules/finance/finance.module';
import { HrModule } from './modules/hr/hr.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { LandingPagesModule } from './modules/landing-pages/landing-pages.module';
import { MasterDataModule } from './modules/master-data/master-data.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ProductsModule } from './modules/products/products.module';
import { PurchasingModule } from './modules/purchasing/purchasing.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { ShippingModule } from './modules/shipping/shipping.module';

export class AppModule implements AppModuleDefinition {
  readonly imports: AppModuleDefinition[];

  constructor() {
    const financeModule = new FinanceModule();
    const couponsModule = new CouponsModule();

    this.imports = [
      financeModule,
      couponsModule,
      new AuthModule(),
      new ProductsModule(),
      new ReviewsModule(),
      new OrdersModule(financeModule.service, couponsModule.service),
      new AdminModule(),
      new MasterDataModule(),
      new LandingPagesModule(),
      new InventoryModule(),
      new PurchasingModule(financeModule.service),
      new HrModule(financeModule.service),
      new CrmModule(),
      new ShippingModule(financeModule.service),
    ];
  }
}
