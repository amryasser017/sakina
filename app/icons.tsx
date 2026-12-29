const P = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export const Mic = () => <svg {...P}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>;
export const Stop = () => <svg {...P}><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" /></svg>;
export const Send = () => <svg {...P}><path d="M12 19V5M6 11l6-6 6 6" /></svg>;
export const Mark = ({ on }: { on: boolean }) => <svg {...P} fill={on ? "currentColor" : "none"}><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z" /></svg>;
