import { ArrowDownLeft, ArrowUpRight, Download, Plus, Trash2, Wallet } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { financeApi } from '../../../services/erpApi';
import {
  FinanceBreakdown,
  FinanceEntry,
  FinanceEntryType,
  FinanceSummary,
} from '../../../types/erp';
import { downloadCsv } from '../../../utils/exportCsv';
import { formatCurrency, formatDate } from '../../../utils/format';

interface FinanceModuleProps {
  onNotify: (message: string) => void;
}

export function FinanceModule({ onNotify }: FinanceModuleProps) {
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [breakdown, setBreakdown] = useState<FinanceBreakdown[]>([]);
  const [entries, setEntries] = useState<FinanceEntry[]>([]);
  const [typeFilter, setTypeFilter] = useState<FinanceEntryType | 'all'>('all');
  const [loading, setLoading] = useState(true);

  const [entryType, setEntryType] = useState<FinanceEntryType>('expense');
  const [category, setCategory] = useState('Vận hành');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadFinance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await financeApi.getOverview(typeFilter === 'all' ? undefined : typeFilter);
      setSummary(res.summary);
      setBreakdown(res.breakdown);
      setEntries(res.entries);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được sổ kế toán.');
    } finally {
      setLoading(false);
    }
  }, [onNotify, typeFilter]);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  async function handleCreateEntry(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await financeApi.createEntry({
        type: entryType,
        category,
        amount: Number(amount),
        description,
      });
      setAmount('');
      setDescription('');
      await loadFinance();
      onNotify('Đã ghi nhận phiếu thu/chi.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tạo phiếu.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entry: FinanceEntry) {
    if (!window.confirm(`Xóa bút toán ${entry.entryCode}?`)) return;
    try {
      await financeApi.deleteEntry(entry.id);
      await loadFinance();
      onNotify(`Đã xóa ${entry.entryCode}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa bút toán.');
    }
  }

  return (
    <div className="admin-section">
      <div className="section-header">
        <div>
          <h2>Kế toán tài chính</h2>
          <p className="muted-text">
            Tổng hợp dòng tiền thu/chi, lợi nhuận ròng và tự đồng bộ từ bán hàng, nhập hàng, chi
            lương
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadCsv(
                `duaduashop-finance-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Mã phiếu', 'Loại', 'Khoản mục', 'Số tiền', 'Diễn giải', 'Ngày ghi sổ'],
                entries.map((e) => [
                  e.entryCode,
                  e.type === 'income' ? 'Thu' : 'Chi',
                  e.category,
                  e.amount,
                  e.description,
                  e.entryDate,
                ])
              )
            }
          >
            <Download size={14} />
            <span>Xuất CSV</span>
          </button>
          <div className="tab-pills" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={typeFilter === 'all' ? 'active' : ''}
            onClick={() => setTypeFilter('all')}
          >
            Tất cả
          </button>
          <button
            type="button"
            className={typeFilter === 'income' ? 'active' : ''}
            onClick={() => setTypeFilter('income')}
          >
            Khoản thu
          </button>
          <button
            type="button"
            className={typeFilter === 'expense' ? 'active' : ''}
            onClick={() => setTypeFilter('expense')}
          >
            Khoản chi
          </button>
        </div>
        </div>
      </div>

      {summary && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-icon kpi-green">
              <ArrowDownLeft size={20} />
            </div>
            <div>
              <span>Tổng thu đã ghi nhận</span>
              <strong>{formatCurrency(summary.totalIncome)}</strong>
              <small>Đơn đang giao/chờ thu: {formatCurrency(summary.receivableOrders)}</small>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon kpi-amber">
              <ArrowUpRight size={20} />
            </div>
            <div>
              <span>Tổng chi đã ghi nhận</span>
              <strong>{formatCurrency(summary.totalExpense)}</strong>
              <small>Nhập hàng, lương & vận hành</small>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon kpi-blue">
              <Wallet size={20} />
            </div>
            <div>
              <span>Lợi nhuận ròng (Thu - Chi)</span>
              <strong
                style={{ color: summary.netProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}
              >
                {formatCurrency(summary.netProfit)}
              </strong>
              <small>Cập nhật theo thời gian thực</small>
            </div>
          </div>
        </div>
      )}

      <div className="admin-grid">
        <form onSubmit={handleCreateEntry} className="admin-card">
          <h3>Lập phiếu Thu / Chi</h3>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="fin-type">Loại phiếu</label>
              <select
                id="fin-type"
                value={entryType}
                onChange={(e) => {
                  const next = e.target.value as FinanceEntryType;
                  setEntryType(next);
                  setCategory(next === 'income' ? 'Bán hàng' : 'Vận hành');
                }}
              >
                <option value="income">Phiếu Thu (+)</option>
                <option value="expense">Phiếu Chi (-)</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="fin-cat">Khoản mục</label>
              <input
                id="fin-cat"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="VD: Quảng cáo, Vận hành..."
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="fin-amount">Số tiền (VNĐ)</label>
            <input
              id="fin-amount"
              type="number"
              min={1000}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="1500000"
            />
          </div>

          <div className="form-group">
            <label htmlFor="fin-desc">Diễn giải chi tiết</label>
            <input
              id="fin-desc"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="VD: Chạy quảng cáo Facebook tuần 1"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
            <Plus size={16} />
            <span>{saving ? 'Đang lưu...' : 'Ghi sổ kế toán'}</span>
          </button>

          {breakdown.length > 0 && (
            <div className="admin-subcard" style={{ marginTop: '1rem' }}>
              <h4>Cơ cấu theo khoản mục</h4>
              <ul className="low-stock-list">
                {breakdown.map((b) => (
                  <li key={`${b.type}-${b.category}`}>
                    <span>
                      {b.type === 'income' ? 'Thu' : 'Chi'} • {b.category}
                    </span>
                    <strong
                      style={{ color: b.type === 'income' ? 'var(--success)' : 'var(--danger)' }}
                    >
                      {formatCurrency(b.total)}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>

        <div className="admin-card">
          <h3>Sổ nhật ký thu chi ({entries.length})</h3>
          {loading ? (
            <p className="page-status">Đang tải...</p>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã phiếu</th>
                    <th>Khoản mục</th>
                    <th>Diễn giải</th>
                    <th>Số tiền</th>
                    <th>Ngày</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {entries.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.entryCode}</strong>
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            item.type === 'income' ? 'status-delivered' : 'status-cancelled'
                          }`}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td>{item.description}</td>
                      <td>
                        <strong
                          style={{
                            color: item.type === 'income' ? 'var(--success)' : 'var(--danger)',
                          }}
                        >
                          {item.type === 'income' ? '+' : '-'}
                          {formatCurrency(item.amount)}
                        </strong>
                      </td>
                      <td>{formatDate(item.entryDate)}</td>
                      <td>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => handleDelete(item)}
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
    </div>
  );
}
