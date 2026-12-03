import { Product } from './index';

export type FinanceEntryType = 'income' | 'expense';

export interface FinanceEntry {
  id: string;
  entryCode: string;
  type: FinanceEntryType;
  category: string;
  amount: number;
  description: string;
  referenceKey?: string;
  entryDate: string;
  createdAt: string;
}

export interface FinanceSummary {
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  receivableOrders: number;
}

export interface FinanceBreakdown {
  type: FinanceEntryType;
  category: string;
  total: number;
}

export type StockMovementType =
  | 'import'
  | 'export'
  | 'adjustment'
  | 'order_sale'
  | 'order_cancel';

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: StockMovementType;
  quantityChange: number;
  stockAfter: number;
  referenceCode?: string;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface InventorySummary {
  totalSkus: number;
  totalUnits: number;
  inventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  active: boolean;
  createdAt: string;
}

export type PurchaseOrderStatus = 'draft' | 'ordered' | 'received' | 'cancelled';

export interface PurchaseOrder {
  id: string;
  poCode: string;
  supplierId: string;
  supplierName: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitCost: number;
  }[];
  totalCost: number;
  status: PurchaseOrderStatus;
  note?: string;
  receivedAt?: string;
  createdAt: string;
}

export type EmployeeDepartment = 'Bán hàng' | 'Kho vận' | 'Kế toán' | 'CSKH' | 'Quản lý';
export type EmployeeStatus = 'active' | 'on_leave' | 'inactive';

export interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  departmentId?: string;
  department: string;
  divisionId?: string;
  division?: string;
  userId?: string;
  position: string;
  baseSalary: number;
  status: EmployeeStatus;
  joinedAt: string;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  active: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  active: boolean;
  divisionCount: number;
  employeeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DivisionItem {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  departmentName?: string;
  description?: string;
  active: boolean;
  employeeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MasterDataOverview {
  categories: CategoryItem[];
  departments: DepartmentItem[];
  divisions: DivisionItem[];
}

export type PayrollStatus = 'pending' | 'paid';

export interface PayrollRecord {
  id: string;
  month: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  baseSalary: number;
  bonus: number;
  deduction: number;
  netSalary: number;
  status: PayrollStatus;
  paidAt?: string;
  createdAt: string;
}

export type CustomerSegment = 'new' | 'regular' | 'vip';

export interface CrmCustomer {
  email: string;
  name: string;
  phone: string;
  hasAccount: boolean;
  orderCount: number;
  totalSpent: number;
  segment: CustomerSegment;
  tags: string[];
  notes: string;
  lastOrderAt?: string;
  lastContactAt?: string;
}

export type ShipmentCarrier = 'GHN' | 'GHTK' | 'Viettel Post' | 'J&T Express' | 'Nội bộ';
export type ShipmentStatus = 'ready' | 'picked_up' | 'in_transit' | 'delivered' | 'returned';

export interface Shipment {
  id: string;
  trackingCode: string;
  orderId: string;
  orderCode: string;
  carrier: ShipmentCarrier;
  recipientName: string;
  recipientPhone: string;
  address: string;
  shippingFee: number;
  codAmount: number;
  status: ShipmentStatus;
  note?: string;
  updatedAt: string;
  createdAt: string;
}

export interface PendingShipmentOrder {
  id: string;
  orderCode: string;
  customerName: string;
  phone: string;
  address: string;
  total: number;
  paymentMethod: 'cod' | 'bank_transfer';
}

export interface InventoryResponse {
  summary: InventorySummary;
  products: Product[];
  movements: StockMovement[];
}
