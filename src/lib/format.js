export const formatPKR = (n) => `PKR ${Number(n || 0).toLocaleString("en-PK")}`;

export const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const formatDate = (d) =>
  new Date(d.includes("T") || d.includes("Z") ? d : d.replace(" ", "T") + "Z").toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
