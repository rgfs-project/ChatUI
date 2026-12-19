import { PanelLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useUi } from "../lib/ui-context";
import { IconButton } from "./icon-button";

/** Header of a full page (Library, Profile): the wordmark left, the title right. */
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  const { setSidebarOpen } = useUi();
  return (
    <header className="chat-header page-header">
      <div className="header-start">
        <IconButton
          label="Open sidebar"
          className="sidebar-open"
          onClick={() => {
            setSidebarOpen(true);
          }}
        >
          <PanelLeft size={20} aria-hidden />
        </IconButton>
        <span className="header-brand">ChatUI</span>
      </div>
      <div className="header-end">
        <h1 className="header-title">{title}</h1>
        {children}
      </div>
    </header>
  );
}
