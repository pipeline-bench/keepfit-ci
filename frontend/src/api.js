const TOKEN_KEY = "keepfit_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

function errorMessage(body, status) {
  if (!body) return `Request failed (${status})`;
  if (typeof body.detail === "string") return body.detail;
  if (Array.isArray(body.detail)) {
    return body.detail
      .map((d) => {
        const msg = String(d.msg || "").replace(/^Value error,\s*/i, "");
        const field = d.loc ? String(d.loc[d.loc.length - 1]).replace(/_/g, " ") : "";
        if (d.type === "value_error" || !field || field === "body") return msg;
        return `${field.charAt(0).toUpperCase()}${field.slice(1)}: ${msg}`;
      })
      .join(" • ");
  }
  return `Request failed (${status})`;
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error("Cannot reach the server. Is the API running on port 8000?");
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(errorMessage(data, res.status));
    err.status = res.status;
    throw err;
  }
  return data;
}

export const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export const fmt = (n, digits = 0) =>
  Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
