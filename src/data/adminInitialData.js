// PlaySlot Super Admin Default Datasets for Financials, Support, Coupons, Announcements & Audit Logs

export const defaultPayouts = [
  {
    id: 'PO-1081',
    payoutId: 'PO-1081',
    turfId: 'turf-1',
    turfName: 'Thunderbolts Arena & Box Turf',
    ownerId: 'owner-1',
    ownerName: 'Vikram Malhotra',
    period: 'October 2026 (W3)',
    grossAmount: 18400,
    commissionRate: 10,
    commissionAmount: 1840,
    netPayout: 16560,
    status: 'Paid',
    transactionRef: 'UTR-HDFC-9928174102',
    settlementDate: '2026-10-25',
    bankDetails: {
      bankName: 'HDFC Bank',
      accountNo: '•••• •••• 4521',
      ifsc: 'HDFC0001234',
      upiId: 'vikram.turf@okhdfcbank'
    },
    notes: 'Weekly commercial settlement processed via RTGS batch'
  },
  {
    id: 'PO-1082',
    payoutId: 'PO-1082',
    turfId: 'turf-2',
    turfName: 'Skyline FIFA Football Ground',
    ownerId: 'owner-1',
    ownerName: 'Vikram Malhotra',
    period: 'October 2026 (W4)',
    grossAmount: 12600,
    commissionRate: 10,
    commissionAmount: 1260,
    netPayout: 11340,
    status: 'Processing',
    transactionRef: 'PENDING-BANK-CLEARANCE',
    settlementDate: '2026-10-30',
    bankDetails: {
      bankName: 'ICICI Bank',
      accountNo: '•••• •••• 8819',
      ifsc: 'ICIC0000456',
      upiId: 'skyline.fifa@icici'
    },
    notes: 'Scheduled for batch transfer clearance'
  },
  {
    id: 'PO-1083',
    payoutId: 'PO-1083',
    turfId: 'turf-3',
    turfName: 'Casa Arena Badminton Academy',
    ownerId: 'owner-2',
    ownerName: 'Ananya Deshmukh',
    period: 'October 2026 (W4)',
    grossAmount: 6800,
    commissionRate: 10,
    commissionAmount: 680,
    netPayout: 6120,
    status: 'Pending',
    transactionRef: '—',
    settlementDate: '—',
    bankDetails: {
      bankName: 'State Bank of India',
      accountNo: '•••• •••• 1092',
      ifsc: 'SBIN0005678',
      upiId: 'ananya.deshmukh@oksbi'
    },
    notes: 'Awaiting end of week reconciliation cycle'
  }
];

export const defaultDisputes = [
  {
    id: 'DSP-501',
    disputeId: 'DSP-501',
    bookingId: 'PS-292301',
    customerName: 'Super Administrator',
    customerEmail: 'admin@playslot.com',
    customerPhone: '+91 98765 43210',
    turfId: 'turf-2',
    turfName: 'Skyline FIFA Football Ground',
    date: '2026-10-29',
    timeSlot: '06:00 AM - 07:00 AM',
    issueType: 'Rainout / Waterlogged Ground',
    amount: 2173,
    priority: 'High',
    status: 'Under Review',
    internalNotes: [
      { id: 1, note: 'Player submitted video showing unplayable standing water due to sudden monsoon downpour.', author: 'Super Admin', date: '2026-10-29 08:30 AM' },
      { id: 2, note: 'Verified venue manager log confirming match was called off.', author: 'Super Admin', date: '2026-10-29 10:15 AM' }
    ],
    originalTransactionRef: 'TXN-PAY-881293',
    refundTransactionRef: '',
    createdAt: '2026-10-29',
    resolvedAt: ''
  },
  {
    id: 'DSP-502',
    disputeId: 'DSP-502',
    bookingId: 'PS-109283',
    customerName: 'Rahul Sharma',
    customerEmail: 'rahul.sharma@example.com',
    customerPhone: '+91 98765 43210',
    turfId: 'turf-1',
    turfName: 'Thunderbolts Arena & Box Turf',
    date: '2026-10-21',
    timeSlot: '07:00 PM - 08:00 PM',
    issueType: 'Duplicate Payment',
    amount: 1701,
    priority: 'Urgent',
    status: 'Approved',
    internalNotes: [
      { id: 1, note: 'Payment gateway confirmed two successful captures for same slot timestamp.', author: 'Super Admin', date: '2026-10-28 02:00 PM' }
    ],
    originalTransactionRef: 'TXN-PAY-772910',
    refundTransactionRef: 'RFND-RZP-99210492',
    createdAt: '2026-10-28',
    resolvedAt: '2026-10-28 05:40 PM'
  },
  {
    id: 'DSP-503',
    disputeId: 'DSP-503',
    bookingId: 'PS-422022',
    customerName: 'Vikram Malhotra',
    customerEmail: 'owner@playslot.com',
    customerPhone: '+91 98201 23456',
    turfId: 'turf-1',
    turfName: 'Thunderbolts Arena & Box Turf',
    date: '2026-10-19',
    timeSlot: '08:00 PM - 09:00 PM',
    issueType: 'Quality Grievance',
    amount: 1701,
    priority: 'Low',
    status: 'Rejected',
    internalNotes: [
      { id: 1, note: 'Customer claimed floodlight flicker. Venue CCTV showed full 60 mins gameplay with lights operational.', author: 'Super Admin', date: '2026-10-26 11:00 AM' }
    ],
    originalTransactionRef: 'TXN-PAY-441029',
    refundTransactionRef: '',
    createdAt: '2026-10-26',
    resolvedAt: '2026-10-26 11:30 AM'
  }
];

export const defaultCoupons = [
  {
    id: 'cpn-1',
    code: 'PLAY50',
    description: '50% off on all Box Cricket & Football grounds',
    discountType: 'percentage',
    discountValue: 50,
    minBookingAmount: 1000,
    maxDiscount: 350,
    usageLimit: 500,
    usedCount: 182,
    expiryDate: '2026-12-31',
    isActive: true,
    createdAt: '2026-10-01'
  },
  {
    id: 'cpn-2',
    code: 'MONSOON200',
    description: 'Flat ₹200 off on covered arena bookings',
    discountType: 'fixed',
    discountValue: 200,
    minBookingAmount: 1400,
    maxDiscount: 200,
    usageLimit: 250,
    usedCount: 94,
    expiryDate: '2026-11-30',
    isActive: true,
    createdAt: '2026-10-15'
  },
  {
    id: 'cpn-3',
    code: 'FIRSTPASS',
    description: 'Flat ₹150 discount for newly registered players',
    discountType: 'fixed',
    discountValue: 150,
    minBookingAmount: 800,
    maxDiscount: 150,
    usageLimit: 1000,
    usedCount: 412,
    expiryDate: '2026-12-31',
    isActive: true,
    createdAt: '2026-09-01'
  },
  {
    id: 'cpn-4',
    code: 'DIWALI25',
    description: 'Festive season 25% discount across all metro hubs',
    discountType: 'percentage',
    discountValue: 25,
    minBookingAmount: 1200,
    maxDiscount: 500,
    usageLimit: 300,
    usedCount: 45,
    expiryDate: '2026-11-15',
    isActive: true,
    createdAt: '2026-10-20'
  }
];

export const defaultAnnouncements = [
  {
    id: 'ann-1',
    title: 'Monsoon Safety & Turf Drainage Standard Operating Procedure',
    message: 'All commercial arena partners are required to inspect underground drainage lines and ensure non-slip mats are installed around player entry gates.',
    target: 'turf_owners',
    type: 'warning',
    status: 'Active',
    createdAt: '2026-10-28',
    expiresAt: '2026-11-15'
  },
  {
    id: 'ann-2',
    title: 'PlaySlot Premier Box Cricket Championship Registrations Now Live!',
    message: 'Exclusive weekend tournament slots are open. Players can register full squads through tournament partner arenas with verified refereeing.',
    target: 'all',
    type: 'info',
    status: 'Active',
    createdAt: '2026-10-25',
    expiresAt: '2026-11-20'
  },
  {
    id: 'ann-3',
    title: 'Scheduled Core Database & Cloud Infrastructure Maintenance',
    message: 'PlaySlot backend services will undergo security patches on Sunday between 02:00 AM and 03:00 AM IST. Slot booking will remain uninterrupted.',
    target: 'all',
    type: 'maintenance',
    status: 'Scheduled',
    createdAt: '2026-10-29',
    expiresAt: '2026-11-01'
  }
];

export const defaultAuditLogs = [
  {
    id: 'log-101',
    actorName: 'Super Administrator',
    actorEmail: 'admin@playslot.com',
    category: 'Turf Governance',
    action: 'Emergency Venue Status Update',
    affectedRecord: 'Thunderbolts Arena & Box Turf (turf-1)',
    details: 'Venue verified with active floodlighting and certified rubber infill turf.',
    timestamp: '2026-10-29 11:21:52 PM',
    outcome: 'Success'
  },
  {
    id: 'log-102',
    actorName: 'Super Administrator',
    actorEmail: 'admin@playslot.com',
    category: 'Finance & Payouts',
    action: 'Reconciled Owner Settlement',
    affectedRecord: 'Payout #PO-1081 (₹16,560)',
    details: 'Disbursed net earnings after 10% platform commission via RTGS UTR-HDFC-9928174102.',
    timestamp: '2026-10-28 04:30:15 PM',
    outcome: 'Success'
  },
  {
    id: 'log-103',
    actorName: 'Super Administrator',
    actorEmail: 'admin@playslot.com',
    category: 'Support & Refunds',
    action: 'Dispute Approved & Refund Dispatched',
    affectedRecord: 'Ticket #DSP-502 (₹1,701)',
    details: 'Double charge confirmed on gateway. Refund initiated to customer via RFND-RZP-99210492.',
    timestamp: '2026-10-28 05:40:00 PM',
    outcome: 'Success'
  },
  {
    id: 'log-104',
    actorName: 'Super Administrator',
    actorEmail: 'admin@playslot.com',
    category: 'Partner Onboarding',
    action: 'Approved Venue Partner Application',
    affectedRecord: 'Skyline FIFA Football Ground (app-2)',
    details: 'Compliance documentation verified and venue published to Bengaluru live catalog.',
    timestamp: '2026-10-27 10:15:30 AM',
    outcome: 'Success'
  },
  {
    id: 'log-105',
    actorName: 'Super Administrator',
    actorEmail: 'admin@playslot.com',
    category: 'Coupons & Promos',
    action: 'Created Promotional Campaign',
    affectedRecord: 'Coupon Code: DIWALI25',
    details: 'Published 25% discount cap ₹500 with limit 300 uses.',
    timestamp: '2026-10-20 02:00:00 PM',
    outcome: 'Success'
  }
];

export const defaultAdminSettings = {
  platformCommissionRate: 10,
  defaultCancellationWindowHours: 4,
  maintenanceMode: false,
  supportEmail: 'admin@playslot.com',
  supportPhone: '+91 1800 200 4567',
  emergencyNotice: ''
};

