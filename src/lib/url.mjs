// Ghép URL theo SITE_URL, hỗ trợ đường dẫn con (vd https://user.github.io/repo/).

export function createUrls(siteUrl) {
  let parsed;
  try {
    parsed = new URL(siteUrl);
  } catch {
    throw new Error(`SITE_URL không hợp lệ: ${siteUrl}`);
  }
  if (!/^https?:$/.test(parsed.protocol)) throw new Error(`SITE_URL phải là http(s): ${siteUrl}`);
  const basePath = parsed.pathname.endsWith('/') ? parsed.pathname : `${parsed.pathname}/`;
  const origin = parsed.origin;

  /** Đường dẫn nội bộ (bắt đầu bằng basePath). `page` dạng '' | 'j4/' | 'assets/style.css'. */
  const path = (page = '') => basePath + String(page).replace(/^\/+/, '');
  /** URL tuyệt đối. */
  const abs = (page = '') => origin + path(page);

  return { origin, basePath, path, abs };
}
