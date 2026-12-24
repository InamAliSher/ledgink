// SPDX-License-Identifier: Apache-2.0
export type Role = "owner" | "bookkeeper" | "viewer";
export const canPost = (role: Role) => role !== "viewer";
export const canManage = (role: Role) => role === "owner";
export const roleLabel = (role: Role) =>
  role === "owner" ? "Owner" : role === "bookkeeper" ? "Bookkeeper" : "Viewer (read-only)";
