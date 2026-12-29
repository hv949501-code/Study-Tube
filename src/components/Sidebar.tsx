import React from 'react';
import {
  Home,
  Zap,
  Users,
  Music,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import type { NavView } from '../types/youtube';

interface SidebarProps {
  activeView: NavView;
  collapsed: boolean;
  onNavigate: (view: NavView) => void;
  unwatchedShortsCount: number;
  channelsCount: number;
}

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'shorts', label: 'Shorts', icon: Zap },
  { id: 'channels', label: 'Channels', icon: Users },
  { id: 'music', label: 'Music', icon: Music },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  collapsed,
  onNavigate,
  unwatchedShortsCount,
  channelsCount,
}) => {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 bg-[#0f0f0f] border-r border-[#1f1f1f] transition-all duration-200 ${
          collapsed ? 'w-[74px]' : 'w-56'
        }`}
      >
        <nav className="flex-1 px-2 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeView === item.id || (activeView === 'watch' && item.id === 'home');
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  collapsed ? 'flex-col gap-1 px-1 py-2.5 text-[10px]' : ''
                } ${
                  isActive
                    ? 'bg-[#272727] text-white'
                    : 'text-[#cccccc] hover:bg-[#1e1e1e] hover:text-white'
                }`}
              >
                <div className="relative">
                  <Icon
                    className={`w-5 h-5 ${
                      item.id === 'shorts' && isActive ? 'text-[#ff335c]' : ''
                    }`}
                  />
                  {item.id === 'shorts' && unwatchedShortsCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#ff0033] text-[10px] font-bold text-white flex items-center justify-center">
                      {unwatchedShortsCount > 9 ? '9+' : unwatchedShortsCount}
                    </span>
                  )}
                </div>
                <span className="truncate">{item.label}</span>
                {!collapsed && item.id === 'channels' && channelsCount > 0 && (
                  <span className="ml-auto text-[11px] text-[#888888]">{channelsCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="p-3 m-2 rounded-xl bg-[#161b18] border border-[#2ba640]/25">
            <div className="flex items-center gap-2 text-[#2ba640] text-xs font-semibold mb-1">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Focus Shield ON</span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#9cb0a1]">
              Only subscribed channels &amp; Music appear in Home, Shorts &amp; Search.
            </p>
          </div>
        )}
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0f0f0f]/95 backdrop-blur-md border-t border-[#242424] flex items-center justify-around px-1 pt-1.5 pb-safe">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeView === item.id || (activeView === 'watch' && item.id === 'home');
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-col items-center justify-center flex-1 py-1 rounded-lg transition ${
                isActive ? 'text-white' : 'text-[#888888]'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 ${
                    item.id === 'shorts' && isActive ? 'text-[#ff335c]' : ''
                  }`}
                />
                {item.id === 'shorts' && unwatchedShortsCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#ff0033] text-[9px] font-bold text-white flex items-center justify-center">
                    {unwatchedShortsCount > 9 ? '9+' : unwatchedShortsCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-0.5 font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
