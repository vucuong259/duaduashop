export const BUILTIN_TEMPLATE_VARS = ['site_name', 'page_title', 'slug', 'current_year'] as const;

export function slugifyTitle(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function extractTemplateVariables(template: string): string[] {
  const found = new Set<string>();
  const regex = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
  let match: RegExpExecArray | null = regex.exec(template);
  while (match !== null) {
    const key = match[1];
    if (!BUILTIN_TEMPLATE_VARS.includes(key as (typeof BUILTIN_TEMPLATE_VARS)[number])) {
      found.add(key);
    }
    match = regex.exec(template);
  }
  return Array.from(found);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderHtmlTemplate(
  template: string,
  variables: Record<string, string>
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, key: string) => {
    const val = variables[key];
    return val !== undefined ? escapeHtml(String(val)) : '';
  });
}

export const SAMPLE_LANDING_HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{{page_title}} — {{site_name}}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: linear-gradient(135deg, #0f172a 0%, #1d4ed8 100%);
      color: #f8fafc;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .container {
      max-width: 760px;
      width: 100%;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 20px;
      padding: 36px 28px;
    }
    .tag {
      display: inline-block;
      background: #fde047;
      color: #0f172a;
      font-weight: 800;
      font-size: 12px;
      padding: 6px 12px;
      border-radius: 999px;
      margin-bottom: 16px;
    }
    h1 { font-size: clamp(26px, 4vw, 40px); margin-bottom: 12px; }
    p { color: #e2e8f0; line-height: 1.6; margin-bottom: 24px; }
    .coupon {
      display: inline-block;
      background: rgba(15, 23, 42, 0.6);
      border: 1px dashed #fde047;
      color: #fde047;
      font-weight: 700;
      padding: 10px 18px;
      border-radius: 10px;
      margin-bottom: 24px;
    }
    .btn {
      display: inline-block;
      background: #ffffff;
      color: #0f172a;
      font-weight: 700;
      text-decoration: none;
      padding: 12px 24px;
      border-radius: 10px;
    }
  </style>
</head>
<body>
  <div class="container">
    <span class="tag">GIẢM {{giam_gia}}</span>
    <h1>Xin chào {{ten_khach}}, ưu đãi dành riêng cho bạn!</h1>
    <p>{{mo_ta}}</p>
    <div class="coupon">Mã ưu đãi: {{ma_coupon}}</div>
    <div>
      <a class="btn" href="/" target="_top">Mua sắm ngay tại {{site_name}}</a>
    </div>
  </div>
</body>
</html>`;
