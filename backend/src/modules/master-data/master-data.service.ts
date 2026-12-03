import mongoose from 'mongoose';
import { ConflictException, Injectable, NotFoundException } from '../../core';
import { CategoryModel, serializeCategory } from '../../models/Category';
import { DepartmentModel, serializeDepartment } from '../../models/Department';
import { DivisionModel, serializeDivision } from '../../models/Division';
import { EmployeeModel } from '../../models/Employee';
import { ProductModel } from '../../models/Product';
import {
  CreateCategoryDto,
  CreateDepartmentDto,
  CreateDivisionDto,
  UpdateCategoryDto,
  UpdateDepartmentDto,
  UpdateDivisionDto,
} from './master-data.dto';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class MasterDataService {
  async getOverview() {
    const [categories, departments, divisions, prodCounts, empDeptCounts, empDivCounts] =
      await Promise.all([
        CategoryModel.find().sort({ name: 1 }),
        DepartmentModel.find().sort({ name: 1 }),
        DivisionModel.find().sort({ departmentName: 1, name: 1 }),
        ProductModel.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
          { $match: { categoryId: { $exists: true, $ne: null } } },
          { $group: { _id: '$categoryId', count: { $sum: 1 } } },
        ]),
        EmployeeModel.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
          { $match: { departmentId: { $exists: true, $ne: null } } },
          { $group: { _id: '$departmentId', count: { $sum: 1 } } },
        ]),
        EmployeeModel.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
          { $match: { divisionId: { $exists: true, $ne: null } } },
          { $group: { _id: '$divisionId', count: { $sum: 1 } } },
        ]),
      ]);

    const prodCountMap = new Map(prodCounts.map((r) => [r._id.toString(), r.count]));
    const empDeptMap = new Map(empDeptCounts.map((r) => [r._id.toString(), r.count]));
    const empDivMap = new Map(empDivCounts.map((r) => [r._id.toString(), r.count]));

    const divCountByDept = new Map<string, number>();
    for (const d of divisions) {
      const deptKey = d.departmentId.toString();
      divCountByDept.set(deptKey, (divCountByDept.get(deptKey) || 0) + 1);
    }

    return {
      categories: categories.map((c) => {
        const s = serializeCategory(c);
        return { ...s, productCount: prodCountMap.get(s.id) || 0 };
      }),
      departments: departments.map((d) => {
        const s = serializeDepartment(d);
        return {
          ...s,
          divisionCount: divCountByDept.get(s.id) || 0,
          employeeCount: empDeptMap.get(s.id) || 0,
        };
      }),
      divisions: divisions.map((div) => {
        const s = serializeDivision(div);
        return { ...s, employeeCount: empDivMap.get(s.id) || 0 };
      }),
    };
  }

  // --- Categories ---
  async createCategory(dto: CreateCategoryDto) {
    const slug = slugify(dto.name);
    const exists = await CategoryModel.exists({ $or: [{ name: dto.name }, { slug }] });
    if (exists) {
      throw new ConflictException(`Danh mục "${dto.name}" đã tồn tại.`);
    }

    const parentId =
      dto.parentId && mongoose.isValidObjectId(dto.parentId)
        ? new mongoose.Types.ObjectId(dto.parentId)
        : undefined;

    const created = await CategoryModel.create({
      name: dto.name,
      slug,
      description: dto.description,
      parentId,
      active: dto.active,
    });
    return serializeCategory(created);
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy danh mục.');
    }

    const update: Record<string, unknown> = {};
    if (dto.name !== undefined) {
      update.name = dto.name;
      update.slug = slugify(dto.name);
    }
    if (dto.description !== undefined) update.description = dto.description;
    if (dto.active !== undefined) update.active = dto.active;
    if (dto.parentId === null || dto.parentId === '') {
      update.$unset = { parentId: 1 };
    } else if (dto.parentId && mongoose.isValidObjectId(dto.parentId)) {
      update.parentId = new mongoose.Types.ObjectId(dto.parentId);
    }

    const { $unset, ...setFields } = update;
    const query: Record<string, unknown> = { $set: setFields };
    if ($unset) query.$unset = $unset;

    const updated = await CategoryModel.findByIdAndUpdate(id, query, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy danh mục.');
    }

    // Cascade category name change to linked products
    if (dto.name !== undefined) {
      await ProductModel.updateMany({ categoryId: updated._id }, { $set: { category: updated.name } });
    }

    return serializeCategory(updated);
  }

  async deleteCategory(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy danh mục.');
    }
    const linkedProducts = await ProductModel.countDocuments({ categoryId: id });
    if (linkedProducts > 0) {
      throw new ConflictException(
        `Không thể xóa danh mục vì vẫn còn ${linkedProducts} sản phẩm liên kết.`
      );
    }
    const deleted = await CategoryModel.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy danh mục.');
    }
  }

  // --- Departments ---
  async createDepartment(dto: CreateDepartmentDto) {
    const exists = await DepartmentModel.exists({
      $or: [{ code: dto.code }, { name: dto.name }],
    });
    if (exists) {
      throw new ConflictException(`Phòng ban "${dto.code}" hoặc "${dto.name}" đã tồn tại.`);
    }
    const created = await DepartmentModel.create(dto);
    return serializeDepartment(created);
  }

  async updateDepartment(id: string, dto: UpdateDepartmentDto) {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy phòng ban.');
    }
    const updated = await DepartmentModel.findByIdAndUpdate(id, dto, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy phòng ban.');
    }

    if (dto.name !== undefined) {
      await Promise.all([
        DivisionModel.updateMany(
          { departmentId: updated._id },
          { $set: { departmentName: updated.name } }
        ),
        EmployeeModel.updateMany(
          { departmentId: updated._id },
          { $set: { department: updated.name } }
        ),
      ]);
    }

    return serializeDepartment(updated);
  }

  async deleteDepartment(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy phòng ban.');
    }
    const [divCount, empCount] = await Promise.all([
      DivisionModel.countDocuments({ departmentId: id }),
      EmployeeModel.countDocuments({ departmentId: id }),
    ]);
    if (divCount > 0 || empCount > 0) {
      throw new ConflictException(
        `Không thể xóa phòng ban vì đang có ${divCount} bộ phận và ${empCount} nhân viên liên kết.`
      );
    }
    const deleted = await DepartmentModel.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy phòng ban.');
    }
  }

  // --- Divisions ---
  async createDivision(dto: CreateDivisionDto) {
    if (!mongoose.isValidObjectId(dto.departmentId)) {
      throw new NotFoundException('Phòng ban chủ quản không tồn tại.');
    }
    const department = await DepartmentModel.findById(dto.departmentId);
    if (!department) {
      throw new NotFoundException('Phòng ban chủ quản không tồn tại.');
    }

    const exists = await DivisionModel.exists({
      $or: [{ code: dto.code }, { departmentId: department._id, name: dto.name }],
    });
    if (exists) {
      throw new ConflictException('Mã hoặc tên bộ phận đã tồn tại trong phòng ban này.');
    }

    const created = await DivisionModel.create({
      code: dto.code,
      name: dto.name,
      departmentId: department._id,
      departmentName: department.name,
      description: dto.description,
      active: dto.active,
    });

    return serializeDivision(created);
  }

  async updateDivision(id: string, dto: UpdateDivisionDto) {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy bộ phận.');
    }

    const update: Record<string, unknown> = { ...dto };
    if (dto.departmentId) {
      if (!mongoose.isValidObjectId(dto.departmentId)) {
        throw new NotFoundException('Phòng ban chủ quản không tồn tại.');
      }
      const dept = await DepartmentModel.findById(dto.departmentId);
      if (!dept) {
        throw new NotFoundException('Phòng ban chủ quản không tồn tại.');
      }
      update.departmentId = dept._id;
      update.departmentName = dept.name;
    }

    const updated = await DivisionModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy bộ phận.');
    }

    if (dto.name !== undefined || dto.departmentId !== undefined) {
      await EmployeeModel.updateMany(
        { divisionId: updated._id },
        {
          $set: {
            division: updated.name,
            departmentId: updated.departmentId,
            department: updated.departmentName || '',
          },
        }
      );
    }

    return serializeDivision(updated);
  }

  async deleteDivision(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy bộ phận.');
    }
    const empCount = await EmployeeModel.countDocuments({ divisionId: id });
    if (empCount > 0) {
      throw new ConflictException(
        `Không thể xóa bộ phận vì đang có ${empCount} nhân viên trực thuộc.`
      );
    }
    const deleted = await DivisionModel.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy bộ phận.');
    }
  }
}
