import mongoose, { Document, Schema } from 'mongoose';

export interface LandingPageData {
  id: string;
  title: string;
  slug: string;
  htmlTemplate: string;
  defaultVariables: Record<string, string>;
  published: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface LandingPageDocument extends Document {
  title: string;
  slug: string;
  htmlTemplate: string;
  defaultVariables: Map<string, string>;
  published: boolean;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

const landingPageSchema = new Schema<LandingPageDocument>(
  {
    title: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    htmlTemplate: { type: String, required: true },
    defaultVariables: {
      type: Map,
      of: String,
      default: {},
    },
    published: { type: Boolean, default: true },
    views: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const LandingPageModel = mongoose.model<LandingPageDocument>(
  'LandingPage',
  landingPageSchema
);

export function serializeLandingPage(doc: LandingPageDocument): LandingPageData {
  const varsObj: Record<string, string> = {};
  if (doc.defaultVariables) {
    for (const [key, val] of doc.defaultVariables.entries()) {
      varsObj[key] = val;
    }
  }

  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    htmlTemplate: doc.htmlTemplate,
    defaultVariables: varsObj,
    published: doc.published,
    views: doc.views,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
