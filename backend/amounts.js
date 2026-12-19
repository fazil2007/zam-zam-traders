// Validate decimal inputs before conversion. The database stores two places.
function hundredths(value, digits = 10) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const parts = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value).trim());
  if (!parts || Number(parts[1]) >= 10 ** digits) return null;
  return Number(parts[1]) * 100 + Number((parts[2] || "").padEnd(2, "0"));
}

module.exports = { hundredths };
