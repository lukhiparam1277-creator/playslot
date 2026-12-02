import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useData } from '../../context/DataContext';

const BASE_URL = 'https://playslot-app.netlify.app';

const ROUTE_SEO = {
  '/': {
    title: 'PlaySlot - Book Sports Turfs, Cricket Boxes & Football Grounds',
    description: 'Discover and instantly book verified Box Cricket, Football, Badminton, and multi-sport arenas across 180+ Indian cities with zero double bookings.'
  },
  '/sports': {
    title: 'Explore Sports Formats | PlaySlot',
    description: 'Browse Cricket, Football, Badminton, Tennis, Basketball, and Pickleball turfs and indoor courts near you.'
  },
  '/venues': {
    title: 'Sports Turfs & Arenas Directory | PlaySlot',
    description: 'Filter sports turfs by city, sport, indoor/outdoor ground type, price, and rating with live slot availability.'
  },
  '/contact': {
    title: 'Contact Support & Grievance Desk | PlaySlot',
    description: 'Reach PlaySlot 24/7 player and turf owner support for booking assistance, refund tickets, and venue onboarding.'
  },
  '/about': {
    title: 'About PlaySlot - India Sports Turf Marketplace',
    description: 'Learn how PlaySlot connects athletes with verified turf grounds using atomic slot locking and transparent pricing.'
  },
  '/privacy-policy': {
    title: 'Privacy Policy | PlaySlot',
    description: 'Read PlaySlot data privacy practices covering Firebase security, user rights, and confidential booking storage.'
  },
  '/terms': {
    title: 'Terms & Conditions | PlaySlot',
    description: 'Platform terms governing slot reservations, venue rules, pricing breakdown, and turf owner obligations on PlaySlot.'
  },
  '/refund-policy': {
    title: 'Cancellation & Refund Policy | PlaySlot',
    description: 'Learn about PlaySlot cancellation windows, rainout protection refunds, and 5-7 business day settlement timelines.'
  },
  '/login': {
    title: 'Sign In | PlaySlot',
    description: 'Sign in to your PlaySlot player or turf owner account to manage reservations and arena schedules.'
  },
  '/register': {
    title: 'Create Athlete Account | PlaySlot',
    description: 'Register on PlaySlot to unlock instant turf slot bookings and digital match passes.'
  },
  '/my-bookings': {
    title: 'My Slot Bookings | PlaySlot',
    description: 'View upcoming match tickets, completed games, and manage cancellations.',
    robots: 'noindex, nofollow'
  },
  '/profile': {
    title: 'Athlete Profile & Preferences | PlaySlot',
    description: 'Manage your PlaySlot profile information and city preferences.',
    robots: 'noindex, nofollow'
  },
  '/owner/apply': {
    title: 'List Your Sports Turf & Partner With PlaySlot',
    description: 'Register your sports arena on PlaySlot to accept online bookings and automate slot management.'
  },
  '/owner/status': {
    title: 'Track Partner Application Status | PlaySlot',
    description: 'Check real-time approval status for your submitted turf partner application.'
  },
  '/owner/login': {
    title: 'Turf Owner Sign In | PlaySlot',
    description: 'Access your PlaySlot Turf Owner Console.',
    robots: 'noindex, nofollow'
  },
  '/owner/dashboard': {
    title: 'Turf Owner Console | PlaySlot',
    description: 'Manage arena listings, slots, bookings, and payouts.',
    robots: 'noindex, nofollow'
  },
  '/admin': {
    title: 'Super Admin Login | PlaySlot',
    description: 'PlaySlot Administrative Console Login.',
    robots: 'noindex, nofollow'
  },
  '/admin/login': {
    title: 'Super Admin Login | PlaySlot',
    description: 'PlaySlot Administrative Console Login.',
    robots: 'noindex, nofollow'
  },
  '/admin/dashboard': {
    title: 'Master Admin Governance Console | PlaySlot',
    description: 'PlaySlot platform governance dashboard.',
    robots: 'noindex, nofollow'
  },
  '/admin/owner-requests': {
    title: 'Partner Onboarding Requests | PlaySlot Admin',
    description: 'Review turf partner applications.',
    robots: 'noindex, nofollow'
  }
};

const upsertMeta = (selector, attrName, attrVal, content) => {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

export const SeoManager = () => {
  const { pathname } = useLocation();
  const { turfs } = useData();

  useEffect(() => {
    let meta = ROUTE_SEO[pathname];

    if (!meta && pathname.startsWith('/venues/')) {
      const venueId = pathname.replace('/venues/', '').split('/')[0];
      const turf = turfs.find((t) => t.id === venueId);
      if (turf) {
        meta = {
          title: `${turf.name} (${turf.city}) - Book ${turf.sport} Slot | PlaySlot`,
          description: `Book live hourly slots at ${turf.name} in ${turf.location || turf.area}, ${turf.city}. Starting ₹${turf.pricePerHour}/hr with instant pass confirmation.`
        };
      }
    }

    if (!meta) {
      meta = {
        title: 'Page Not Found | PlaySlot',
        description: 'Explore verified sports turfs and instant match slot bookings across India on PlaySlot.'
      };
    }

    const canonicalUrl = `${BASE_URL}${pathname === '/' ? '/' : pathname}`;
    document.title = meta.title;

    upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
    upsertMeta('meta[name="robots"]', 'name', 'robots', meta.robots || 'index, follow');
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [pathname, turfs]);

  return null;
};

export default SeoManager;
