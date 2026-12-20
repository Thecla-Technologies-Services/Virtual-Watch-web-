const BASE = "/api/portal-owner";

/** Builds a portal-owner endpoint path, URL-encoding each id segment. */
export function po(strings: TemplateStringsArray, ...ids: (string | number)[]): string {
  return BASE + strings.reduce((acc, s, i) => acc + s + (i < ids.length ? encodeURIComponent(String(ids[i])) : ""), "");
}

export interface PageParams {
  page?: number;
  pageSize?: number;
}

export interface SearchParams {
  search?: string;
}

/** ISO 8601 date-time strings, e.g. new Date().toISOString(). */
export interface DateRangeParams {
  fromDate?: string;
  toDate?: string;
}

/** Wraps a File in the multipart body the upload endpoints expect (field name "file"). */
export function fileForm(file: File | Blob, filename?: string): FormData {
  const form = new FormData();
  if (filename) form.append("file", file, filename);
  else form.append("file", file);
  return form;
}
