import { RefreshCw, Truck } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { shippingApi } from '../../../services/erpApi';
import {
  PendingShipmentOrder,
  Shipment,
  ShipmentCarrier,
  ShipmentStatus,
} from '../../../types/erp';
import { formatCurrency, formatDate } from '../../../utils/format';

interface ShippingModuleProps {
  onNotify: (message: string) => void;
}

const CARRIERS: ShipmentCarrier[] = ['GHN', 'GHTK', 'Viettel Post', 'J&T Express', 'Nội bộ'];

const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  ready: 'Chờ lấy hàng',
  picked_up: 'Đã lấy hàng',
  in_transit: 'Đang trung chuyển',
  delivered: 'Giao thành công',
  returned: 'Hoàn trả',
};

export function ShippingModule({ onNotify }: ShippingModuleProps) {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [pendingOrders, setPendingOrders] = useState<PendingShipmentOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [carrier, setCarrier] = useState<ShipmentCarrier>('GHN');
  const [note, setNote] = useState('');

  const loadShipping = useCallback(async () => {
    setLoading(true);
    try {
      const res = await shippingApi.getOverview();
      setShipments(res.shipments);
      setPendingOrders(res.pendingOrders);
      if (res.pendingOrders.length > 0 && !selectedOrderId) {
        setSelectedOrderId(res.pendingOrders[0].id);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được dữ liệu vận chuyển.');
    } finally {
      setLoading(false);
    }
  }, [onNotify, selectedOrderId]);

  useEffect(() => {
    loadShipping();
  }, [loadShipping]);

  async function handleCreateShipment(e: FormEvent) {
    e.preventDefault();
    if (!selectedOrderId) return;
    try {
      const res = await shippingApi.createShipment({
        orderId: selectedOrderId,
        carrier,
        note,
      });
      setNote('');
      setSelectedOrderId('');
      await loadShipping();
      onNotify(`Đã tạo vận đơn ${res.shipment.trackingCode} qua ${res.shipment.carrier}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tạo được vận đơn.');
    }
  }

  async function handleStatusChange(shipmentId: string, status: ShipmentStatus) {
    try {
      const res = await shippingApi.updateStatus(shipmentId, status);
      setShipments((prev) => prev.map((s) => (s.id === shipmentId ? res.shipment : s)));
      onNotify(
        status === 'delivered'
          ? `Vận đơn ${res.shipment.trackingCode} giao thành công — đã đồng bộ đơn hàng & doanh thu!`
          : `Đã cập nhật trạng thái vận đơn ${res.shipment.trackingCode}.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không cập nhật được vận đơn.');
    }
  }

  return (
    <div className="admin-section">
      <div className="section-header">
        <div>
          <h2>Quản lý vận chuyển (Logistics)</h2>
          <p className="muted-text">
            Tạo vận đơn từ đơn hàng, gán đơn vị giao hàng và đồng bộ trạng thái giao thành công
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadShipping}>
          <RefreshCw size={14} />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="admin-grid">
        <form onSubmit={handleCreateShipment} className="admin-card">
          <h3>Tạo vận đơn mới</h3>
          {pendingOrders.length === 0 ? (
            <p className="muted-text">
              Hiện không có đơn hàng chờ tạo vận đơn (các đơn đều đã có vận đơn hoặc đã xử lý).
            </p>
          ) : (
            <>
              <div className="form-group">
                <label htmlFor="ship-order">Đơn hàng cần giao</label>
                <select
                  id="ship-order"
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                >
                  {pendingOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderCode} — {o.customerName} ({formatCurrency(o.total)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="ship-carrier">Đơn vị vận chuyển</label>
                <select
                  id="ship-carrier"
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value as ShipmentCarrier)}
                >
                  {CARRIERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="ship-note">Ghi chú giao hàng</label>
                <input
                  id="ship-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Cho kiểm tra hàng trước khi thanh toán"
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full">
                <Truck size={16} />
                <span>Phát hành vận đơn</span>
              </button>
            </>
          )}
        </form>

        <div className="admin-card">
          <h3>Danh sách vận đơn ({shipments.length})</h3>
          {loading ? (
            <p className="page-status">Đang tải...</p>
          ) : shipments.length === 0 ? (
            <p className="muted-text">Chưa có vận đơn nào.</p>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã vận đơn / Đơn</th>
                    <th>Đơn vị</th>
                    <th>Người nhận &amp; Địa chỉ</th>
                    <th>Thu hộ (COD)</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {shipments.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.trackingCode}</strong>
                        <div>
                          <small>Đơn: {s.orderCode}</small>
                        </div>
                        <div>
                          <small>{formatDate(s.createdAt)}</small>
                        </div>
                      </td>
                      <td>{s.carrier}</td>
                      <td>
                        <div>
                          <strong>{s.recipientName}</strong> ({s.recipientPhone})
                        </div>
                        <small>{s.address}</small>
                      </td>
                      <td>{s.codAmount > 0 ? formatCurrency(s.codAmount) : 'Đã thanh toán'}</td>
                      <td>
                        <select
                          value={s.status}
                          onChange={(e) =>
                            handleStatusChange(s.id, e.target.value as ShipmentStatus)
                          }
                        >
                          {Object.entries(SHIPMENT_STATUS_LABELS).map(([val, label]) => (
                            <option key={val} value={val}>
                              {label}
                            </option>
                          ))}
                        </select>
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
