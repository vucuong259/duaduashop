import {
  CategoryItem,
  CrmCustomer,
  CustomerSegment,
  DepartmentItem,
  DivisionItem,
  Employee,
  EmployeeStatus,
  FinanceBreakdown,
  FinanceEntry,
  FinanceEntryType,
  FinanceSummary,
  InventoryResponse,
  MasterDataOverview,
  PayrollRecord,
  PendingShipmentOrder,
  PurchaseOrder,
  PurchaseOrderStatus,
  Shipment,
  ShipmentCarrier,
  ShipmentStatus,
  StockMovement,
  Supplier,
} from '../types/erp';
import { Product } from '../types';
import { request } from './api';

export const financeApi = {
  getOverview(type?: FinanceEntryType) {
    const qs = type ? `?type=${type}` : '';
    return request<{
      summary: FinanceSummary;
      breakdown: FinanceBreakdown[];
      entries: FinanceEntry[];
    }>(`/erp/finance${qs}`);
  },
  createEntry(payload: {
    type: FinanceEntryType;
    category: string;
    amount: number;
    description: string;
  }) {
    return request<{ entry: FinanceEntry }>('/erp/finance', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  deleteEntry(id: string) {
    return request<{ message: string }>(`/erp/finance/${id}`, {
      method: 'DELETE',
    });
  },
};

export const inventoryApi = {
  getOverview() {
    return request<InventoryResponse>('/erp/inventory');
  },
  adjustStock(payload: {
    productId: string;
    type: 'import' | 'export' | 'adjustment';
    quantity: number;
    note: string;
  }) {
    return request<{ product: Product; movement: StockMovement }>('/erp/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const purchasingApi = {
  getSuppliers() {
    return request<{ suppliers: Supplier[] }>('/erp/purchasing/suppliers');
  },
  createSupplier(payload: {
    name: string;
    contactPerson: string;
    phone: string;
    email?: string;
    address?: string;
  }) {
    return request<{ supplier: Supplier }>('/erp/purchasing/suppliers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  deleteSupplier(id: string) {
    return request<{ message: string }>(`/erp/purchasing/suppliers/${id}`, {
      method: 'DELETE',
    });
  },
  getOrders() {
    return request<{ purchaseOrders: PurchaseOrder[] }>('/erp/purchasing/orders');
  },
  createOrder(payload: {
    supplierId: string;
    note?: string;
    items: { productId: string; quantity: number; unitCost: number }[];
  }) {
    return request<{ purchaseOrder: PurchaseOrder }>('/erp/purchasing/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateOrderStatus(id: string, status: PurchaseOrderStatus) {
    return request<{ purchaseOrder: PurchaseOrder }>(`/erp/purchasing/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
};

export const hrApi = {
  getEmployees() {
    return request<{ employees: Employee[] }>('/erp/hr/employees');
  },
  createEmployee(payload: {
    fullName: string;
    email: string;
    phone: string;
    departmentId: string;
    divisionId?: string;
    position: string;
    baseSalary: number;
    status: EmployeeStatus;
  }) {
    return request<{ employee: Employee }>('/erp/hr/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateEmployee(
    id: string,
    payload: Partial<{
      departmentId: string;
      divisionId: string | null;
      status: EmployeeStatus;
    }>
  ) {
    return request<{ employee: Employee }>(`/erp/hr/employees/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  updateEmployeeStatus(id: string, status: EmployeeStatus) {
    return request<{ employee: Employee }>(`/erp/hr/employees/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
  deleteEmployee(id: string) {
    return request<{ message: string }>(`/erp/hr/employees/${id}`, {
      method: 'DELETE',
    });
  },
  getPayroll(month?: string) {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    return request<{ payrolls: PayrollRecord[] }>(`/erp/hr/payroll${qs}`);
  },
  createPayroll(payload: {
    month: string;
    employeeId: string;
    bonus: number;
    deduction: number;
  }) {
    return request<{ payroll: PayrollRecord }>('/erp/hr/payroll', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  payPayroll(id: string) {
    return request<{ payroll: PayrollRecord }>(`/erp/hr/payroll/${id}/pay`, {
      method: 'PATCH',
    });
  },
};

export const crmApi = {
  getCustomers() {
    return request<{ customers: CrmCustomer[] }>('/erp/crm/customers');
  },
  updateCustomer(
    email: string,
    payload: {
      segment?: CustomerSegment;
      tags?: string[];
      notes?: string;
      markContacted?: boolean;
    }
  ) {
    return request<{ profile: Partial<CrmCustomer> }>(
      `/erp/crm/customers/${encodeURIComponent(email)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    );
  },
};

export const shippingApi = {
  getOverview() {
    return request<{ shipments: Shipment[]; pendingOrders: PendingShipmentOrder[] }>(
      '/erp/shipping'
    );
  },
  createShipment(payload: {
    orderId: string;
    carrier: ShipmentCarrier;
    note?: string;
  }) {
    return request<{ shipment: Shipment }>('/erp/shipping', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateStatus(id: string, status: ShipmentStatus, note?: string) {
    return request<{ shipment: Shipment }>(`/erp/shipping/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    });
  },
};

export const masterDataApi = {
  getOverview() {
    return request<MasterDataOverview>('/erp/master-data');
  },
  createCategory(payload: { name: string; description?: string; parentId?: string | null }) {
    return request<{ category: CategoryItem }>('/erp/master-data/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateCategory(id: string, payload: Partial<{ name: string; description: string; active: boolean }>) {
    return request<{ category: CategoryItem }>(`/erp/master-data/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteCategory(id: string) {
    return request<{ message: string }>(`/erp/master-data/categories/${id}`, {
      method: 'DELETE',
    });
  },
  createDepartment(payload: { code: string; name: string; description?: string }) {
    return request<{ department: DepartmentItem }>('/erp/master-data/departments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateDepartment(id: string, payload: Partial<{ name: string; description: string; active: boolean }>) {
    return request<{ department: DepartmentItem }>(`/erp/master-data/departments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteDepartment(id: string) {
    return request<{ message: string }>(`/erp/master-data/departments/${id}`, {
      method: 'DELETE',
    });
  },
  createDivision(payload: {
    code: string;
    name: string;
    departmentId: string;
    description?: string;
  }) {
    return request<{ division: DivisionItem }>('/erp/master-data/divisions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateDivision(
    id: string,
    payload: Partial<{ name: string; departmentId: string; description: string; active: boolean }>
  ) {
    return request<{ division: DivisionItem }>(`/erp/master-data/divisions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteDivision(id: string) {
    return request<{ message: string }>(`/erp/master-data/divisions/${id}`, {
      method: 'DELETE',
    });
  },
};
