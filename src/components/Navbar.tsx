import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Shield, Activity, FileText, Settings, LogOut, Menu } from 'lucide-react';
import clsx from 'clsx';

export const Navbar = () => {
  const { currentUser, signOut } = useAuth();
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: Activity },
    { name: 'Reports & Logs', path: '/reports', icon: FileText },
  ];

  if (currentUser?.role === 'Admin') {
    navItems.push({ name: 'Settings', path: '/settings', icon: Settings });
  }

  return (
    <nav className="bg-slate-900 border-b border-slate-800 w-full fixed top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center gap-2">
              <Shield className="h-8 w-8 text-indigo-500" />
              <span className="text-white font-bold text-xl hidden md:block">
                Hybrid IDS <span className="text-indigo-400 text-sm align-top">PRO</span>
              </span>
            </div>
            
            <div className="hidden md:block ml-10">
              <div className="flex items-baseline space-x-4">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.path}
                      className={clsx(
                        'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                        location.pathname === item.path
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {currentUser && (
              <div className="flex items-center gap-3">
                <div className="hidden md:flex flex-col items-end">
                  <span className="text-sm font-medium text-white">{currentUser.displayName || currentUser.email}</span>
                  <span className="text-xs text-indigo-400 font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20">
                    {currentUser.role}
                  </span>
                </div>
                <div className="h-8 w-8 rounded-full bg-slate-700 overflow-hidden border border-slate-600">
                  {currentUser.photoURL ? (
                    <img src={currentUser.photoURL} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-slate-300">
                      {currentUser.email?.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <button
                  onClick={signOut}
                  className="p-2 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            )}
            <div className="-mr-2 flex md:hidden">
              <button className="inline-flex items-center justify-center p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-800">
                <Menu className="h-6 w-6" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};
