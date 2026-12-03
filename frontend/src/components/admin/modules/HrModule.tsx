import { CheckCircle2, Plus, Trash2, UserPlus } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { hrApi, masterDataApi } from '../../../services/erpApi';
import {
  DepartmentItem,
  DivisionItem,
  Employee,
  EmployeeStatus,
  PayrollRecord,
} from '../../../types/erp';
import { formatCurrency } from '../../../utils/format';

interface HrModuleProps {
  onNotify: (message: string) => void;
}


const EMP_STATUS_LABELS: Record<EmployeeStatus, string> = {
  active: 'Đang làm việc',
  on_leave: 'Nghỉ phép',
  inactive: 'Đã nghỉ',
};

function currentMonthValue(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function HrModule({ onNotify }: HrModuleProps) {
  const [tab, setTab] = useState<'employees' | 'payroll'>('employees');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrolls, setPayrolls] = useState<PayrollRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Employee form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [divisionId, setDivisionId] = useState('');
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [divisions, setDivisions] = useState<DivisionItem[]>([]);
  const [position, setPosition] = useState('');
  const [baseSalary, setBaseSalary] = useState('10000000');

  // Payroll form
  const [month, setMonth] = useState(currentMonthValue);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [bonus, setBonus] = useState('0');
  const [deduction, setDeduction] = useState('0');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, payRes, mdRes] = await Promise.all([
        hrApi.getEmployees(),
        hrApi.getPayroll(),
        masterDataApi.getOverview(),
      ]);
      setEmployees(empRes.employees);
      setPayrolls(payRes.payrolls);
      const activeDepts = mdRes.departments.filter((d) => d.active);
      const activeDivs = mdRes.divisions.filter((d) => d.active);
      setDepartments(activeDepts);
      setDivisions(activeDivs);
      if (activeDepts.length > 0) {
        setDepartmentId((prev) => {
          const validDept = activeDepts.some((d) => d.id === prev) ? prev : activeDepts[0].id;
          setDivisionId((prevDiv) => {
            const matchesDept = activeDivs.some(
              (div) => div.id === prevDiv && div.departmentId === validDept,
            );
            if (matchesDept) return prevDiv;
            return activeDivs.find((div) => div.departmentId === validDept)?.id || '';
          });
          return validDept;
        });
      }
      if (empRes.employees.length > 0 && !selectedEmployeeId) {
        setSelectedEmployeeId(empRes.employees[0].id);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được dữ liệu nhân sự.');
    } finally {
      setLoading(false);
    }
  }, [onNotify, selectedEmployeeId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateEmployee(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await hrApi.createEmployee({
        fullName,
        email,
        phone,
        departmentId,
        divisionId: divisionId || undefined,
        position,
        baseSalary: Number(baseSalary),
        status: 'active',
      });
      setEmployees((prev) => [res.employee, ...prev]);
      setFullName('');
      setEmail('');
      setPhone('');
      setPosition('');
      onNotify(`Đã thêm nhân viên "${res.employee.fullName}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thêm được nhân viên.');
    }
  }

  async function handleStatusChange(empId: string, status: EmployeeStatus) {
    try {
      const res = await hrApi.updateEmployeeStatus(empId, status);
      setEmployees((prev) => prev.map((e) => (e.id === empId ? res.employee : e)));
      onNotify(`Đã cập nhật trạng thái nhân viên ${res.employee.fullName}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không cập nhật được trạng thái.');
    }
  }

  async function handleDeleteEmployee(emp: Employee) {
    if (!window.confirm(`Xóa hồ sơ nhân viên "${emp.fullName}"?`)) return;
    try {
      await hrApi.deleteEmployee(emp.id);
      setEmployees((prev) => prev.filter((e) => e.id !== emp.id));
      onNotify(`Đã xóa "${emp.fullName}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa nhân viên.');
    }
  }

  async function handleCreatePayroll(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await hrApi.createPayroll({
        month,
        employeeId: selectedEmployeeId,
        bonus: Number(bonus),
        deduction: Number(deduction),
      });
      setPayrolls((prev) => [res.payroll, ...prev]);
      setBonus('0');
      setDeduction('0');
      onNotify(`Đã lập phiếu lương tháng ${month} cho ${res.payroll.employeeName}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không lập được phiếu lương.');
    }
  }

  async function handlePaySalary(record: PayrollRecord) {
    try {
      const res = await hrApi.payPayroll(record.id);
      setPayrolls((prev) => prev.map((p) => (p.id === record.id ? res.payroll : p)));
      onNotify(`Đã chi lương cho ${record.employeeName} và tự động ghi vào Kế toán tài chính.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thanh toán được lương.');
    }
  }

  return (
    <div className="admin-section">
      <div className="section-header">
        <div>
          <h2>Quản lý nhân sự (HRM)</h2>
          <p className="muted-text">
            Quản lý hồ sơ nhân viên, phòng ban và tính lương — khi bấm &quot;Chi lương&quot; sẽ tự
            ghi chi phí vào Kế toán tài chính
          </p>
        </div>
        <div className="tab-pills" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={tab === 'employees' ? 'active' : ''}
            onClick={() => setTab('employees')}
          >
            Nhân viên ({employees.length})
          </button>
          <button
            type="button"
            className={tab === 'payroll' ? 'active' : ''}
            onClick={() => setTab('payroll')}
          >
            Bảng lương ({payrolls.length})
          </button>
        </div>
      </div>

      {tab === 'employees' ? (
        <div className="admin-grid">
          <form onSubmit={handleCreateEmployee} className="admin-card">
            <h3>Thêm nhân viên mới</h3>
            <div className="form-group">
              <label htmlFor="hr-name">Họ và tên</label>
              <input
                id="hr-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn B"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="hr-email">Email</label>
                <input
                  id="hr-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="hr-phone">Số điện thoại</label>
                <input
                  id="hr-phone"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="hr-dept">Phòng ban</label>
                <select
                  id="hr-dept"
                  required
                  value={departmentId}
                  onChange={(e) => {
                    const nextDeptId = e.target.value;
                    setDepartmentId(nextDeptId);
                    const firstDiv = divisions.find((d) => d.departmentId === nextDeptId);
                    setDivisionId(firstDiv?.id || '');
                  }}
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="hr-div">Bộ phận</label>
                <select
                  id="hr-div"
                  value={divisionId}
                  onChange={(e) => setDivisionId(e.target.value)}
                >
                  <option value="">-- Không chọn --</option>
                  {divisions
                    .filter((div) => div.departmentId === departmentId)
                    .map((div) => (
                      <option key={div.id} value={div.id}>
                        {div.name} ({div.code})
                      </option>
                    ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="hr-pos">Chức vụ</label>
                <input
                  id="hr-pos"
                  required
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="Nhân viên kinh doanh"
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="hr-salary">Lương cơ bản (VNĐ)</label>
              <input
                id="hr-salary"
                type="number"
                min={0}
                required
                value={baseSalary}
                onChange={(e) => setBaseSalary(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full">
              <UserPlus size={16} />
              <span>Thêm nhân viên</span>
            </button>
          </form>

          <div className="admin-card">
            <h3>Danh sách nhân sự</h3>
            {loading ? (
              <p className="page-status">Đang tải...</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Mã &amp; Họ tên</th>
                      <th>Phòng ban</th>
                      <th>Lương cơ bản</th>
                      <th>Trạng thái</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((emp) => (
                      <tr key={emp.id}>
                        <td>
                          <strong>
                            {emp.employeeCode} — {emp.fullName}
                          </strong>
                          <div>
                            <small>
                              {emp.position} • {emp.phone}
                            </small>
                          </div>
                        </td>
                        <td>
                          <div>{emp.department}</div>
                          {emp.division && (
                            <div className="muted-text" style={{ fontSize: '0.8em' }}>
                              Bộ phận: {emp.division}
                            </div>
                          )}
                        </td>
                        <td>{formatCurrency(emp.baseSalary)}</td>
                        <td>
                          <select
                            value={emp.status}
                            onChange={(e) =>
                              handleStatusChange(emp.id, e.target.value as EmployeeStatus)
                            }
                          >
                            {Object.entries(EMP_STATUS_LABELS).map(([val, label]) => (
                              <option key={val} value={val}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => handleDeleteEmployee(emp)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="admin-grid">
          <form onSubmit={handleCreatePayroll} className="admin-card">
            <h3>Lập phiếu lương</h3>
            <div className="form-group">
              <label htmlFor="pay-month">Tháng lương</label>
              <input
                id="pay-month"
                type="month"
                required
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="pay-emp">Nhân viên</label>
              <select
                id="pay-emp"
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.employeeCode} — {emp.fullName} ({formatCurrency(emp.baseSalary)})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="pay-bonus">Thưởng / Phụ cấp</label>
                <input
                  id="pay-bonus"
                  type="number"
                  min={0}
                  value={bonus}
                  onChange={(e) => setBonus(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="pay-deduct">Khấu trừ</label>
                <input
                  id="pay-deduct"
                  type="number"
                  min={0}
                  value={deduction}
                  onChange={(e) => setDeduction(e.target.value)}
                />
              </div>
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={employees.length === 0}
            >
              <Plus size={16} />
              <span>Tạo phiếu lương</span>
            </button>
          </form>

          <div className="admin-card">
            <h3>Bảng lương theo tháng</h3>
            {payrolls.length === 0 ? (
              <p className="muted-text">Chưa có phiếu lương nào.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Tháng</th>
                      <th>Nhân viên</th>
                      <th>Thực lĩnh</th>
                      <th>Trạng thái</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {payrolls.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.month}</strong>
                        </td>
                        <td>
                          {p.employeeCode} — {p.employeeName}
                        </td>
                        <td>
                          <strong>{formatCurrency(p.netSalary)}</strong>
                        </td>
                        <td>
                          <span
                            className={`status-badge ${
                              p.status === 'paid' ? 'status-delivered' : 'status-pending'
                            }`}
                          >
                            {p.status === 'paid' ? 'Đã chi' : 'Chờ chi'}
                          </span>
                        </td>
                        <td>
                          {p.status === 'pending' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handlePaySalary(p)}
                            >
                              <CheckCircle2 size={14} />
                              <span>Chi lương</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
