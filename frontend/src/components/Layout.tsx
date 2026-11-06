import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../stores/auth';
import { isAdmin, isFarmer, isTrader, isFpoAdmin } from '../utils/role';
import NotificationBell from './NotificationBell';
import i18n from '../i18n';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('krishisetu_lang', lang);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-forest text-white p-4 flex items-center justify-between">
        <Link to="/" className="font-bold text-xl">KrishiSetu</Link>
        <div className="flex items-center gap-4">
          <select
            className="bg-white text-black p-1 rounded"
            defaultValue={i18n.language}
            onChange={e => changeLanguage(e.target.value)}
          >
            <option value="en">English</option>
            <option value="hi">हिंदी</option>
            <option value="mr">मराठी</option>
          </select>
          {user && <NotificationBell />}
          {user && (
            <button onClick={handleLogout} className="hover:underline">
              {i18n.t('Logout')}
            </button>
          )}
        </div>
      </header>
      <nav className="bg-gray-100 p-2 flex gap-4">
        <Link to="/" className="hover:underline">{i18n.t('Home')}</Link>
        <Link to="/marketplace" className="hover:underline">{i18n.t('Marketplace')}</Link>
        <Link to="/market-prices" className="hover:underline">{i18n.t('Market Prices')}</Link>
        <Link to="/auctions" className="hover:underline">{i18n.t('Auctions')}</Link>
        <Link to="/buyer-requests" className="hover:underline">{i18n.t('Buyer Requests')}</Link>
        <Link to="/farmer-community" className="hover:underline">{i18n.t('Community')}</Link>
        <Link to="/schemes" className="hover:underline">{i18n.t('Schemes')}</Link>
        <Link to="/news" className="hover:underline">{i18n.t('News')}</Link>
        <Link to="/profile" className="hover:underline">{i18n.t('Profile')}</Link>
        {user && isFarmer(user.role) && (
          <Link to="/farmer" className="hover:underline">{i18n.t('Farmer Portal')}</Link>
        )}
        {user && isTrader(user.role) && (
          <Link to="/trader" className="hover:underline">{i18n.t('Trader Portal')}</Link>
        )}
        {user && isFpoAdmin(user.role) && (
          <Link to="/fpo-admin" className="hover:underline">{i18n.t('FPO Admin')}</Link>
        )}
        {user && isAdmin(user.role) && (
          <Link to="/admin" className="hover:underline">{i18n.t('Admin')}</Link>
        )}
      </nav>
      <main className="flex-1 p-4">{children}</main>
    </div>
  );
};

export default Layout;

