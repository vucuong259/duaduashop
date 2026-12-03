import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '../../core';
import { DepartmentModel } from '../../models/Department';
import { DivisionModel } from '../../models/Division';
import { EmployeeModel, serializeEmployee } from '../../models/Employee';
import { PayrollModel, serializePayroll } from '../../models/Payroll';
import { FinanceService } from '../finance/finance.service';
import { CreateEmployeeDto, CreatePayrollDto, UpdateEmployeeDto } from './hr.dto';

@Injectable()
export class HrService {
  constructor(private readonly financeService: FinanceService) {}

  private async resolveOrgRefs(
    departmentId?: string,
    departmentName?: string,
    divisionId?: string | null
  ): Promise<{
    departmentId: mongoose.Types.ObjectId;
    department: string;
    divisionId?: mongoose.Types.ObjectId;
    division?: string;
  }> {
    let dept = null;
    if (departmentId) {
      if (!mongoose.isValidObjectId(departmentId)) {
        throw new NotFoundException('Phòng ban không tồn tại.');
      }
      dept = await DepartmentModel.findById(departmentId);
      if (!dept) throw new NotFoundException('Phòng ban không tồn tại.');
    } else if (departmentName?.trim()) {
      dept = await DepartmentModel.findOne({ name: departmentName.trim() });
    }

    let div = null;
    if (divisionId) {
      if (!mongoose.isValidObjectId(divisionId)) {
        throw new NotFoundException('Bộ phận không tồn tại.');
      }
      div = await DivisionModel.findById(divisionId);
      if (!div) throw new NotFoundException('Bộ phận không tồn tại.');
      if (!dept) {
        dept = await DepartmentModel.findById(div.departmentId);
      } else if (div.departmentId.toString() !== dept._id.toString()) {
        throw new BadRequestException('Bộ phận được chọn không thuộc phòng ban đã chọn.');
      }
    }

    if (!dept) {
      throw new BadRequestException('Vui lòng chọn phòng ban cho nhân viên.');
    }

    return {
      departmentId: dept._id as mongoose.Types.ObjectId,
      department: dept.name,
      divisionId: div ? (div._id as mongoose.Types.ObjectId) : undefined,
      division: div ? div.name : undefined,
    };
  }

  async listEmployees() {
    const employees = await EmployeeModel.find().sort({ createdAt: -1 });
    return employees.map(serializeEmployee);
  }

  async createEmployee(dto: CreateEmployeeDto) {
    const exists = await EmployeeModel.exists({ email: dto.email });
    if (exists) {
      throw new ConflictException('Email nhân viên này đã tồn tại.');
    }

    const org = await this.resolveOrgRefs(dto.departmentId, dto.department, dto.divisionId);
    const userId =
      dto.userId && mongoose.isValidObjectId(dto.userId)
        ? new mongoose.Types.ObjectId(dto.userId)
        : undefined;

    const employeeCode = `NV-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const created = await EmployeeModel.create({
      employeeCode,
      fullName: dto.fullName,
      email: dto.email,
      phone: dto.phone,
      departmentId: org.departmentId,
      department: org.department,
      divisionId: org.divisionId,
      division: org.division,
      userId,
      position: dto.position,
      baseSalary: dto.baseSalary,
      status: dto.status,
    });
    return serializeEmployee(created);
  }

  async updateEmployee(id: string, dto: UpdateEmployeeDto) {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy nhân viên.');
    }

    const { departmentId, department, divisionId, userId, ...rest } = dto;
    const setFields: Record<string, unknown> = { ...rest };
    const unsetFields: Record<string, 1> = {};

    if (departmentId !== undefined || department !== undefined || divisionId !== undefined) {
      const existing = await EmployeeModel.findById(id);
      if (!existing) throw new NotFoundException('Không tìm thấy nhân viên.');
      const org = await this.resolveOrgRefs(
        departmentId ?? existing.departmentId?.toString(),
        department ?? existing.department,
        divisionId === null ? null : divisionId ?? existing.divisionId?.toString()
      );
      setFields.departmentId = org.departmentId;
      setFields.department = org.department;
      if (org.divisionId) {
        setFields.divisionId = org.divisionId;
        setFields.division = org.division;
      } else {
        unsetFields.divisionId = 1;
        unsetFields.division = 1;
      }
    }

    if (userId === null || userId === '') {
      unsetFields.userId = 1;
    } else if (userId && mongoose.isValidObjectId(userId)) {
      setFields.userId = new mongoose.Types.ObjectId(userId);
    }

    const updateQuery: Record<string, unknown> = { $set: setFields };
    if (Object.keys(unsetFields).length > 0) {
      updateQuery.$unset = unsetFields;
    }

    const updated = await EmployeeModel.findByIdAndUpdate(id, updateQuery, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy nhân viên.');
    }
    return serializeEmployee(updated);
  }

  async deleteEmployee(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy nhân viên.');
    }
    const deleted = await EmployeeModel.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy nhân viên.');
    }
  }

  async listPayroll(month?: string) {
    const filter: Record<string, unknown> = {};
    if (month?.trim()) {
      filter.month = month.trim();
    }
    const records = await PayrollModel.find(filter).sort({ month: -1, createdAt: -1 });
    return records.map(serializePayroll);
  }

  async createPayroll(dto: CreatePayrollDto) {
    if (!mongoose.isValidObjectId(dto.employeeId)) {
      throw new NotFoundException('Không tìm thấy nhân viên.');
    }

    const employee = await EmployeeModel.findById(dto.employeeId);
    if (!employee) {
      throw new NotFoundException('Không tìm thấy nhân viên.');
    }

    const exists = await PayrollModel.exists({ month: dto.month, employeeId: employee._id });
    if (exists) {
      throw new ConflictException(
        `Nhân viên ${employee.fullName} đã có bảng lương tháng ${dto.month}.`
      );
    }

    const netSalary = Math.max(0, employee.baseSalary + dto.bonus - dto.deduction);
    const created = await PayrollModel.create({
      month: dto.month,
      employeeId: employee._id,
      departmentId: employee.departmentId,
      divisionId: employee.divisionId,
      employeeCode: employee.employeeCode,
      employeeName: employee.fullName,
      baseSalary: employee.baseSalary,
      bonus: dto.bonus,
      deduction: dto.deduction,
      netSalary,
      status: 'pending',
    });

    return serializePayroll(created);
  }

  async payPayroll(id: string) {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy phiếu lương.');
    }

    const paidRecord = await PayrollModel.findOneAndUpdate(
      { _id: id, status: 'pending' },
      { status: 'paid', paidAt: new Date() },
      { new: true }
    );

    if (!paidRecord) {
      const existing = await PayrollModel.findById(id);
      if (!existing) {
        throw new NotFoundException('Không tìm thấy phiếu lương.');
      }
      return serializePayroll(existing);
    }

    await this.financeService.recordAutomatedEntry({
      type: 'expense',
      category: 'Lương nhân sự',
      amount: paidRecord.netSalary,
      description: `Chi lương tháng ${paidRecord.month} — ${paidRecord.employeeName} (${paidRecord.employeeCode})`,
      referenceKey: `payroll:${paidRecord._id.toString()}`,
      payrollId: paidRecord._id as mongoose.Types.ObjectId,
    });

    return serializePayroll(paidRecord);
  }
}
