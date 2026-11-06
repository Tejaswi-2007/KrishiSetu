import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../stores/auth';
import i18n from '../../i18n';

const navLinks = [
  { to: '/farmer/listings',      label: 'My Crop Listings' },
  { to: '/farmer/offers',        label: 'Offers Inbox' },
  { to: '/farmer/auctions',      label: 'My Auctions' },
  { to: '/farmer/notifications', label: 'Notifications' },
  { to: '/farmer/fpo-membership',label: 'FPO Membership' },
  { to: '/market-prices',        label: 'Market Prices' },
  { to: '/buyer-requests',       label: 'Buyer Requests' },
  { to: '/farmer-community',     label: 'Community' },
  { to: '/schemes',              label: 'Government Schemes' },
  { to: '/news',                 label: 'Agricultural News' },
  { to: '/profile',              label: 'My Profile' },
];

const FarmerDashboard: React.FC = () => {
  const { user } = useAuth();
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-green-800 mb-1">
        {i18n.t('Farmer Portal')}
      </h1>
      <p className="text-gray-500 mb-6">
        {i18n.t('Welcome')}, {user?.full_name}
      </p>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {navLinks.map(link => (
          <Link
            key={link.to}
            to={link.to}
            className="block border rounded-lg p-4 bg-white shadow hover:shadow-md hover:bg-green-50 transition"
          >
            <p className="font-semibold text-green-700">{i18n.t(link.label)}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default FarmerDashboard;
