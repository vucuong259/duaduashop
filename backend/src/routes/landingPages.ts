import { NextFunction, Request, Response, Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest, optionalAuth, requireAdmin, requireAuth } from '../middleware/auth';
import { LandingPageModel, serializeLandingPage } from '../models/LandingPage';

const router = Router();

const landingPageSchema = z.object({
  title: z.string().trim().min(2, 'Tiêu đề phải có ít nhất 2 ký tự'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug chỉ gồm chữ thường, số và dấu gạch ngang (-)'),
  htmlTemplate: z.string().min(1, 'Nội dung HTML không được để trống'),
  defaultVariables: z.record(z.string(), z.string()).default({}),
  published: z.boolean().default(true),
});

const updateLandingPageSchema = landingPageSchema.partial();

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLandingTemplate(
  template: string,
  variables: Record<string, string>
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, key: string) => {
    const val = variables[key];
    return val !== undefined ? escapeHtml(String(val)) : '';
  });
}

// Public endpoint to fetch and render a landing page by slug with dynamic query variables
router.get('/public/:slug', optionalAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const slug = req.params.slug.trim().toLowerCase();
    const isPreview = req.query.preview === '1' && req.user?.role === 'admin';

    const page = isPreview
      ? await LandingPageModel.findOne({ slug })
      : await LandingPageModel.findOneAndUpdate(
          { slug, published: true },
          { $inc: { views: 1 } },
          { new: true }
        );

    if (!page) {
      res.status(404).json({ message: 'Landing page không tồn tại hoặc chưa được công khai.' });
      return;
    }

    const serialized = serializeLandingPage(page);
    const queryVars: Record<string, string> = {};
    for (const [key, rawVal] of Object.entries(req.query)) {
      if (key === 'preview') continue;
      if (typeof rawVal === 'string') {
        queryVars[key] = rawVal;
      } else if (Array.isArray(rawVal) && typeof rawVal[0] === 'string') {
        queryVars[key] = rawVal[0];
      }
    }

    const mergedVariables: Record<string, string> = {
      site_name: 'DuaDuaShop',
      page_title: serialized.title,
      slug: serialized.slug,
      current_year: String(new Date().getFullYear()),
      ...serialized.defaultVariables,
      ...queryVars,
    };

    const renderedHtml = renderLandingTemplate(serialized.htmlTemplate, mergedVariables);

    res.json({
      landingPage: {
        id: serialized.id,
        title: serialized.title,
        slug: serialized.slug,
        published: serialized.published,
        views: serialized.views,
        updatedAt: serialized.updatedAt,
      },
      variables: mergedVariables,
      renderedHtml,
    });
  } catch (err) {
    next(err);
  }
});

// Admin CRUD endpoints
router.get('/', requireAuth, requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const pages = await LandingPageModel.find().sort({ updatedAt: -1 });
    res.json({ landingPages: pages.map(serializeLandingPage) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: 'Không tìm thấy landing page.' });
      return;
    }
    const page = await LandingPageModel.findById(id);
    if (!page) {
      res.status(404).json({ message: 'Không tìm thấy landing page.' });
      return;
    }
    res.json({ landingPage: serializeLandingPage(page) });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = landingPageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ.' });
      return;
    }

    const exists = await LandingPageModel.exists({ slug: parsed.data.slug });
    if (exists) {
      res.status(409).json({ message: `Slug "${parsed.data.slug}" đã tồn tại.` });
      return;
    }

    const created = await LandingPageModel.create(parsed.data);
    res.status(201).json({ landingPage: serializeLandingPage(created) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: 'Không tìm thấy landing page.' });
      return;
    }

    const parsed = updateLandingPageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Dữ liệu cập nhật không hợp lệ.' });
      return;
    }

    if (parsed.data.slug) {
      const conflict = await LandingPageModel.exists({
        slug: parsed.data.slug,
        _id: { $ne: id },
      });
      if (conflict) {
        res.status(409).json({ message: `Slug "${parsed.data.slug}" đã được dùng bởi trang khác.` });
        return;
      }
    }

    const updated = await LandingPageModel.findByIdAndUpdate(id, parsed.data, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      res.status(404).json({ message: 'Không tìm thấy landing page.' });
      return;
    }

    res.json({ landingPage: serializeLandingPage(updated) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: 'Không tìm thấy landing page.' });
      return;
    }

    const deleted = await LandingPageModel.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ message: 'Không tìm thấy landing page.' });
      return;
    }

    res.json({ message: 'Đã xóa landing page thành công.' });
  } catch (err) {
    next(err);
  }
});

export default router;
