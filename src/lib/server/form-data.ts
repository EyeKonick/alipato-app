// Helpers for reading optional text fields from a submitted form.
export const text = (fd: FormData, key: string) => {
  const v = String(fd.get(key) ?? "").trim();
  return v === "" ? null : v;
};
export const required = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
