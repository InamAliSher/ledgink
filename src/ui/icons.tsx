// SPDX-License-Identifier: Apache-2.0
// Lucide icon paths (ISC licence, lucide.dev), inlined to hold the
// initial bundle budget. Same geometry as lucide-react.
interface IconProps { size?: number; strokeWidth?: number; className?: string; "aria-hidden"?: boolean }
function make(paths: string[]) {
  return function Icon({ size = 24, strokeWidth = 2, className }: IconProps) {
    return (<svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className}>
      {paths.map((d) => <path key={d} d={d} />)}</svg>);
  };
}
export const LayoutDashboard = make(["M3 3h7v9h-7z", "M14 3h7v5h-7z", "M14 12h7v9h-7z", "M3 16h7v5h-7z"]);
export const BookOpen = make(["M12 5v16","M12 5c-2-1.5-5-2-8-2v16c3 0 6 .5 8 2","M12 5c2-1.5 5-2 8-2v16c-3 0-6 .5-8 2"]);
export const FileText = make(["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z","M14 2v5a1 1 0 0 0 1 1h5", "M16 13H8", "M16 17H8"]);
export const ClipboardList = make(["M8 2h8v4h-8z", "M12 11h4", "M12 16h4", "M8 11h.01", "M8 16h.01"]);
export const Users = make(["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M16 3.128a4 4 0 0 1 0 7.744", "M22 21v-2a4 4 0 0 0-3-3.87", "M5.0 7.0a4.0 4.0 0 1 0 8.0 0a4.0 4.0 0 1 0 -8.0 0"]);
export const Receipt = make(["M5 2h14v20l-2.3-1.5L14.3 22l-2.3-1.5L9.7 22l-2.4-1.5L5 22z","M9 7h6","M9 11h6","M9 15h4"]);
export const Landmark = make(["M10 18v-7", "M14 18v-7", "M18 18v-7", "M3 22h18", "M6 18v-7"]);
export const Package = make(["M21 8 12 3 3 8v8l9 5 9-5z","M3 8l9 5 9-5","M12 13v8"]);
export const Wallet = make(["M21 12V7H5a2 2 0 0 1 0-4h14v4","M3 5v14a2 2 0 0 0 2 2h16v-5","M18 12a2 2 0 0 0 0 4h4v-4z"]);
export const Building2 = make(["M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18z","M2 22h20","M9 6h1M14 6h1M9 10h1M14 10h1M9 14h1M14 14h1","M10 22v-3h4v3"]);
export const BarChart3 = make(["M3 3v16a2 2 0 0 0 2 2h16", "M18 17V9", "M13 17V5", "M8 17v-3"]);
export const Scale = make(["M12 3v18", "m19 8 3 8a5 5 0 0 1-6 0zV7", "M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1", "m5 8 3 8a5 5 0 0 1-6 0zV7", "M7 21h10"]);
export const Settings = make(["M4 6h10","M18 6h2","M4 12h4","M12 12h8","M4 18h13","M20 18h0"]);
export const Search = make(["m21 21-4.34-4.34", "M3.0 11.0a8.0 8.0 0 1 0 16.0 0a8.0 8.0 0 1 0 -16.0 0"]);
export const Plus = make(["M5 12h14", "M12 5v14"]);
