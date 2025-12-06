import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Edytor | Plan Ewakuacji",
  description: "Edytor budynków i planów ewakuacji",
};

export default function EditorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-100">
      {children}
    </div>
  );
}
