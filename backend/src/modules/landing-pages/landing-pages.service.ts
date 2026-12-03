import mongoose from 'mongoose';
import { ConflictException, Injectable, NotFoundException } from '../../core';
import {
  LandingPageData,
  LandingPageModel,
  serializeLandingPage,
} from '../../models/LandingPage';
import { CreateLandingPageDto, UpdateLandingPageDto } from './landing-pages.dto';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderTemplate(template: string, variables: Record<string, string>): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, key: string) => {
    const val = variables[key];
    return val !== undefined ? escapeHtml(String(val)) : '';
  });
}

@Injectable()
export class LandingPagesService {
  async getPublicRendered(
    rawSlug: string,
    rawQuery: Record<string, unknown>,
    isAdminUser: boolean
  ) {
    const slug = rawSlug.trim().toLowerCase();
    const isPreview = rawQuery.preview === '1' && isAdminUser;

    const page = isPreview
      ? await LandingPageModel.findOne({ slug })
      : await LandingPageModel.findOneAndUpdate(
          { slug, published: true },
          { $inc: { views: 1 } },
          { new: true }
        );

    if (!page) {
      throw new NotFoundException('Landing page không tồn tại hoặc chưa được công khai.');
    }

    const serialized = serializeLandingPage(page);
    const queryVars: Record<string, string> = {};
    for (const [key, rawVal] of Object.entries(rawQuery)) {
      if (key === 'preview') continue;
      if (typeof rawVal === 'string') queryVars[key] = rawVal;
      else if (Array.isArray(rawVal) && typeof rawVal[0] === 'string') queryVars[key] = rawVal[0];
    }

    const variables: Record<string, string> = {
      site_name: 'DuaDuaShop',
      page_title: serialized.title,
      slug: serialized.slug,
      current_year: String(new Date().getFullYear()),
      ...serialized.defaultVariables,
      ...queryVars,
    };

    const renderedHtml = renderTemplate(serialized.htmlTemplate, variables);

    return {
      landingPage: {
        id: serialized.id,
        title: serialized.title,
        slug: serialized.slug,
        published: serialized.published,
        views: serialized.views,
        updatedAt: serialized.updatedAt,
      },
      variables,
      renderedHtml,
    };
  }

  async list(): Promise<LandingPageData[]> {
    const pages = await LandingPageModel.find().sort({ updatedAt: -1 });
    return pages.map(serializeLandingPage);
  }

  async getById(id: string): Promise<LandingPageData> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy landing page.');
    }
    const page = await LandingPageModel.findById(id);
    if (!page) {
      throw new NotFoundException('Không tìm thấy landing page.');
    }
    return serializeLandingPage(page);
  }

  async create(dto: CreateLandingPageDto): Promise<LandingPageData> {
    const exists = await LandingPageModel.exists({ slug: dto.slug });
    if (exists) {
      throw new ConflictException(`Slug "${dto.slug}" đã tồn tại.`);
    }
    const created = await LandingPageModel.create(dto);
    return serializeLandingPage(created);
  }

  async update(id: string, dto: UpdateLandingPageDto): Promise<LandingPageData> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy landing page.');
    }

    if (dto.slug) {
      const conflict = await LandingPageModel.exists({ slug: dto.slug, _id: { $ne: id } });
      if (conflict) {
        throw new ConflictException(`Slug "${dto.slug}" đã được dùng bởi trang khác.`);
      }
    }

    const updated = await LandingPageModel.findByIdAndUpdate(id, dto, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy landing page.');
    }
    return serializeLandingPage(updated);
  }

  async remove(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy landing page.');
    }
    const deleted = await LandingPageModel.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy landing page.');
    }
  }
}
