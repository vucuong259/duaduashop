import { Building, FolderTree, GitBranch, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { masterDataApi } from '../../../services/erpApi';
import { CategoryItem, DepartmentItem, DivisionItem } from '../../../types/erp';

interface MasterDataModuleProps {
  onProductsChanged: () => void;
  onNotify: (message: string) => void;
}

export function MasterDataModule({ onProductsChanged, onNotify }: MasterDataModuleProps) {
  const [tab, setTab] = useState<'categories' | 'departments' | 'divisions'>('categories');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [divisions, setDivisions] = useState<DivisionItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Category form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catParentId, setCatParentId] = useState('');

  // Department form
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');

  // Division form
  const [divCode, setDivCode] = useState('');
  const [divName, setDivName] = useState('');
  const [divDeptId, setDivDeptId] = useState('');
  const [divDesc, setDivDesc] = useState('');

  const loadMasterData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await masterDataApi.getOverview();
      setCategories(res.categories);
      setDepartments(res.departments);
      setDivisions(res.divisions);
      if (res.departments.length > 0 && !divDeptId) {
        setDivDeptId(res.departments[0].id);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được danh mục chuẩn.');
    } finally {
      setLoading(false);
    }
  }, [onNotify, divDeptId]);

  useEffect(() => {
    loadMasterData();
  }, [loadMasterData]);

  async function handleCreateCategory(e: FormEvent) {
    e.preventDefault();
    try {
      await masterDataApi.createCategory({
        name: catName,
        description: catDesc || undefined,
        parentId: catParentId || null,
      });
      setCatName('');
      setCatDesc('');
      setCatParentId('');
      await loadMasterData();
      onProductsChanged();
      onNotify('Đã thêm danh mục sản phẩm mới.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thêm được danh mục.');
    }
  }

  async function handleDeleteCategory(c: CategoryItem) {
    if (!window.confirm(`Xóa danh mục "${c.name}"?`)) return;
    try {
      await masterDataApi.deleteCategory(c.id);
      await loadMasterData();
      onProductsChanged();
      onNotify(`Đã xóa danh mục "${c.name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa danh mục.');
    }
  }

  async function handleCreateDepartment(e: FormEvent) {
    e.preventDefault();
    try {
      await masterDataApi.createDepartment({
        code: deptCode,
        name: deptName,
        description: deptDesc || undefined,
      });
      setDeptCode('');
      setDeptName('');
      setDeptDesc('');
      await loadMasterData();
      onNotify('Đã thêm phòng ban mới.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thêm được phòng ban.');
    }
  }

  async function handleDeleteDepartment(d: DepartmentItem) {
    if (!window.confirm(`Xóa phòng ban "${d.name}"?`)) return;
    try {
      await masterDataApi.deleteDepartment(d.id);
      await loadMasterData();
      onNotify(`Đã xóa phòng ban "${d.name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa phòng ban.');
    }
  }

  async function handleCreateDivision(e: FormEvent) {
    e.preventDefault();
    try {
      await masterDataApi.createDivision({
        code: divCode,
        name: divName,
        departmentId: divDeptId,
        description: divDesc || undefined,
      });
      setDivCode('');
      setDivName('');
      setDivDesc('');
      await loadMasterData();
      onNotify('Đã thêm bộ phận trực thuộc.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thêm được bộ phận.');
    }
  }

  async function handleDeleteDivision(div: DivisionItem) {
    if (!window.confirm(`Xóa bộ phận "${div.name}"?`)) return;
    try {
      await masterDataApi.deleteDivision(div.id);
      await loadMasterData();
      onNotify(`Đã xóa bộ phận "${div.name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa bộ phận.');
    }
  }

  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="admin-section">
      <div className="section-header">
        <div>
          <h2>Danh mục chuẩn (Master Data)</h2>
          <p className="muted-text">
            Quản lý Category sản phẩm, Phòng ban &amp; Bộ phận liên kết khóa ngoại (ObjectId ref)
            với Sản phẩm, Nhân sự và Bảng lương
          </p>
        </div>
        <div className="tab-pills" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={tab === 'categories' ? 'active' : ''}
            onClick={() => setTab('categories')}
          >
            <FolderTree size={14} style={{ marginRight: 5, verticalAlign: 'text-bottom' }} />
            Category ({categories.length})
          </button>
          <button
            type="button"
            className={tab === 'departments' ? 'active' : ''}
            onClick={() => setTab('departments')}
          >
            <Building size={14} style={{ marginRight: 5, verticalAlign: 'text-bottom' }} />
            Phòng ban ({departments.length})
          </button>
          <button
            type="button"
            className={tab === 'divisions' ? 'active' : ''}
            onClick={() => setTab('divisions')}
          >
            <GitBranch size={14} style={{ marginRight: 5, verticalAlign: 'text-bottom' }} />
            Bộ phận ({divisions.length})
          </button>
        </div>
      </div>

      {tab === 'categories' && (
        <div className="admin-grid">
          <form onSubmit={handleCreateCategory} className="admin-card">
            <h3>Thêm Category sản phẩm</h3>
            <div className="form-group">
              <label htmlFor="cat-name">Tên danh mục</label>
              <input
                id="cat-name"
                required
                minLength={2}
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="VD: Thiết bị văn phòng"
              />
            </div>
            <div className="form-group">
              <label htmlFor="cat-parent">Danh mục cha (tùy chọn)</label>
              <select
                id="cat-parent"
                value={catParentId}
                onChange={(e) => setCatParentId(e.target.value)}
              >
                <option value="">— Danh mục gốc —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="cat-desc">Mô tả</label>
              <input
                id="cat-desc"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Mô tả ngắn..."
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full">
              <Plus size={16} />
              <span>Thêm Category</span>
            </button>
          </form>

          <div className="admin-card">
            <h3>Danh sách Category</h3>
            {loading ? (
              <p className="page-status">Đang tải...</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Tên &amp; Slug</th>
                      <th>Danh mục cha</th>
                      <th>Số sản phẩm</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <strong>{c.name}</strong>
                          <div>
                            <code>{c.slug}</code>
                          </div>
                        </td>
                        <td>{c.parentId ? categoryNameById.get(c.parentId) || '—' : 'Gốc'}</td>
                        <td>
                          <span className="stock-pill in-stock">{c.productCount} sp</span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => handleDeleteCategory(c)}
                            title="Xóa danh mục"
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
      )}

      {tab === 'departments' && (
        <div className="admin-grid">
          <form onSubmit={handleCreateDepartment} className="admin-card">
            <h3>Thêm Phòng ban</h3>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="dept-code">Mã phòng ban</label>
                <input
                  id="dept-code"
                  required
                  value={deptCode}
                  onChange={(e) =>
                    setDeptCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                  }
                  placeholder="PB-MKT"
                />
              </div>
              <div className="form-group">
                <label htmlFor="dept-name">Tên phòng ban</label>
                <input
                  id="dept-name"
                  required
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  placeholder="Marketing"
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="dept-desc">Chức năng / Mô tả</label>
              <input
                id="dept-desc"
                value={deptDesc}
                onChange={(e) => setDeptDesc(e.target.value)}
                placeholder="Quảng cáo, Landing Page, Khuyến mãi..."
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full">
              <Plus size={16} />
              <span>Thêm Phòng ban</span>
            </button>
          </form>

          <div className="admin-card">
            <h3>Cơ cấu Phòng ban</h3>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Tên phòng ban</th>
                    <th>Bộ phận</th>
                    <th>Nhân sự</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {departments.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <code>{d.code}</code>
                      </td>
                      <td>
                        <strong>{d.name}</strong>
                        {d.description && (
                          <div>
                            <small className="muted-text">{d.description}</small>
                          </div>
                        )}
                      </td>
                      <td>{d.divisionCount} bộ phận</td>
                      <td>
                        <span className="stock-pill in-stock">{d.employeeCount} NV</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => handleDeleteDepartment(d)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'divisions' && (
        <div className="admin-grid">
          <form onSubmit={handleCreateDivision} className="admin-card">
            <h3>Thêm Bộ phận (thuộc Phòng ban)</h3>
            <div className="form-group">
              <label htmlFor="div-dept">Phòng ban chủ quản</label>
              <select
                id="div-dept"
                required
                value={divDeptId}
                onChange={(e) => setDivDeptId(e.target.value)}
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="div-code">Mã bộ phận</label>
                <input
                  id="div-code"
                  required
                  value={divCode}
                  onChange={(e) =>
                    setDivCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                  }
                  placeholder="BP-ADS"
                />
              </div>
              <div className="form-group">
                <label htmlFor="div-name">Tên bộ phận</label>
                <input
                  id="div-name"
                  required
                  value={divName}
                  onChange={(e) => setDivName(e.target.value)}
                  placeholder="Chạy quảng cáo"
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="div-desc">Mô tả</label>
              <input
                id="div-desc"
                value={divDesc}
                onChange={(e) => setDivDesc(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full">
              <Plus size={16} />
              <span>Thêm Bộ phận</span>
            </button>
          </form>

          <div className="admin-card">
            <h3>Danh sách Bộ phận</h3>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Tên bộ phận</th>
                    <th>Thuộc phòng ban</th>
                    <th>Nhân sự</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {divisions.map((div) => (
                    <tr key={div.id}>
                      <td>
                        <code>{div.code}</code>
                      </td>
                      <td>
                        <strong>{div.name}</strong>
                      </td>
                      <td>{div.departmentName || '—'}</td>
                      <td>
                        <span className="stock-pill in-stock">{div.employeeCount} NV</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => handleDeleteDivision(div)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
