import type React from 'react';
import {
  Activity,
  BookOpen,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  FilePlus2,
  HelpCircle,
  LayoutDashboard,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandLogo } from './ui/BrandLogo';

export type NavView =
  | 'overview'
  | 'new_audit'
  | 'audit_results'
  | 'audit_history'
  | 'financial'
  | 'evidence'
  | 'agent_activity'
  | 'appeals'
  | 'help';

interface NavGroup {
  label: string;
  items: Array<{
    id: NavView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    tone: 'sky' | 'mint' | 'lavender';
    badge?: string;
  }>;
}

interface SidebarProps {
  activeView: NavView;
  collapsed: boolean;
  mobileOpen: boolean;
  hasActiveRun: boolean;
  historyCount: number;
  citationsCount: number;
  awaitingApproval: boolean;
  onSelectView: (view: NavView) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeView,
  collapsed,
  mobileOpen,
  hasActiveRun,
  historyCount,
  citationsCount,
  awaitingApproval,
  onSelectView,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const groups: NavGroup[] = [
    {
      label: 'Workspace',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard, tone: 'sky' },
        { id: 'new_audit', label: 'New Audit', icon: FilePlus2, tone: 'mint' },
        {
          id: 'audit_results',
          label: 'Audit Results',
          icon: ShieldCheck,
          tone: 'sky',
          badge: awaitingApproval ? 'Review' : hasActiveRun ? 'Active' : undefined,
        },
        {
          id: 'audit_history',
          label: 'Audit History',
          icon: Clock,
          tone: 'sky',
          badge: historyCount > 0 ? String(historyCount) : undefined,
        },
      ],
    },
    {
      label: 'Analysis',
      items: [
        { id: 'agent_activity', label: 'Agent Activity', icon: Activity, tone: 'sky' },
        { id: 'financial', label: 'Financial Verification', icon: Calculator, tone: 'mint' },
        {
          id: 'evidence',
          label: 'Evidence & Citations',
          icon: BookOpen,
          tone: 'lavender',
          badge: citationsCount > 0 ? String(citationsCount) : undefined,
        },
      ],
    },
    {
      label: 'Documents',
      items: [
        { id: 'appeals', label: 'Appeal Packets', icon: FileCheck2, tone: 'lavender' },
      ],
    },
    {
      label: 'Reference',
      items: [
        { id: 'help', label: 'IRDAI Guide & Legal', icon: HelpCircle, tone: 'sky' },
      ],
    },
  ];

  const getActiveClasses = (tone: 'sky' | 'mint' | 'lavender') => {
    if (tone === 'mint') {
      return 'bg-[#E7F6EF] text-[#0F766E] border-[#BEE5D2]';
    }
    if (tone === 'lavender') {
      return 'bg-[#F0ECFF] text-[#5B46B8] border-[#D8CFFC]';
    }
    return 'bg-[#E8F2FF] text-[#1D4ED8] border-[#C9DEFC]';
  };

  const renderNavContent = (isCompact: boolean, showClose: boolean) => (
    <div className="flex flex-col h-full bg-white border-r border-[#E8EDF3]">
      {/* Brand Header */}
      <div
        className={`h-16 px-4 border-b border-[#E8EDF3] flex items-center ${
          isCompact ? 'justify-center' : 'justify-between'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onSelectView('overview');
            onCloseMobile();
          }}
          aria-label="ClaimLedger home"
          className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-xl"
        >
          <BrandLogo variant={isCompact ? 'compact' : 'horizontal'} />
        </button>

        {/* Close button only in mobile slide-in drawer */}
        {showClose && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="p-2 rounded-xl text-[#748196] hover:text-[#344054] hover:bg-[#F8FAFC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.label}>
            {!isCompact && (
              <p className="px-3 mb-1.5 text-[11px] font-semibold tracking-wide text-[#748196]">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      title={isCompact ? item.label : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => {
                        onSelectView(item.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center ${
                        isCompact ? 'justify-center px-2.5' : 'justify-between px-3'
                      } py-2.5 rounded-xl text-[13px] font-medium border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                        isActive
                          ? getActiveClasses(item.tone)
                          : 'border-transparent text-[#344054] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </span>
                      {!isCompact && item.badge && (
                        <span className="font-mono text-[10px] font-semibold text-[#748196] ml-2 shrink-0">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Desktop Collapse Toggle */}
      <div className="hidden lg:flex items-center justify-between p-3 border-t border-[#E8EDF3]">
        {!isCompact && (
          <span className="px-2 text-[11px] text-[#748196] truncate">
            IRDAI 2024 Edition
          </span>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-2 rounded-xl text-[#748196] hover:text-[#344054] hover:bg-[#E8F2FF]/70 transition-colors cursor-pointer mx-auto lg:mx-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          {isCompact ? (
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Collapsible Sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className={`no-print hidden lg:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
      >
        {renderNavContent(collapsed, false)}
      </aside>

      {/* Mobile & Tablet Slide-In Drawer */}
      {mobileOpen && (
        <div
          className="no-print lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#344054]/25 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl">
            {renderNavContent(false, true)}
          </div>
        </div>
      )}
    </>
  );
}
