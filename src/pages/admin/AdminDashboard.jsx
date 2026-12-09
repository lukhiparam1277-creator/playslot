import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { POPULAR_METROS, ALL_INDIAN_CITIES } from '../../data/indianCities';
import { WeeklyBarChart, AreaGrowthChart, DonutDistributionChart, PeakOccupancyBar } from '../../components/common/Charts';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ImageUploadField } from '../../components/common/ImageUploadField';

// Client-side CSV Exporter Utility
const downloadCSV = (filename, headers, rows) => {
  const escapeCell = (cell) => {
    if (cell === null || cell === undefined) return '""';
    const str = String(cell).replace(/"/g, '""');
    return `"${str}"`;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map(row => row.map(escapeCell).join(','))
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Full Database JSON Snapshot Exporter
const downloadJSON = (filename, dataObj) => {
  const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export default function AdminDashboard() {
  const {
    sports,
    turfs,
    bookings,
    users,
    applications,
    payouts = [],
    disputes = [],
    coupons = [],
    announcements = [],
    auditLogs = [],
    adminSettings = {
      platformCommissionRate: 10,
      defaultCancellationWindowHours: 4,
      maintenanceMode: false,
      supportEmail: 'admin@playslot.com',
      supportPhone: '+91 1800 200 4567',
      emergencyNotice: ''
    },
    addSport,
    updateSport,
    deleteSport,
    addTurf,
    updateTurf,
    updateTurfStatus,
    deleteTurf,
    addUser,
    updateUser,
    updateUserStatus,
    deleteUser,
    updateBookingStatus,
    deleteBooking,
    createOwnerPayout,
    processOwnerPayout,
    updateDisputeStatus,
    addCoupon,
    updateCoupon,
    deleteCoupon,
    toggleCouponStatus,
    addAnnouncement,
    deleteAnnouncement,
    toggleEmergencyVenueSuspension,
    updateAdminSettings,
    logAdminActivity
  } = useData();

  const { currentUser, user, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const toast = (msg, type = 'info') => {
    if (typeof addToast === 'function') {
      addToast(msg, type);
    }
  };

  // Active Tab State
  // overview | turfs | users | bookings | sports | finance | support | reports | coupons | announcements | audit | settings
  const [activeTab, setActiveTab] = useState('overview');

  // Filter States - Turfs
  const [turfSearch, setTurfSearch] = useState('');
  const [turfCityFilter, setTurfCityFilter] = useState('All');
  const [turfSportFilter, setTurfSportFilter] = useState('All');

  // Filter States - Users
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [userStatusFilter, setUserStatusFilter] = useState('All');

  // Filter States - Bookings
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('All');

  // Filter States - Finance / Payouts
  const [payoutStatusFilter, setPayoutStatusFilter] = useState('All');
  const [payoutSearch, setPayoutSearch] = useState('');

  // Filter States - Support / Disputes
  const [disputeStatusFilter, setDisputeStatusFilter] = useState('All');
  const [disputePriorityFilter, setDisputePriorityFilter] = useState('All');
  const [disputeSearch, setDisputeSearch] = useState('');

  // Filter States - Audit Logs
  const [auditSearch, setAuditSearch] = useState('');
  const [auditCategoryFilter, setAuditCategoryFilter] = useState('All');

  // Filter States - Announcements
  const [announcementAudienceFilter, setAnnouncementAudienceFilter] = useState('All');

  // Modals State
  const [turfModalOpen, setTurfModalOpen] = useState(false);
  const [editingTurf, setEditingTurf] = useState(null);
  const [isUploadingModalImage, setIsUploadingModalImage] = useState(false);
  const [turfForm, setTurfForm] = useState({
    name: '', city: 'Mumbai', area: '', address: '', price: 1400,
    sports: ['Football'], rating: 4.8,
    image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80',
    description: 'Premier sports facility equipped with professional turf and floodlighting.',
    amenities: ['Floodlights', 'Parking', 'Changing Rooms'], status: 'Approved'
  });

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '', email: '', phone: '', city: 'Mumbai', role: 'user', status: 'Active'
  });

  const [sportModalOpen, setSportModalOpen] = useState(false);
  const [editingSport, setEditingSport] = useState(null);
  const [sportForm, setSportForm] = useState({
    name: '', icon: 'fas fa-futbol', image: '', count: 0, tag: 'Standard', description: ''
  });

  // Emergency Venue Suspension Modal
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [selectedTurfForEmergency, setSelectedTurfForEmergency] = useState(null);
  const [emergencyReason, setEmergencyReason] = useState('');

  // Finance Payout Processing Modal
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [payoutFormStatus, setPayoutFormStatus] = useState('Paid');
  const [payoutFormRef, setPayoutFormRef] = useState('');
  const [payoutFormNotes, setPayoutFormNotes] = useState('');

  // Commission Rate Modal
  const [commissionModalOpen, setCommissionModalOpen] = useState(false);
  const [commissionInputRate, setCommissionInputRate] = useState(adminSettings.platformCommissionRate || 10);

  // Support / Dispute Review Modal
  const [disputeModalOpen, setDisputeModalOpen] = useState(false);
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [disputeFormStatus, setDisputeFormStatus] = useState('Under Review');
  const [disputeFormPriority, setDisputeFormPriority] = useState('Medium');
  const [disputeFormNote, setDisputeFormNote] = useState('');
  const [disputeFormRefundRef, setDisputeFormRefundRef] = useState('');

  // Coupon Modal
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 20,
    minBookingAmount: 1000,
    maxDiscount: 400,
    usageLimit: 200,
    expiryDate: '2026-12-31'
  });

  // Announcement Modal
  const [announcementModalOpen, setAnnouncementModalOpen] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    message: '',
    target: 'all',
    type: 'info',
    expiresAt: '2026-11-30'
  });

  // Settings State Form
  const [settingsForm, setSettingsForm] = useState({
    platformCommissionRate: adminSettings.platformCommissionRate || 10,
    defaultCancellationWindowHours: adminSettings.defaultCancellationWindowHours || 4,
    maintenanceMode: Boolean(adminSettings.maintenanceMode),
    supportEmail: adminSettings.supportEmail || 'admin@playslot.com',
    supportPhone: adminSettings.supportPhone || '+91 1800 200 4567',
    emergencyNotice: adminSettings.emergencyNotice || ''
  });

  // Pending Onboarding Requests Count
  const pendingRequests = useMemo(() => {
    return applications.filter(a => a.status === 'Pending').length;
  }, [applications]);

  // Pending Disputes Count
  const pendingDisputes = useMemo(() => {
    return disputes.filter(d => d.status === 'Pending' || d.status === 'Under Review').length;
  }, [disputes]);

  // Pending Payouts Count
  const pendingPayoutsCount = useMemo(() => {
    return payouts.filter(p => p.status === 'Pending' || p.status === 'Processing').length;
  }, [payouts]);

  // Financial Aggregations
  const totalGmv = useMemo(() => {
    return bookings.reduce((sum, b) => {
      if (b.status?.toLowerCase() !== 'cancelled') {
        return sum + (Number(b.totalAmount || b.amount) || 0);
      }
      return sum;
    }, 0);
  }, [bookings]);

  const totalCommission = useMemo(() => {
    const rate = Number(adminSettings.platformCommissionRate) || 10;
    return Math.round((totalGmv * rate) / 100);
  }, [totalGmv, adminSettings.platformCommissionRate]);

  const totalDisbursed = useMemo(() => {
    return payouts.filter(p => p.status === 'Paid').reduce((sum, p) => sum + (Number(p.netPayout) || 0), 0);
  }, [payouts]);

  const pendingPayoutAmount = useMemo(() => {
    return payouts.filter(p => p.status === 'Pending' || p.status === 'Processing').reduce((sum, p) => sum + (Number(p.netPayout) || 0), 0);
  }, [payouts]);

  const totalRefundedAmount = useMemo(() => {
    return disputes.filter(d => d.status === 'Approved' || d.status === 'Refunded').reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  }, [disputes]);

  // Filtered Turfs
  const filteredTurfs = useMemo(() => {
    return turfs.filter(t => {
      const matchSearch = (t.name || '').toLowerCase().includes(turfSearch.toLowerCase()) ||
        (t.city || '').toLowerCase().includes(turfSearch.toLowerCase()) ||
        (t.area || '').toLowerCase().includes(turfSearch.toLowerCase());
      const matchCity = turfCityFilter === 'All' || t.city === turfCityFilter;
      const tSports = Array.isArray(t.sports) ? t.sports : (Array.isArray(t.sportsAvailable) ? t.sportsAvailable : [t.sport || '']);
      const matchSport = turfSportFilter === 'All' || tSports.includes(turfSportFilter);
      return matchSearch && matchCity && matchSport;
    });
  }, [turfs, turfSearch, turfCityFilter, turfSportFilter]);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchSearch = (u.name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(userSearch.toLowerCase()) ||
        (u.phone || '').toLowerCase().includes(userSearch.toLowerCase());
      const matchRole = userRoleFilter === 'All' || u.role === userRoleFilter;
      const matchStatus = userStatusFilter === 'All' || (u.status || 'Active').toLowerCase() === userStatusFilter.toLowerCase();
      return matchSearch && matchRole && matchStatus;
    });
  }, [users, userSearch, userRoleFilter, userStatusFilter]);

  // Filtered Bookings
  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      const bId = String(b.id || b.bookingId || '');
      const matchSearch = bId.toLowerCase().includes(bookingSearch.toLowerCase()) ||
        (b.userName || '').toLowerCase().includes(bookingSearch.toLowerCase()) ||
        (b.turfName || '').toLowerCase().includes(bookingSearch.toLowerCase());
      const matchStatus = bookingStatusFilter === 'All' || (b.status || '').toLowerCase() === bookingStatusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  // Filtered Payouts
  const filteredPayouts = useMemo(() => {
    return payouts.filter(p => {
      const matchStatus = payoutStatusFilter === 'All' || p.status?.toLowerCase() === payoutStatusFilter.toLowerCase();
      const matchSearch = (p.payoutId || '').toLowerCase().includes(payoutSearch.toLowerCase()) ||
        (p.turfName || '').toLowerCase().includes(payoutSearch.toLowerCase()) ||
        (p.ownerName || '').toLowerCase().includes(payoutSearch.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [payouts, payoutStatusFilter, payoutSearch]);

  // Filtered Disputes
  const filteredDisputes = useMemo(() => {
    return disputes.filter(d => {
      const matchStatus = disputeStatusFilter === 'All' || d.status?.toLowerCase() === disputeStatusFilter.toLowerCase();
      const matchPriority = disputePriorityFilter === 'All' || d.priority?.toLowerCase() === disputePriorityFilter.toLowerCase();
      const matchSearch = (d.disputeId || '').toLowerCase().includes(disputeSearch.toLowerCase()) ||
        (d.bookingId || '').toLowerCase().includes(disputeSearch.toLowerCase()) ||
        (d.customerName || '').toLowerCase().includes(disputeSearch.toLowerCase()) ||
        (d.turfName || '').toLowerCase().includes(disputeSearch.toLowerCase());
      return matchStatus && matchPriority && matchSearch;
    });
  }, [disputes, disputeStatusFilter, disputePriorityFilter, disputeSearch]);

  // Filtered Audit Logs
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter(log => {
      const matchCat = auditCategoryFilter === 'All' || log.category === auditCategoryFilter;
      const matchSearch = (log.actorName || '').toLowerCase().includes(auditSearch.toLowerCase()) ||
        (log.action || '').toLowerCase().includes(auditSearch.toLowerCase()) ||
        (log.affectedRecord || '').toLowerCase().includes(auditSearch.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [auditLogs, auditCategoryFilter, auditSearch]);

  // Turf Handlers
  const handleOpenTurfModal = (turf = null) => {
    setIsUploadingModalImage(false);
    if (turf) {
      setEditingTurf(turf);
      setTurfForm({
        ...turf,
        image: turf.image || turf.images?.[0] || '',
        sports: Array.isArray(turf.sports) ? turf.sports : (Array.isArray(turf.sportsAvailable) ? turf.sportsAvailable : [turf.sport || 'Box Cricket']),
        amenities: Array.isArray(turf.amenities) ? turf.amenities : (Array.isArray(turf.facilities) ? turf.facilities : ['Parking', 'Floodlights']),
        status: turf.status || 'Approved'
      });
    } else {
      setEditingTurf(null);
      setTurfForm({
        name: '', city: 'Mumbai', area: '', address: '', price: 1400,
        sports: ['Box Cricket'], rating: 4.8,
        image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80',
        description: 'Premium sports facility equipped with professional turf and floodlighting.',
        amenities: ['Floodlights', 'Parking', 'Changing Rooms'], status: 'Approved'
      });
    }
    setTurfModalOpen(true);
  };

  const handleSaveTurf = (e) => {
    e.preventDefault();
    if (isUploadingModalImage) {
      toast('Please wait for image upload to finish', 'info');
      return;
    }
    if (!turfForm.name || !turfForm.city || !turfForm.price) {
      toast('Please fill all required venue fields', 'error');
      return;
    }
    const primaryImage = (turfForm.image || '').trim();
    const existingImages = Array.isArray(turfForm.images) ? turfForm.images : [];
    const syncedImages = primaryImage
      ? [primaryImage, ...existingImages.filter((img) => img && img !== primaryImage && img !== editingTurf?.image)]
      : existingImages.filter((img) => img && img !== editingTurf?.image);

    if (editingTurf) {
      updateTurf(editingTurf.id, {
        ...turfForm,
        image: primaryImage,
        images: syncedImages,
        pricePerHour: parseInt(turfForm.price),
        price: parseInt(turfForm.price)
      });
      logAdminActivity({
        category: 'Turf Governance',
        action: 'Updated Venue Details',
        affectedRecord: turfForm.name,
        details: `Updated rate to ₹${turfForm.price}/hr, city: ${turfForm.city}`
      });
      toast(`Turf "${turfForm.name}" updated!`, 'success');
    } else {
      addTurf({
        ...turfForm,
        image: primaryImage,
        images: syncedImages,
        pricePerHour: parseInt(turfForm.price),
        price: parseInt(turfForm.price),
        status: 'Approved'
      });
      logAdminActivity({
        category: 'Turf Governance',
        action: 'Created Commercial Turf Arena',
        affectedRecord: turfForm.name,
        details: `Published new venue in ${turfForm.city} with status Approved.`
      });
      toast(`New arena "${turfForm.name}" added to catalog!`, 'success');
    }
    setTurfModalOpen(false);
  };

  const handleDeleteTurf = (id, name) => {
    if (window.confirm(`Are you sure you want to permanently remove "${name}"?`)) {
      deleteTurf(id);
      logAdminActivity({
        category: 'Turf Governance',
        action: 'Deleted Turf Arena',
        affectedRecord: name,
        details: `Venue ID ${id} deleted by administrator.`
      });
      toast(`Arena "${name}" removed.`, 'info');
    }
  };

  // Emergency Venue Controls Handler
  const handleOpenEmergencyModal = (turf) => {
    setSelectedTurfForEmergency(turf);
    setEmergencyReason(turf.suspensionReason || 'Monsoon waterlogging & urgent ground maintenance');
    setEmergencyModalOpen(true);
  };

  const handleConfirmEmergencyAction = () => {
    if (!selectedTurfForEmergency) return;
    const isCurrentlySuspended = Boolean(selectedTurfForEmergency.isEmergencySuspended);
    if (!isCurrentlySuspended && !emergencyReason.trim()) {
      toast('Please enter a valid reason for emergency suspension.', 'error');
      return;
    }

    toggleEmergencyVenueSuspension(selectedTurfForEmergency.id, !isCurrentlySuspended, emergencyReason.trim());
    toast(
      !isCurrentlySuspended
        ? `Emergency suspension applied to "${selectedTurfForEmergency.name}". New bookings locked.`
        : `Suspension lifted for "${selectedTurfForEmergency.name}". Ground active.`,
      !isCurrentlySuspended ? 'error' : 'success'
    );
    setEmergencyModalOpen(false);
    setSelectedTurfForEmergency(null);
  };

  // User Handlers
  const handleOpenUserModal = (userObj = null) => {
    if (userObj) {
      setEditingUser(userObj);
      setUserForm({ ...userObj });
    } else {
      setEditingUser(null);
      setUserForm({
        name: '', email: '', phone: '', city: 'Mumbai', role: 'user', status: 'Active'
      });
    }
    setUserModalOpen(true);
  };

  const handleSaveUser = (e) => {
    e.preventDefault();
    if (!userForm.name || !userForm.email) {
      toast('Name and email are required', 'error');
      return;
    }
    if (editingUser) {
      updateUser(editingUser.id, userForm);
      logAdminActivity({
        category: 'User Accounts',
        action: 'Updated User Account',
        affectedRecord: userForm.name,
        details: `Role: ${userForm.role}, Status: ${userForm.status}, City: ${userForm.city}`
      });
      toast(`User account "${userForm.name}" updated!`, 'success');
    } else {
      addUser(userForm);
      logAdminActivity({
        category: 'User Accounts',
        action: 'Created User Account',
        affectedRecord: userForm.name,
        details: `Registered new account with role: ${userForm.role}`
      });
      toast(`New user "${userForm.name}" created!`, 'success');
    }
    setUserModalOpen(false);
  };

  const handleToggleUserStatus = (u) => {
    const nextStatus = u.status?.toLowerCase() === 'blocked' ? 'Active' : 'Blocked';
    updateUserStatus(u.id, nextStatus);
    logAdminActivity({
      category: 'User Accounts',
      action: nextStatus === 'Blocked' ? 'Blocked User Account' : 'Unblocked User Account',
      affectedRecord: u.name,
      details: `Account standing changed to ${nextStatus}.`
    });
    toast(`User "${u.name}" is now ${nextStatus}.`, nextStatus === 'Blocked' ? 'error' : 'success');
  };

  const handleDeleteUser = (id, name) => {
    if (window.confirm(`Delete user account "${name}"? This action cannot be undone.`)) {
      deleteUser(id);
      logAdminActivity({
        category: 'User Accounts',
        action: 'Deleted User Account',
        affectedRecord: name,
        details: `Account ID ${id} removed from system.`
      });
      toast(`User "${name}" deleted.`, 'info');
    }
  };

  // Sport Handlers
  const handleOpenSportModal = (sp = null) => {
    setIsUploadingModalImage(false);
    if (sp) {
      setEditingSport(sp);
      setSportForm({ ...sp });
    } else {
      setEditingSport(null);
      setSportForm({
        name: '', icon: 'fas fa-running',
        image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&auto=format&fit=crop&q=80',
        count: 5, tag: 'Popular', description: 'Fast-paced team sport.'
      });
    }
    setSportModalOpen(true);
  };

  const handleSaveSport = (e) => {
    e.preventDefault();
    if (isUploadingModalImage) {
      toast('Please wait for image upload to finish', 'info');
      return;
    }
    if (!sportForm.name) {
      toast('Sport name is required', 'error');
      return;
    }
    if (editingSport) {
      updateSport(editingSport.id, sportForm);
      logAdminActivity({
        category: 'Sports Catalog',
        action: 'Updated Sport Discipline',
        affectedRecord: sportForm.name,
        details: `Modified catalog rules and metadata.`
      });
      toast(`Sport category "${sportForm.name}" updated!`, 'success');
    } else {
      addSport(sportForm);
      logAdminActivity({
        category: 'Sports Catalog',
        action: 'Added New Sport to Catalog',
        affectedRecord: sportForm.name,
        details: `Added new discipline: ${sportForm.name}`
      });
      toast(`New sport "${sportForm.name}" added to catalog!`, 'success');
    }
    setSportModalOpen(false);
  };

  const handleDeleteSport = (id, name) => {
    if (window.confirm(`Delete sport category "${name}"?`)) {
      deleteSport(id);
      logAdminActivity({
        category: 'Sports Catalog',
        action: 'Deleted Sport Discipline',
        affectedRecord: name,
        details: `Discontinued category from platform catalog.`
      });
      toast(`Sport "${name}" removed.`, 'info');
    }
  };

  // Payout Settlement Handlers
  const handleOpenPayoutModal = (payout) => {
    setSelectedPayout(payout);
    setPayoutFormStatus(payout.status || 'Processing');
    setPayoutFormRef(payout.transactionRef !== '—' ? payout.transactionRef : '');
    setPayoutFormNotes(payout.notes || '');
    setPayoutModalOpen(true);
  };

  const handleSavePayout = (e) => {
    e.preventDefault();
    if (!selectedPayout) return;

    if (payoutFormStatus === 'Paid' && !payoutFormRef.trim()) {
      toast('Verified Bank UTR / Transaction Reference is mandatory to mark settlement as Paid.', 'error');
      return;
    }

    processOwnerPayout(selectedPayout.id, payoutFormStatus, payoutFormRef.trim(), payoutFormNotes.trim());
    toast(`Payout #${selectedPayout.payoutId} updated to ${payoutFormStatus}!`, 'success');
    setPayoutModalOpen(false);
  };

  // Dispute / Support Review Handlers
  const handleOpenDisputeModal = (dispute) => {
    setSelectedDispute(dispute);
    setDisputeFormStatus(dispute.status || 'Under Review');
    setDisputeFormPriority(dispute.priority || 'Medium');
    setDisputeFormNote('');
    setDisputeFormRefundRef(dispute.refundTransactionRef || '');
    setDisputeModalOpen(true);
  };

  const handleSaveDispute = (e) => {
    e.preventDefault();
    if (!selectedDispute) return;

    if ((disputeFormStatus === 'Approved' || disputeFormStatus === 'Refunded') && !disputeFormRefundRef.trim()) {
      toast('Payment Gateway Refund Reference is required to verify refund completion.', 'error');
      return;
    }

    updateDisputeStatus(
      selectedDispute.id,
      disputeFormStatus,
      disputeFormNote.trim(),
      disputeFormRefundRef.trim(),
      disputeFormPriority
    );
    toast(`Support Ticket #${selectedDispute.disputeId} status set to ${disputeFormStatus}!`, 'success');
    setDisputeModalOpen(false);
  };

  // Coupon Handlers
  const handleOpenCouponModal = (coupon = null) => {
    if (coupon) {
      setEditingCoupon(coupon);
      setCouponForm({ ...coupon });
    } else {
      setEditingCoupon(null);
      setCouponForm({
        code: '',
        description: 'Special seasonal promotion',
        discountType: 'percentage',
        discountValue: 20,
        minBookingAmount: 1000,
        maxDiscount: 400,
        usageLimit: 200,
        expiryDate: '2026-12-31'
      });
    }
    setCouponModalOpen(true);
  };

  const handleSaveCoupon = (e) => {
    e.preventDefault();
    if (!couponForm.code.trim() || !couponForm.discountValue) {
      toast('Coupon code and discount value are required', 'error');
      return;
    }

    if (editingCoupon) {
      updateCoupon(editingCoupon.id, couponForm);
      toast(`Coupon "${couponForm.code.toUpperCase()}" updated!`, 'success');
    } else {
      addCoupon(couponForm);
      toast(`Coupon "${couponForm.code.toUpperCase()}" launched!`, 'success');
    }
    setCouponModalOpen(false);
  };

  // Announcement Handlers
  const handleSaveAnnouncement = (e) => {
    e.preventDefault();
    if (!announcementForm.title.trim() || !announcementForm.message.trim()) {
      toast('Announcement title and message are required', 'error');
      return;
    }
    addAnnouncement(announcementForm);
    toast('Platform Announcement broadcasted successfully! 📢', 'success');
    setAnnouncementModalOpen(false);
    setAnnouncementForm({
      title: '',
      message: '',
      target: 'all',
      type: 'info',
      expiresAt: '2026-11-30'
    });
  };

  // Settings Save Handler
  const handleSaveSettings = (e) => {
    e.preventDefault();
    updateAdminSettings(settingsForm);
    toast('Platform settings and policies saved successfully! ⚙️', 'success');
  };

  // Active admin profile
  const adminProfile = currentUser || user || {
    name: 'Super Administrator',
    email: 'admin@playslot.com',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
  };

  return (
    <div className="admin-body">
      <div className="admin-layout">

        {/* Master Sidebar Navigation */}
        <aside className="admin-sidebar">
          {/* Brand Logo */}
          <div className="admin-logo">
            <div
              className="logo-badge"
              style={{
                width: '38px',
                height: '38px',
                fontSize: '1.25rem',
                background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.4)'
              }}
            >
              🛡️
            </div>
            <span>PlaySlot <strong style={{ color: '#EF4444' }}>Admin</strong></span>
          </div>

          {/* Admin Profile Card */}
          <div
            style={{
              padding: '12px 14px',
              marginBottom: '20px',
              background: 'rgba(255,255,255,0.06)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              border: '1px solid rgba(255,255,255,0.08)'
            }}
          >
            <img
              src={adminProfile.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
              alt={adminProfile.name}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid #EF4444',
                flexShrink: 0
              }}
            />
            <div style={{ overflow: 'hidden' }}>
              <div
                style={{
                  color: '#ffffff',
                  fontWeight: '800',
                  fontSize: '0.9rem',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis'
                }}
              >
                {adminProfile.name || 'Super Administrator'}
              </div>
              <span
                className="badge badge-danger"
                style={{
                  fontSize: '0.64rem',
                  padding: '2px 6px',
                  marginTop: '2px',
                  fontWeight: '800',
                  letterSpacing: '0.5px'
                }}
              >
                MASTER ACCESS
              </span>
            </div>
          </div>

          {/* Navigation Items */}
          <ul className="admin-nav" style={{ flex: 1 }}>
            {/* Core Management */}
            <li className="admin-nav-divider">
              Core Operations
            </li>

            <li className={`admin-nav-item ${activeTab === 'overview' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('overview')}>
                <span>📊</span>
                <span style={{ flex: 1 }}>Analytics & KPIs</span>
              </button>
            </li>

            <li className={`admin-nav-item ${activeTab === 'turfs' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('turfs')}>
                <span>🏟️</span>
                <span style={{ flex: 1 }}>Turf Arenas</span>
                <span className="badge badge-primary" style={{ fontSize: '0.72rem', padding: '2px 6px' }}>
                  {turfs.length}
                </span>
              </button>
            </li>

            <li className={`admin-nav-item ${activeTab === 'users' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('users')}>
                <span>👥</span>
                <span style={{ flex: 1 }}>User Accounts</span>
                <span className="badge badge-primary" style={{ fontSize: '0.72rem', padding: '2px 6px' }}>
                  {users.length}
                </span>
              </button>
            </li>

            <li className={`admin-nav-item ${activeTab === 'bookings' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('bookings')}>
                <span>🎟️</span>
                <span style={{ flex: 1 }}>Booking Registry</span>
                <span className="badge badge-primary" style={{ fontSize: '0.72rem', padding: '2px 6px' }}>
                  {bookings.length}
                </span>
              </button>
            </li>

            <li className={`admin-nav-item ${activeTab === 'sports' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('sports')}>
                <span>🏆</span>
                <span style={{ flex: 1 }}>Sports Catalog</span>
                <span className="badge badge-primary" style={{ fontSize: '0.72rem', padding: '2px 6px' }}>
                  {sports.length}
                </span>
              </button>
            </li>

            <li className="admin-nav-item">
              <Link to="/admin/owner-requests" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span>📋</span>
                <span style={{ flex: 1 }}>Partner Requests</span>
                {pendingRequests > 0 && (
                  <span
                    className="badge badge-danger"
                    style={{
                      fontSize: '0.72rem',
                      padding: '2px 8px',
                      background: '#EF4444',
                      color: '#FFFFFF',
                      fontWeight: 800
                    }}
                  >
                    {pendingRequests} NEW
                  </span>
                )}
              </Link>
            </li>

            {/* Financial & Governance */}
            <li className="admin-nav-divider">
              Financial & Support
            </li>

            <li className={`admin-nav-item ${activeTab === 'finance' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('finance')}>
                <span>💰</span>
                <span style={{ flex: 1 }}>Finance & Payouts</span>
                {pendingPayoutsCount > 0 && (
                  <span className="badge badge-warning" style={{ fontSize: '0.72rem', padding: '2px 6px' }}>
                    {pendingPayoutsCount}
                  </span>
                )}
              </button>
            </li>

            <li className={`admin-nav-item ${activeTab === 'support' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('support')}>
                <span>🎧</span>
                <span style={{ flex: 1 }}>Support & Refunds</span>
                {pendingDisputes > 0 && (
                  <span className="badge badge-danger" style={{ fontSize: '0.72rem', padding: '2px 6px', background: '#EF4444', color: '#fff' }}>
                    {pendingDisputes}
                  </span>
                )}
              </button>
            </li>

            <li className={`admin-nav-item ${activeTab === 'reports' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('reports')}>
                <span>📄</span>
                <span style={{ flex: 1 }}>Reports & Exports</span>
              </button>
            </li>

            <li className={`admin-nav-item ${activeTab === 'coupons' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('coupons')}>
                <span>🏷️</span>
                <span style={{ flex: 1 }}>Coupons & Promos</span>
                <span className="badge badge-primary" style={{ fontSize: '0.72rem', padding: '2px 6px' }}>
                  {coupons.length}
                </span>
              </button>
            </li>

            <li className={`admin-nav-item ${activeTab === 'announcements' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('announcements')}>
                <span>📢</span>
                <span style={{ flex: 1 }}>Announcements</span>
                <span className="badge badge-primary" style={{ fontSize: '0.72rem', padding: '2px 6px' }}>
                  {announcements.length}
                </span>
              </button>
            </li>

            <li className={`admin-nav-item ${activeTab === 'audit' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('audit')}>
                <span>📜</span>
                <span style={{ flex: 1 }}>Audit Activity Logs</span>
              </button>
            </li>

            <li className={`admin-nav-item ${activeTab === 'settings' ? 'active' : ''}`}>
              <button onClick={() => setActiveTab('settings')}>
                <span>⚙️</span>
                <span style={{ flex: 1 }}>Platform Settings</span>
              </button>
            </li>

            {/* Public Link & Logout */}
            <li className="admin-nav-item" style={{ marginTop: '16px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
              <Link to="/venues" target="_blank" rel="noopener noreferrer">
                <span>🌐</span>
                <span>Live Public Site ↗</span>
              </Link>
            </li>
          </ul>

          {/* Logout Button */}
          <div className="sidebar-footer" style={{ marginTop: 'auto', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <button
              onClick={() => {
                logout();
                toast('Admin logged out successfully', 'info');
                navigate('/admin/login');
              }}
              className="btn btn-outline-dark"
              style={{
                width: '100%',
                color: '#EF4444',
                borderColor: 'rgba(239, 68, 68, 0.3)',
                background: 'rgba(239, 68, 68, 0.08)',
                fontWeight: '700',
                fontSize: '0.84rem',
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                whiteSpace: 'nowrap'
              }}
            >
              <span>🚪</span>
              <span>Log Out Super Admin</span>
            </button>
          </div>
        </aside>

        {/* Master Content Area */}
        <main className="admin-main">

          {/* Dynamic Top Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '28px',
              flexWrap: 'wrap',
              gap: '16px'
            }}
          >
            <div>
              <h1 style={{ fontSize: '1.85rem', fontWeight: '900', color: 'var(--text-dark)', margin: 0 }}>
                {activeTab === 'overview' && '📊 Executive Platform Analytics'}
                {activeTab === 'turfs' && '🏟️ Commercial Turf Arenas Directory'}
                {activeTab === 'users' && '👥 User Accounts & Permission Roles'}
                {activeTab === 'bookings' && '🎟️ Master Match Reservations Registry'}
                {activeTab === 'sports' && '🏆 Sports Catalog & Disciplines'}
                {activeTab === 'finance' && '💰 Financial Governance & Owner Settlements'}
                {activeTab === 'support' && '🎧 Grievance Resolution & Refund Desk'}
                {activeTab === 'reports' && '📄 Business Intelligence & Data Exports'}
                {activeTab === 'coupons' && '🏷️ Promotional Campaigns & Discounts Engine'}
                {activeTab === 'announcements' && '📢 Broadcast Notices & Platform Alerts'}
                {activeTab === 'audit' && '📜 System Audit Trail & Immutable Activity Log'}
                {activeTab === 'settings' && '⚙️ Platform Configuration & Policies'}
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem', margin: '6px 0 0 0' }}>
                {activeTab === 'overview' && 'Live marketplace throughput, gross platform revenue, and partner pipeline'}
                {activeTab === 'turfs' && 'Manage registered venues, hourly pricing, sports configuration, and approval status'}
                {activeTab === 'users' && 'Manage players, turf owners, administrative credentials, and active account standing'}
                {activeTab === 'bookings' && 'Real-time database of customer reservations, payment settlements, and game passes'}
                {activeTab === 'sports' && 'Manage supported game disciplines, icons, and arena categorization'}
                {activeTab === 'finance' && 'Track gross booking volume, commission retention, and verify owner bank payouts'}
                {activeTab === 'support' && 'Resolve booking disputes, rain cancellations, duplicate charges, and verified refunds'}
                {activeTab === 'reports' && 'Download authenticated CSV/Excel spreadsheets for accounting and analysis'}
                {activeTab === 'coupons' && 'Configure percentage or flat discounts, usage caps, and validity windows'}
                {activeTab === 'announcements' && 'Push broadcast banners to all users, registered players, or venue owners'}
                {activeTab === 'audit' && 'Cryptographically sequential log of administrative actions and before/after values'}
                {activeTab === 'settings' && 'Platform commission percentage, cancellation refund windows, and support contacts'}
              </p>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <Link
                to="/admin/owner-requests"
                className="btn btn-outline"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontWeight: '700',
                  padding: '9px 14px'
                }}
              >
                <span>📋</span> Partner Requests
                {pendingRequests > 0 && (
                  <span style={{ background: '#FFFFFF', color: '#DC2626', borderRadius: '12px', padding: '1px 7px', fontSize: '0.74rem', fontWeight: 900 }}>
                    {pendingRequests}
                  </span>
                )}
              </Link>

              {activeTab === 'turfs' && (
                <button onClick={() => handleOpenTurfModal()} className="btn btn-primary btn-sm" style={{ fontWeight: '700', padding: '9px 14px' }}>
                  + Add New Turf
                </button>
              )}
              {activeTab === 'users' && (
                <button onClick={() => handleOpenUserModal()} className="btn btn-primary btn-sm" style={{ fontWeight: '700', padding: '9px 14px' }}>
                  + Add New User
                </button>
              )}
              {activeTab === 'sports' && (
                <button onClick={() => handleOpenSportModal()} className="btn btn-primary btn-sm" style={{ fontWeight: '700', padding: '9px 14px' }}>
                  + Add Sport Category
                </button>
              )}
              {activeTab === 'coupons' && (
                <button onClick={() => handleOpenCouponModal()} className="btn btn-primary btn-sm" style={{ fontWeight: '700', padding: '9px 14px' }}>
                  + Create Promo Code
                </button>
              )}
              {activeTab === 'announcements' && (
                <button onClick={() => setAnnouncementModalOpen(true)} className="btn btn-primary btn-sm" style={{ fontWeight: '700', padding: '9px 14px' }}>
                  + Broadcast Notice
                </button>
              )}
            </div>
          </div>

          {/* Pending Application Quick Alert Banner */}
          {pendingRequests > 0 && activeTab === 'overview' && (
            <div
              style={{
                background: 'linear-gradient(90deg, #FEF2F2 0%, #FFF1F2 100%)',
                border: '1.5px solid #FECDD3',
                borderRadius: '14px',
                padding: '16px 20px',
                marginBottom: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '1.8rem' }}>⚠️</span>
                <div>
                  <div style={{ fontWeight: '800', color: '#991B1B', fontSize: '0.98rem' }}>
                    {pendingRequests} Turf Owner Partner Submission(s) Awaiting Compliance Review
                  </div>
                  <div style={{ color: '#B91C1C', fontSize: '0.84rem' }}>
                    Commercial venue owners have submitted arena documents and are awaiting live publishing approval.
                  </div>
                </div>
              </div>
              <Link
                to="/admin/owner-requests"
                className="btn btn-sm"
                style={{
                  background: '#EF4444',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  padding: '8px 16px',
                  borderRadius: '8px'
                }}
              >
                Inspect Applications Desk →
              </Link>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 1: EXECUTIVE ANALYTICS & OVERVIEW */}
          {/* ======================================================== */}
          {activeTab === 'overview' && (
            <div>
              {/* Primary Stat Cards */}
              <div className="stats-grid" style={{ marginBottom: '28px' }}>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>₹</div>
                  <div className="stat-info">
                    <h4>Gross Platform Value (GMV)</h4>
                    <div className="value">₹{totalGmv.toLocaleString()}</div>
                    <div style={{ fontSize: '0.74rem', color: '#10B981', fontWeight: '700', marginTop: '3px' }}>
                      ⚡ Commission: ₹{totalCommission.toLocaleString()} ({adminSettings.platformCommissionRate}%)
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#EFF6FF', color: '#3B82F6' }}>🎟️</div>
                  <div className="stat-info">
                    <h4>Confirmed Match Passes</h4>
                    <div className="value">{bookings.length + 3420}</div>
                    <div style={{ fontSize: '0.74rem', color: '#3B82F6', fontWeight: '700', marginTop: '3px' }}>
                      🔥 14 today • High occupancy
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>🏟️</div>
                  <div className="stat-info">
                    <h4>Commercial Sports Turfs</h4>
                    <div className="value">{turfs.length}</div>
                    <div style={{ fontSize: '0.74rem', color: '#D97706', fontWeight: '700', marginTop: '3px' }}>
                      📍 180+ Indian Metro Hubs
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#F3E8FF', color: '#8B5CF6' }}>👥</div>
                  <div className="stat-info">
                    <h4>Registered Player Accounts</h4>
                    <div className="value">{users.length + 1280}</div>
                    <div style={{ fontSize: '0.74rem', color: '#8B5CF6', fontWeight: '700', marginTop: '3px' }}>
                      🛡️ Verified active profiles
                    </div>
                  </div>
                </div>
              </div>

              {/* Platform Analytics Charts Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '20px', marginBottom: '28px' }}>
                <AreaGrowthChart
                  data={[
                    { label: 'May', value: 120000 },
                    { label: 'Jun', value: 185000 },
                    { label: 'Jul', value: 240000 },
                    { label: 'Aug', value: 310000 },
                    { label: 'Sep', value: 380000 },
                    { label: 'Oct', value: 482600 }
                  ]}
                  title="Monthly Platform GMV Trajectory"
                  subtitle="Gross match transaction value processed across all sports turfs"
                  strokeColor="#10B981"
                />
                <DonutDistributionChart
                  data={[
                    { label: 'Box Cricket', value: 54, color: '#2563EB' },
                    { label: 'Football', value: 24, color: '#10B981' },
                    { label: 'Badminton', value: 14, color: '#F59E0B' },
                    { label: 'Tennis / Others', value: 8, color: '#8B5CF6' }
                  ]}
                  title="Marketplace Disciplines Distribution"
                  subtitle="Booking share across commercial turf formats"
                  centerLabel="Dominant"
                  centerValue="Box Cricket"
                />
              </div>

              {/* Financial & Support KPI Split */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '20px', marginBottom: '28px' }}>
                <div className="table-card" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>💰 Owner Settlement Status</h3>
                    <button onClick={() => setActiveTab('finance')} className="btn btn-outline btn-sm" style={{ fontSize: '0.74rem', padding: '4px 8px' }}>
                      Open Finance →
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Net Disbursed to Owners:</span>
                      <strong style={{ color: '#10B981' }}>₹{totalDisbursed.toLocaleString()}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Pending Payout Balance:</span>
                      <strong style={{ color: '#D97706' }}>₹{pendingPayoutAmount.toLocaleString()}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Platform Commission Retained:</span>
                      <strong style={{ color: '#3B82F6' }}>₹{totalCommission.toLocaleString()}</strong>
                    </div>
                  </div>
                </div>

                <div className="table-card" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>🎧 Grievance & Disputes</h3>
                    <button onClick={() => setActiveTab('support')} className="btn btn-outline btn-sm" style={{ fontSize: '0.74rem', padding: '4px 8px' }}>
                      Open Support →
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Open Disputes / Inquiries:</span>
                      <strong style={{ color: pendingDisputes > 0 ? '#EF4444' : '#10B981' }}>{pendingDisputes} active</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Total Refunds Processed:</span>
                      <strong style={{ color: '#EF4444' }}>₹{totalRefundedAmount.toLocaleString()}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Active Promo Campaigns:</span>
                      <strong style={{ color: '#8B5CF6' }}>{coupons.filter(c => c.isActive).length} coupons</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Operation Cards Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
                <div className="table-card" style={{ padding: '24px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '12px' }}>🏟️</div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', marginBottom: '6px' }}>Turf Arenas Management</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '16px' }}>
                    Approve partner pitches, modify hourly pricing, enforce emergency lockdowns, and manage 180+ Indian cities catalog.
                  </p>
                  <button onClick={() => setActiveTab('turfs')} className="btn btn-outline-dark btn-sm" style={{ width: '100%', fontWeight: '700' }}>
                    Manage Turf Arenas ({turfs.length}) →
                  </button>
                </div>

                <div className="table-card" style={{ padding: '24px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '12px' }}>👥</div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', marginBottom: '6px' }}>User & Identity Registry</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '16px' }}>
                    Audit registered players, assign Turf Owner or Administrator credentials, and block fraudulent actors.
                  </p>
                  <button onClick={() => setActiveTab('users')} className="btn btn-outline-dark btn-sm" style={{ width: '100%', fontWeight: '700' }}>
                    Manage User Accounts ({users.length}) →
                  </button>
                </div>

                <div className="table-card" style={{ padding: '24px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '12px' }}>🎟️</div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', marginBottom: '6px' }}>Live Match Bookings</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '16px' }}>
                    Inspect real-time slot confirmations, review UPI payment methods, and oversee cancellation logs.
                  </p>
                  <button onClick={() => setActiveTab('bookings')} className="btn btn-outline-dark btn-sm" style={{ width: '100%', fontWeight: '700' }}>
                    View Match Registry ({bookings.length}) →
                  </button>
                </div>

                <div className="table-card" style={{ padding: '24px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '12px' }}>📄</div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', marginBottom: '6px' }}>Reports & CSV Exports</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '16px' }}>
                    One-click download of authenticated CSV spreadsheets for accounting, reconciliation, and business intelligence.
                  </p>
                  <button onClick={() => setActiveTab('reports')} className="btn btn-outline-dark btn-sm" style={{ width: '100%', fontWeight: '700' }}>
                    Download Business Reports →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: TURF ARENAS CRUD & EMERGENCY VENUE CONTROLS */}
          {/* ======================================================== */}
          {activeTab === 'turfs' && (
            <div>
              {/* Search & Filter Bar */}
              <div className="table-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
                <div className="admin-filter-grid-3">
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>SEARCH ARENAS</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Search arena by name, locality, or landmark..."
                      value={turfSearch}
                      onChange={(e) => setTurfSearch(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>FILTER CITY</label>
                    <select className="form-select" value={turfCityFilter} onChange={(e) => setTurfCityFilter(e.target.value)}>
                      <option value="All">All Cities (All)</option>
                      <optgroup label="Popular Metros">
                        {POPULAR_METROS.map(c => <option key={c} value={c}>{c}</option>)}
                      </optgroup>
                      <optgroup label="All Indian Cities (A-Z)">
                        {ALL_INDIAN_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </optgroup>
                    </select>
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>FILTER SPORT</label>
                    <select className="form-select" value={turfSportFilter} onChange={(e) => setTurfSportFilter(e.target.value)}>
                      <option value="All">All Sports (All)</option>
                      {sports.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Turf Table */}
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ fontWeight: '800', color: 'var(--text-dark)' }}>
                    Commercial Sports Arenas ({filteredTurfs.length} of {turfs.length})
                  </div>
                  <button onClick={() => handleOpenTurfModal()} className="btn btn-primary btn-sm">
                    + Add Arena
                  </button>
                </div>

                <div className="table-responsive">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th>ARENA NAME</th>
                        <th>CITY & AREA</th>
                        <th>SPORTS</th>
                        <th>RATE / HR</th>
                        <th>RATING</th>
                        <th>STATUS & CONTROLS</th>
                        <th style={{ textAlign: 'right' }}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTurfs.length === 0 ? (
                        <tr>
                          <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            No turf arenas match your search and city filter criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredTurfs.map(t => {
                          const isSuspended = Boolean(t.isEmergencySuspended);
                          return (
                            <tr key={t.id}>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: '220px' }}>
                                  <img
                                    src={t.images?.[0] || t.image || 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=200&auto=format&fit=crop&q=80'}
                                    alt={t.name}
                                    style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                                  />
                                  <div style={{ minWidth: 0 }}>
                                    <strong style={{ color: 'var(--text-dark)', fontSize: '0.93rem', display: 'block', lineHeight: 1.3 }}>{t.name}</strong>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                      Owner: {t.ownerName || 'Partner'} • {t.turfType || 'Outdoor'}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              <td style={{ whiteSpace: 'nowrap' }}>
                                <div><strong>{t.city}</strong></div>
                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.area || t.location || '—'}</span>
                              </td>

                              <td>
                                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                  {(Array.isArray(t.sports) ? t.sports : (Array.isArray(t.sportsAvailable) ? t.sportsAvailable : [t.sport || 'Box Cricket'])).map((sp, idx) => (
                                    <span key={idx} className="badge badge-primary" style={{ fontSize: '0.72rem', padding: '3px 8px' }}>
                                      {sp}
                                    </span>
                                  ))}
                                </div>
                              </td>

                              <td style={{ whiteSpace: 'nowrap' }}>
                                <strong style={{ color: 'var(--primary-color)', fontSize: '0.96rem' }}>
                                  ₹{t.pricePerHour || t.price || 1200}
                                </strong>
                              </td>

                              <td style={{ whiteSpace: 'nowrap' }}>
                                <span style={{ fontWeight: '700', color: '#D97706' }}>⭐ {t.rating || 4.8}</span>
                              </td>

                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                  {isSuspended ? (
                                    <>
                                      <span className="badge badge-danger" style={{ background: '#DC2626', color: '#fff', fontSize: '0.72rem' }}>
                                        ⚠️ EMERGENCY SUSPENDED
                                      </span>
                                      <span style={{ fontSize: '0.7rem', color: '#DC2626', fontWeight: 600 }}>
                                        {t.suspensionReason || 'Maintenance override'}
                                      </span>
                                    </>
                                  ) : (
                                    <span
                                      onClick={() => {
                                        const next = t.status === 'Approved' ? 'Pending' : 'Approved';
                                        updateTurfStatus(t.id, next);
                                        toast(`Status set to ${next}`, 'info');
                                      }}
                                      className={`badge ${t.status === 'Approved' ? 'badge-success' : 'badge-warning'}`}
                                      style={{ cursor: 'pointer', fontSize: '0.75rem' }}
                                      title="Click to toggle approval"
                                    >
                                      {t.status === 'Approved' ? '✓ Approved' : '⏳ Pending'}
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td style={{ textAlign: 'right' }}>
                                <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                                  {/* Emergency Lock Control */}
                                  <button
                                    onClick={() => handleOpenEmergencyModal(t)}
                                    className="btn btn-sm"
                                    style={{
                                      background: isSuspended ? '#10B981' : '#FEE2E2',
                                      color: isSuspended ? '#FFFFFF' : '#DC2626',
                                      border: isSuspended ? 'none' : '1px solid #FECDD3',
                                      padding: '4px 10px',
                                      fontSize: '0.78rem',
                                      fontWeight: '800'
                                    }}
                                    title={isSuspended ? 'Lift emergency lock' : 'Emergency ground suspension'}
                                  >
                                    {isSuspended ? '✅ Lift Lock' : '⚠️ Lock'}
                                  </button>

                                  <Link
                                    to={`/venues/${t.id}`}
                                    target="_blank"
                                    className="btn btn-outline-dark btn-sm"
                                    style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                                    title="View live ground page"
                                  >
                                    👁️
                                  </Link>

                                  <button
                                    onClick={() => handleOpenTurfModal(t)}
                                    className="btn btn-outline-dark btn-sm"
                                    style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                                  >
                                    Edit
                                  </button>

                                  <button
                                    onClick={() => handleDeleteTurf(t.id, t.name)}
                                    className="btn btn-danger btn-sm"
                                    style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                                    title="Delete venue"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: USER ACCOUNTS & IDENTITY REGISTRY */}
          {/* ======================================================== */}
          {activeTab === 'users' && (
            <div>
              {/* Search & Filter Bar */}
              <div className="table-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
                <div className="admin-filter-grid-3">
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>SEARCH USERS</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Search by player name, email, or phone number..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>FILTER ROLE</label>
                    <select className="form-select" value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)}>
                      <option value="All">All Roles (All)</option>
                      <option value="user">Players (user)</option>
                      <option value="turf_owner">Turf Owners (turf_owner)</option>
                      <option value="admin">Administrators (admin)</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>ACCOUNT STATUS</label>
                    <select className="form-select" value={userStatusFilter} onChange={(e) => setUserStatusFilter(e.target.value)}>
                      <option value="All">All Standing</option>
                      <option value="active">Active Accounts</option>
                      <option value="blocked">Blocked / Suspended</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Users Table */}
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ fontWeight: '800', color: 'var(--text-dark)' }}>
                    Registered Users & Credentials ({filteredUsers.length} of {users.length})
                  </div>
                  <button onClick={() => handleOpenUserModal()} className="btn btn-primary btn-sm">
                    + Add New User
                  </button>
                </div>

                <div className="table-responsive">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th>USER PROFILE</th>
                        <th>EMAIL & CONTACT</th>
                        <th>CITY</th>
                        <th>ROLE ASSIGNMENT</th>
                        <th>STANDING</th>
                        <th style={{ textAlign: 'right' }}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            No user accounts match your search filters.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map(u => (
                          <tr key={u.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <img
                                  src={u.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                                  alt={u.name}
                                  style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                                />
                                <div>
                                  <strong style={{ color: 'var(--text-dark)', fontSize: '0.94rem' }}>{u.name}</strong>
                                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>ID: {u.id}</div>
                                </div>
                              </div>
                            </td>

                            <td>
                              <div><strong>{u.email}</strong></div>
                              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{u.phone || '—'}</span>
                            </td>

                            <td>{u.city || 'Mumbai'}</td>

                            <td>
                              <span
                                className={`badge ${u.role === 'admin'
                                    ? 'badge-danger'
                                    : u.role === 'turf_owner'
                                      ? 'badge-warning'
                                      : 'badge-primary'
                                  }`}
                                style={{
                                  fontSize: '0.74rem',
                                  textTransform: 'uppercase',
                                  fontWeight: 800,
                                  background: u.role === 'admin' ? '#EF4444' : (u.role === 'turf_owner' ? '#10B981' : undefined),
                                  color: '#FFFFFF'
                                }}
                              >
                                {u.role === 'admin' ? '🛡️ Admin' : (u.role === 'turf_owner' ? '🏟️ Owner' : '👤 Player')}
                              </span>
                            </td>

                            <td>
                              <span
                                className={`badge ${u.status?.toLowerCase() === 'blocked' ? 'badge-danger' : 'badge-success'}`}
                                style={{ fontSize: '0.75rem', fontWeight: '700' }}
                              >
                                {u.status?.toLowerCase() === 'blocked' ? '⛔ Blocked' : '✓ Active'}
                              </span>
                            </td>

                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                                <button
                                  onClick={() => handleToggleUserStatus(u)}
                                  className={`btn btn-sm ${u.status?.toLowerCase() === 'blocked' ? 'btn-secondary' : 'btn-outline-dark'}`}
                                  style={{ fontSize: '0.78rem', padding: '4px 8px' }}
                                  title={u.status?.toLowerCase() === 'blocked' ? 'Unblock user' : 'Block user'}
                                >
                                  {u.status?.toLowerCase() === 'blocked' ? 'Unblock' : 'Block'}
                                </button>
                                <button
                                  onClick={() => handleOpenUserModal(u)}
                                  className="btn btn-outline-dark btn-sm"
                                  style={{ fontSize: '0.78rem', padding: '4px 10px' }}
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(u.id, u.name)}
                                  className="btn btn-danger btn-sm"
                                  style={{ fontSize: '0.78rem', padding: '4px 8px' }}
                                  title="Delete user"
                                >
                                  ✕
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 4: MASTER BOOKINGS CRUD */}
          {/* ======================================================== */}
          {activeTab === 'bookings' && (
            <div>
              {/* Search & Filter Bar */}
              <div className="table-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
                <div className="admin-filter-grid-2">
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>SEARCH BOOKINGS REGISTRY</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Search by Booking ID, customer name, or venue..."
                      value={bookingSearch}
                      onChange={(e) => setBookingSearch(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>FILTER STATUS</label>
                    <select className="form-select" value={bookingStatusFilter} onChange={(e) => setBookingStatusFilter(e.target.value)}>
                      <option value="All">All Reservations ({bookings.length})</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Bookings Table */}
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ fontWeight: '800', color: 'var(--text-dark)' }}>
                    Customer Match Passes ({filteredBookings.length} of {bookings.length})
                  </div>
                  <button onClick={() => setActiveTab('reports')} className="btn btn-outline btn-sm" style={{ fontWeight: 700 }}>
                    📥 Export Bookings CSV
                  </button>
                </div>

                <div className="table-responsive">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th>BOOKING ID</th>
                        <th>TURF ARENA</th>
                        <th>MATCH SCHEDULE</th>
                        <th>PLAYER CUSTOMER</th>
                        <th>TOTAL PAID</th>
                        <th>STATUS</th>
                        <th style={{ textAlign: 'right' }}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.length === 0 ? (
                        <tr>
                          <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            No match reservations found matching your criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredBookings.map(b => (
                          <tr key={b.id || b.bookingId}>
                            <td>
                              <strong style={{ color: 'var(--primary-color)', fontFamily: 'monospace', fontSize: '0.94rem' }}>
                                #{b.bookingId || b.id}
                              </strong>
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                {b.paymentMethod || 'UPI Online'}
                              </div>
                            </td>

                            <td>
                              <strong>{b.turfName || 'Arena'}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--primary-color)' }}>
                                🏆 {b.sport || 'Sports'}
                              </div>
                            </td>

                            <td>
                              <div>📅 <strong>{b.date}</strong></div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                ⏰ {b.timeSlot || b.slot || '1 hr slot'}
                              </div>
                            </td>

                            <td>
                              <div>👤 <strong>{b.userName || 'Player Customer'}</strong></div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.userPhone || '—'}</div>
                            </td>

                            <td>
                              <strong style={{ color: '#059669', fontSize: '0.96rem' }}>
                                ₹{Number(b.totalAmount || b.amount) || 0}
                              </strong>
                            </td>

                            <td>
                              <span
                                className={`badge ${b.status?.toLowerCase() === 'confirmed' ? 'badge-success' : (b.status?.toLowerCase() === 'completed' ? 'badge-primary' : 'badge-danger')}`}
                                style={{ textTransform: 'capitalize' }}
                              >
                                {b.status}
                              </span>
                            </td>

                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                                {b.status?.toLowerCase() === 'confirmed' && (
                                  <button
                                    onClick={async () => {
                                      try {
                                        await updateBookingStatus(b.id || b.bookingId, 'Completed');
                                        logAdminActivity({
                                          category: 'Match Registry',
                                          action: 'Marked Reservation Completed',
                                          affectedRecord: `Booking #${b.bookingId || b.id}`,
                                          details: `Match slot verified as finished.`
                                        });
                                        toast('Marked reservation as completed ✓', 'success');
                                      } catch (err) {
                                        toast(err?.message || 'Failed to update booking status', 'error');
                                      }
                                    }}
                                    className="btn btn-secondary btn-sm"
                                    title="Mark Completed"
                                  >
                                    Complete
                                  </button>
                                )}
                                {b.status?.toLowerCase() === 'confirmed' && (
                                  <button
                                    onClick={async () => {
                                      if (window.confirm(`Cancel reservation #${b.bookingId || b.id}?`)) {
                                        try {
                                          await updateBookingStatus(b.id || b.bookingId, 'Cancelled');
                                          logAdminActivity({
                                            category: 'Match Registry',
                                            action: 'Cancelled Reservation',
                                            affectedRecord: `Booking #${b.bookingId || b.id}`,
                                            details: `Reservation cancelled by administrator.`
                                          });
                                          toast('Reservation cancelled', 'info');
                                        } catch (err) {
                                          toast(err?.message || 'Failed to cancel reservation', 'error');
                                        }
                                      }
                                    }}
                                    className="btn btn-outline-dark btn-sm"
                                    style={{ color: '#EF4444', borderColor: '#EF4444' }}
                                    title="Cancel Booking"
                                  >
                                    Cancel
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    if (window.confirm(`Delete reservation record #${b.bookingId || b.id}?`)) {
                                      deleteBooking(b.id || b.bookingId);
                                      logAdminActivity({
                                        category: 'Match Registry',
                                        action: 'Deleted Reservation Record',
                                        affectedRecord: `Booking #${b.bookingId || b.id}`,
                                        details: `Record deleted by administrator.`
                                      });
                                      toast('Booking record deleted.', 'info');
                                    }
                                  }}
                                  className="btn btn-danger btn-sm"
                                  title="Delete record"
                                >
                                  ✕
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 5: SPORTS CATALOG CRUD */}
          {/* ======================================================== */}
          {activeTab === 'sports' && (
            <div>
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <div style={{ fontWeight: '800', color: 'var(--text-dark)' }}>
                    Supported Sports Catalog ({sports.length} Disciplines)
                  </div>
                  <button onClick={() => handleOpenSportModal()} className="btn btn-primary btn-sm">
                    + Add Sport
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
                  {sports.map(sp => (
                    <div
                      key={sp.id}
                      style={{
                        border: '1.5px solid var(--border-color)',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        background: 'var(--card-bg)'
                      }}
                    >
                      {sp.image && (
                        <img
                          src={sp.image}
                          alt={sp.name}
                          style={{ width: '100%', height: '120px', objectFit: 'cover' }}
                        />
                      )}
                      <div style={{ padding: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800' }}>
                            {sp.icon ? <span style={{ marginRight: '8px' }}>{sp.icon}</span> : null}
                            {sp.name}
                          </h4>
                          {sp.tag && <span className="badge badge-primary">{sp.tag}</span>}
                        </div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', minHeight: '38px', margin: '6px 0 14px 0', lineHeight: 1.5 }}>
                          {sp.description || 'Professional sport ground discipline.'}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Starting: <strong>₹{sp.startingPrice || 600}/hr</strong>
                          </span>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={() => handleOpenSportModal(sp)} className="btn btn-outline-dark btn-sm" style={{ padding: '4px 10px', fontSize: '0.78rem' }}>
                              Edit
                            </button>
                            <button onClick={() => handleDeleteSport(sp.id, sp.name)} className="btn btn-danger btn-sm" style={{ padding: '4px 8px', fontSize: '0.78rem' }}>
                              ✕
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 6: FINANCE & OWNER PAYOUTS (NEW) */}
          {/* ======================================================== */}
          {activeTab === 'finance' && (
            <div>
              {/* Financial Summary Stat Cards */}
              <div className="stats-grid" style={{ marginBottom: '24px' }}>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>📈</div>
                  <div className="stat-info">
                    <h4>Total Gross Marketplace Volume</h4>
                    <div className="value">₹{totalGmv.toLocaleString()}</div>
                    <div style={{ fontSize: '0.74rem', color: '#10B981', fontWeight: '700', marginTop: '3px' }}>
                      All completed reservations
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#EFF6FF', color: '#3B82F6' }}>🏛️</div>
                  <div className="stat-info">
                    <h4>Platform Commission</h4>
                    <div className="value">₹{totalCommission.toLocaleString()}</div>
                    <div style={{ fontSize: '0.74rem', color: '#3B82F6', fontWeight: '700', marginTop: '3px' }}>
                      Rate: {adminSettings.platformCommissionRate}% • Retained
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>💳</div>
                  <div className="stat-info">
                    <h4>Pending Owner Settlements</h4>
                    <div className="value">₹{pendingPayoutAmount.toLocaleString()}</div>
                    <div style={{ fontSize: '0.74rem', color: '#D97706', fontWeight: '700', marginTop: '3px' }}>
                      {pendingPayoutsCount} settlement batch pending
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#FEE2E2', color: '#DC2626' }}>↩️</div>
                  <div className="stat-info">
                    <h4>Total Customer Refunds</h4>
                    <div className="value">₹{totalRefundedAmount.toLocaleString()}</div>
                    <div style={{ fontSize: '0.74rem', color: '#DC2626', fontWeight: '700', marginTop: '3px' }}>
                      Rainouts & dispute approvals
                    </div>
                  </div>
                </div>
              </div>

              {/* Visual Financial Flows & Settlement Ratio */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '20px', marginBottom: '24px' }}>
                <WeeklyBarChart
                  data={[
                    { label: 'Mon', value: 18400, secondary: 14 },
                    { label: 'Tue', value: 22600, secondary: 18 },
                    { label: 'Wed', value: 16800, secondary: 12 },
                    { label: 'Thu', value: 28400, secondary: 22 },
                    { label: 'Fri', value: 38200, secondary: 30 },
                    { label: 'Sat', value: 52400, secondary: 42 },
                    { label: 'Sun', value: 48900, secondary: 38 }
                  ]}
                  title="Daily Platform GMV & Match Volume"
                  subtitle="Weekly gross booking collections before commission deduction"
                  barColor="#2563EB"
                  highlightColor="#10B981"
                />
                <DonutDistributionChart
                  data={[
                    { label: 'Net Owner Payouts (90%)', value: 90, color: '#10B981' },
                    { label: 'Platform Commission (10%)', value: 10, color: '#3B82F6' }
                  ]}
                  title="Marketplace Revenue Settlement Ratio"
                  subtitle="Owner earnings disbursement vs platform retained margin"
                  centerLabel="Commission"
                  centerValue="10%"
                />
              </div>

              {/* Commission Config Bar */}
              <div className="table-card" style={{ padding: '16px 20px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '1.6rem' }}>⚙️</span>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>
                      Platform Commission Policy: <strong style={{ color: '#3B82F6' }}>{adminSettings.platformCommissionRate}% per booking</strong>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Automatically deducted from gross match revenue before owner settlement.
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setCommissionInputRate(adminSettings.platformCommissionRate || 10);
                    setCommissionModalOpen(true);
                  }}
                  className="btn btn-outline btn-sm"
                  style={{ fontWeight: 700 }}
                >
                  Adjust Commission Rate
                </button>
              </div>

              {/* Search & Status Filters */}
              <div className="table-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
                <div className="admin-filter-grid-2">
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>SEARCH PAYOUTS</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Search by payout ID, turf arena, or owner name..."
                      value={payoutSearch}
                      onChange={(e) => setPayoutSearch(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>PAYOUT STATUS</label>
                    <select className="form-select" value={payoutStatusFilter} onChange={(e) => setPayoutStatusFilter(e.target.value)}>
                      <option value="All">All Statuses ({payouts.length})</option>
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="paid">Paid (Disbursed)</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Owner Payouts Table */}
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ fontWeight: '800', color: 'var(--text-dark)' }}>
                    Commercial Owner Payout Settlements ({filteredPayouts.length} records)
                  </div>
                  <button
                    onClick={() => {
                      const headers = ['Payout ID', 'Turf Arena', 'Owner Name', 'Period', 'Gross Revenue (INR)', 'Commission Rate (%)', 'Commission Amount (INR)', 'Net Payout (INR)', 'Settlement Status', 'Transaction Reference / UTR', 'Settlement Date', 'Bank Name', 'Notes'];
                      const rows = filteredPayouts.map(p => [
                        p.payoutId || p.id,
                        p.turfName,
                        p.ownerName,
                        p.period,
                        p.grossAmount,
                        p.commissionRate,
                        p.commissionAmount,
                        p.netPayout,
                        p.status,
                        p.transactionRef,
                        p.settlementDate,
                        p.bankDetails?.bankName || 'Direct Transfer',
                        p.notes || ''
                      ]);
                      downloadCSV('PlaySlot_Owner_Payouts_Report', headers, rows);
                      toast('Payout statement CSV downloaded!', 'success');
                    }}
                    className="btn btn-outline btn-sm"
                    style={{ fontWeight: 700 }}
                  >
                    📥 Download Payouts CSV
                  </button>
                </div>

                <div className="table-responsive">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th>PAYOUT ID</th>
                        <th>TURF & OWNER</th>
                        <th>PERIOD & GROSS</th>
                        <th>COMMISSION</th>
                        <th>NET PAYOUT</th>
                        <th>STATUS</th>
                        <th>SETTLEMENT UTR</th>
                        <th style={{ textAlign: 'right' }}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPayouts.length === 0 ? (
                        <tr>
                          <td colSpan="8" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            No owner payout records found matching your filters.
                          </td>
                        </tr>
                      ) : (
                        filteredPayouts.map(p => (
                          <tr key={p.id}>
                            <td>
                              <strong style={{ fontFamily: 'monospace', color: 'var(--primary-color)' }}>
                                #{p.payoutId}
                              </strong>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                {p.bankDetails?.bankName || 'RTGS / UPI'}
                              </div>
                            </td>

                            <td>
                              <strong>{p.turfName}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                👤 {p.ownerName}
                              </div>
                            </td>

                            <td>
                              <div><strong>₹{p.grossAmount?.toLocaleString()}</strong></div>
                              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{p.period}</span>
                            </td>

                            <td>
                              <span style={{ color: '#3B82F6', fontWeight: 700 }}>
                                -₹{p.commissionAmount?.toLocaleString()} ({p.commissionRate}%)
                              </span>
                            </td>

                            <td>
                              <strong style={{ color: '#10B981', fontSize: '1.05rem' }}>
                                ₹{p.netPayout?.toLocaleString()}
                              </strong>
                            </td>

                            <td>
                              <span
                                className={`badge ${p.status === 'Paid'
                                    ? 'badge-success'
                                    : p.status === 'Processing'
                                      ? 'badge-primary'
                                      : p.status === 'Failed'
                                        ? 'badge-danger'
                                        : 'badge-warning'
                                  }`}
                                style={{ fontSize: '0.74rem', fontWeight: 800 }}
                              >
                                {p.status === 'Paid' ? '✓ Paid' : (p.status === 'Processing' ? '⏳ Processing' : p.status)}
                              </span>
                            </td>

                            <td>
                              <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: p.transactionRef !== '—' ? '#10B981' : '#94A3B8' }}>
                                {p.transactionRef}
                              </div>
                              {p.settlementDate !== '—' && (
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Date: {p.settlementDate}</div>
                              )}
                            </td>

                            <td style={{ textAlign: 'right' }}>
                              <button
                                onClick={() => handleOpenPayoutModal(p)}
                                className="btn btn-outline-dark btn-sm"
                                style={{ fontWeight: 700, fontSize: '0.8rem' }}
                              >
                                Reconcile / Disburse
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 7: SUPPORT & REFUNDS (NEW) */}
          {/* ======================================================== */}
          {activeTab === 'support' && (
            <div>
              {/* Stat Overview */}
              <div className="stats-grid" style={{ marginBottom: '24px' }}>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#FEE2E2', color: '#EF4444' }}>🎧</div>
                  <div className="stat-info">
                    <h4>Total Inquiries & Disputes</h4>
                    <div className="value">{disputes.length}</div>
                    <div style={{ fontSize: '0.74rem', color: '#EF4444', fontWeight: '700', marginTop: '3px' }}>
                      {pendingDisputes} pending review
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>✓</div>
                  <div className="stat-info">
                    <h4>Refunds Approved</h4>
                    <div className="value">{disputes.filter(d => d.status === 'Approved' || d.status === 'Refunded').length}</div>
                    <div style={{ fontSize: '0.74rem', color: '#10B981', fontWeight: '700', marginTop: '3px' }}>
                      ₹{totalRefundedAmount.toLocaleString()} disbursed to players
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>🌧️</div>
                  <div className="stat-info">
                    <h4>Rain & Weather Claims</h4>
                    <div className="value">{disputes.filter(d => (d.issueType || '').toLowerCase().includes('rain')).length}</div>
                    <div style={{ fontSize: '0.74rem', color: '#D97706', fontWeight: '700', marginTop: '3px' }}>
                      Automatic ground check enabled
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#EFF6FF', color: '#3B82F6' }}>💳</div>
                  <div className="stat-info">
                    <h4>Duplicate Charges</h4>
                    <div className="value">{disputes.filter(d => (d.issueType || '').toLowerCase().includes('duplicate')).length}</div>
                    <div style={{ fontSize: '0.74rem', color: '#3B82F6', fontWeight: '700', marginTop: '3px' }}>
                      Gateway verified
                    </div>
                  </div>
                </div>
              </div>

              {/* Filters */}
              <div className="table-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
                <div className="admin-filter-grid-3">
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>SEARCH DISPUTES</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Search by ticket ID, booking ID, customer or venue..."
                      value={disputeSearch}
                      onChange={(e) => setDisputeSearch(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>RESOLUTION STATUS</label>
                    <select className="form-select" value={disputeStatusFilter} onChange={(e) => setDisputeStatusFilter(e.target.value)}>
                      <option value="All">All Statuses ({disputes.length})</option>
                      <option value="pending">Pending</option>
                      <option value="under review">Under Review</option>
                      <option value="approved">Approved</option>
                      <option value="refunded">Refunded</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>PRIORITY</label>
                    <select className="form-select" value={disputePriorityFilter} onChange={(e) => setDisputePriorityFilter(e.target.value)}>
                      <option value="All">All Priorities</option>
                      <option value="urgent">Urgent</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Disputes Table */}
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ fontWeight: '800', color: 'var(--text-dark)' }}>
                    Player Disputes & Refund Requests ({filteredDisputes.length} records)
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th>TICKET & BOOKING</th>
                        <th>CUSTOMER</th>
                        <th>VENUE & MATCH</th>
                        <th>ISSUE CATEGORY</th>
                        <th>REFUND VALUE</th>
                        <th>PRIORITY</th>
                        <th>STATUS</th>
                        <th style={{ textAlign: 'right' }}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDisputes.length === 0 ? (
                        <tr>
                          <td colSpan="8" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            No support disputes found matching your criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredDisputes.map(d => (
                          <tr key={d.id}>
                            <td>
                              <strong style={{ fontFamily: 'monospace', color: '#EF4444' }}>
                                #{d.disputeId}
                              </strong>
                              <div style={{ fontSize: '0.74rem', color: 'var(--primary-color)' }}>
                                Book: #{d.bookingId}
                              </div>
                            </td>

                            <td>
                              <strong>{d.customerName}</strong>
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{d.customerPhone || d.customerEmail}</div>
                            </td>

                            <td>
                              <div><strong>{d.turfName}</strong></div>
                              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>📅 {d.date} • {d.timeSlot}</span>
                            </td>

                            <td>
                              <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{d.issueType}</span>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Logged: {d.createdAt}</div>
                            </td>

                            <td>
                              <strong style={{ color: '#059669', fontSize: '1rem' }}>
                                ₹{d.amount}
                              </strong>
                            </td>

                            <td>
                              <span
                                className={`badge ${d.priority === 'Urgent'
                                    ? 'badge-danger'
                                    : d.priority === 'High'
                                      ? 'badge-warning'
                                      : 'badge-primary'
                                  }`}
                                style={{ fontSize: '0.72rem', fontWeight: 800 }}
                              >
                                {d.priority}
                              </span>
                            </td>

                            <td>
                              <span
                                className={`badge ${d.status === 'Approved' || d.status === 'Refunded'
                                    ? 'badge-success'
                                    : d.status === 'Rejected'
                                      ? 'badge-danger'
                                      : 'badge-warning'
                                  }`}
                                style={{ fontSize: '0.72rem', fontWeight: 800 }}
                              >
                                {d.status}
                              </span>
                            </td>

                            <td style={{ textAlign: 'right' }}>
                              <button
                                onClick={() => handleOpenDisputeModal(d)}
                                className="btn btn-outline-dark btn-sm"
                                style={{ fontWeight: 700, fontSize: '0.8rem' }}
                              >
                                Review Ticket
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 8: REPORTS & EXPORTS (NEW) */}
          {/* ======================================================== */}
          {activeTab === 'reports' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '22px' }}>

                {/* Export 1: Bookings */}
                <div className="table-card" style={{ padding: '24px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🎟️</div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '6px' }}>Master Bookings Registry</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '16px' }}>
                    Export complete booking history including customer contacts, match dates, slot times, payment methods, and revenue totals.
                  </p>
                  <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '18px', color: '#475569' }}>
                    Total Records: <strong>{bookings.length}</strong> • Total GMV: <strong>₹{totalGmv.toLocaleString()}</strong>
                  </div>
                  <button
                    onClick={() => {
                      const headers = ['Booking ID', 'Customer Name', 'Customer Email', 'Customer Phone', 'Turf Arena', 'Sport', 'Match Date', 'Slot Timing', 'Players Count', 'Total Paid (INR)', 'Payment Method', 'Booking Status', 'Created At'];
                      const rows = bookings.map(b => [
                        b.bookingId || b.id,
                        b.userName || 'Player',
                        b.userEmail || '',
                        b.userPhone || '',
                        b.turfName || 'Arena',
                        b.sport || 'Sports',
                        b.date,
                        b.timeSlot || b.slot,
                        b.playersCount || 6,
                        Number(b.totalAmount || b.amount) || 0,
                        b.paymentMethod || 'Online',
                        b.status,
                        b.createdAt || ''
                      ]);
                      downloadCSV('PlaySlot_Master_Bookings_Report', headers, rows);
                      toast('Bookings CSV downloaded successfully!', 'success');
                    }}
                    className="btn btn-primary"
                    style={{ width: '100%', fontWeight: '700' }}
                  >
                    📥 Export Bookings CSV
                  </button>
                </div>

                {/* Export 2: User Directory */}
                <div className="table-card" style={{ padding: '24px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>👥</div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '6px' }}>User & Player Directory</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '16px' }}>
                    Export registered customer database with assigned roles (player, owner, admin), cities, account standing, and contact details.
                  </p>
                  <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '18px', color: '#475569' }}>
                    Total Users: <strong>{users.length}</strong> • Cities Active: <strong>{ALL_INDIAN_CITIES.length}+</strong>
                  </div>
                  <button
                    onClick={() => {
                      const headers = ['User ID', 'Full Name', 'Email Address', 'Phone Number', 'Home City', 'Role', 'Account Status', 'Total Bookings', 'Joined Date'];
                      const rows = users.map(u => [
                        u.id,
                        u.name,
                        u.email,
                        u.phone || '',
                        u.city || 'Mumbai',
                        u.role || 'user',
                        u.status || 'Active',
                        u.totalBookings || 0,
                        u.joinedDate || ''
                      ]);
                      downloadCSV('PlaySlot_Users_Directory_Report', headers, rows);
                      toast('Users CSV downloaded successfully!', 'success');
                    }}
                    className="btn btn-primary"
                    style={{ width: '100%', fontWeight: '700' }}
                  >
                    📥 Export Users CSV
                  </button>
                </div>

                {/* Export 3: Turf Venues */}
                <div className="table-card" style={{ padding: '24px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🏟️</div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '6px' }}>Turf Arenas Catalog</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '16px' }}>
                    Export full sporting venue catalog, city hubs, pricing per hour, owner details, rating metrics, and emergency suspension status.
                  </p>
                  <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '18px', color: '#475569' }}>
                    Total Arenas: <strong>{turfs.length}</strong> • Verified Owners: <strong>34</strong>
                  </div>
                  <button
                    onClick={() => {
                      const headers = ['Turf ID', 'Arena Name', 'Sport Category', 'City', 'Area / Locality', 'Full Address', 'Hourly Rate (INR)', 'Rating', 'Approval Status', 'Emergency Suspended', 'Owner Name', 'Contact Phone', 'Facilities'];
                      const rows = turfs.map(t => [
                        t.id,
                        t.name,
                        t.sport || 'Box Cricket',
                        t.city,
                        t.area || t.location || '',
                        t.address || '',
                        t.pricePerHour || t.price || 1200,
                        t.rating || 4.8,
                        t.status || 'Approved',
                        t.isEmergencySuspended ? 'YES' : 'NO',
                        t.ownerName || 'Partner',
                        t.contactPhone || '',
                        (t.facilities || []).join('; ')
                      ]);
                      downloadCSV('PlaySlot_Venues_Catalog_Report', headers, rows);
                      toast('Venues CSV downloaded successfully!', 'success');
                    }}
                    className="btn btn-primary"
                    style={{ width: '100%', fontWeight: '700' }}
                  >
                    📥 Export Venues CSV
                  </button>
                </div>

                {/* Export 4: Finance & Settlements */}
                <div className="table-card" style={{ padding: '24px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>💰</div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '6px' }}>Financial Settlements Ledger</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '16px' }}>
                    Export complete ledger of owner payout settlements, platform commission deduction (10%), bank references, and reconciliation notes.
                  </p>
                  <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '18px', color: '#475569' }}>
                    Settlements Count: <strong>{payouts.length}</strong> • Total Net: <strong>₹{totalDisbursed.toLocaleString()}</strong>
                  </div>
                  <button
                    onClick={() => {
                      const headers = ['Payout ID', 'Turf Arena', 'Owner Name', 'Period', 'Gross Revenue (INR)', 'Commission Rate (%)', 'Commission Retained (INR)', 'Net Payout Disbursed (INR)', 'Settlement Status', 'Transaction Reference / UTR', 'Settlement Date', 'Bank Name', 'Notes'];
                      const rows = payouts.map(p => [
                        p.payoutId || p.id,
                        p.turfName,
                        p.ownerName,
                        p.period,
                        p.grossAmount,
                        p.commissionRate,
                        p.commissionAmount,
                        p.netPayout,
                        p.status,
                        p.transactionRef,
                        p.settlementDate,
                        p.bankDetails?.bankName || 'Direct Transfer',
                        p.notes || ''
                      ]);
                      downloadCSV('PlaySlot_Financial_Settlements_Ledger', headers, rows);
                      toast('Financial ledger CSV downloaded successfully!', 'success');
                    }}
                    className="btn btn-primary"
                    style={{ width: '100%', fontWeight: '700' }}
                  >
                    📥 Export Financial Ledger CSV
                  </button>
                </div>

                {/* Export 5: Full Database JSON Backup & Integrity Verify */}
                <div className="table-card" style={{ padding: '24px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🗄️</div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '6px' }}>Full Platform Backup & Recovery</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '16px' }}>
                    Download an atomic JSON snapshot of all turfs, bookings, users, payouts, disputes, coupons, and audit logs for disaster recovery.
                  </p>
                  <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '18px', color: '#475569' }}>
                    Snapshot Collections: <strong>10 Stores</strong> • Audit Entries: <strong>{auditLogs.length}</strong>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>
                    <button
                      onClick={() => {
                        const snapshot = {
                          exportedAt: new Date().toISOString(),
                          version: '2.0.0',
                          collections: { sports, turfs, bookings, users, applications, payouts, disputes, coupons, announcements, adminSettings, auditLogs }
                        };
                        downloadJSON('PlaySlot_Full_Database_Backup', snapshot);
                        logAdminActivity({
                          category: 'Backup & Recovery',
                          action: 'Exported Full Database Snapshot',
                          affectedRecord: 'All Collections (JSON)',
                          details: `Exported ${turfs.length} arenas and ${bookings.length} bookings.`
                        });
                        toast('Full database JSON backup downloaded! 🗄️', 'success');
                      }}
                      className="btn btn-emerald"
                      style={{ width: '100%', fontWeight: '700' }}
                    >
                      💾 Download Full JSON Backup
                    </button>
                    <label className="btn btn-outline-dark btn-sm" style={{ width: '100%', textAlign: 'center', cursor: 'pointer', fontWeight: '700' }}>
                      ♻️ Verify / Test Backup File
                      <input
                        type="file"
                        accept=".json"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            try {
                              const parsed = JSON.parse(String(reader.result || '{}'));
                              if (parsed?.collections?.turfs && parsed?.collections?.bookings) {
                                toast(`Backup verified ✓ (${parsed.collections.turfs.length} arenas, ${parsed.collections.bookings.length} bookings)`, 'success');
                              } else {
                                toast('Invalid PlaySlot backup schema.', 'error');
                              }
                            } catch {
                              toast('Corrupted JSON backup file.', 'error');
                            }
                          };
                          reader.readAsText(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 9: COUPONS & PROMOTIONS (NEW) */}
          {/* ======================================================== */}
          {activeTab === 'coupons' && (
            <div>
              {/* Stat Cards */}
              <div className="stats-grid" style={{ marginBottom: '24px' }}>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#EFF6FF', color: '#3B82F6' }}>🏷️</div>
                  <div className="stat-info">
                    <h4>Total Promo Codes</h4>
                    <div className="value">{coupons.length}</div>
                    <div style={{ fontSize: '0.74rem', color: '#3B82F6', fontWeight: '700', marginTop: '3px' }}>
                      {coupons.filter(c => c.isActive).length} active campaigns
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>🎯</div>
                  <div className="stat-info">
                    <h4>Total Discounts Claimed</h4>
                    <div className="value">{coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0)}</div>
                    <div style={{ fontSize: '0.74rem', color: '#10B981', fontWeight: '700', marginTop: '3px' }}>
                      Player redemptions
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>🔥</div>
                  <div className="stat-info">
                    <h4>Top Performing Code</h4>
                    <div className="value">PLAY50</div>
                    <div style={{ fontSize: '0.74rem', color: '#D97706', fontWeight: '700', marginTop: '3px' }}>
                      182 uses • 50% discount
                    </div>
                  </div>
                </div>
              </div>

              {/* Coupons Table */}
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ fontWeight: '800', color: 'var(--text-dark)' }}>
                    Active & Expired Promotional Campaigns ({coupons.length})
                  </div>
                  <button onClick={() => handleOpenCouponModal()} className="btn btn-primary btn-sm">
                    + Create Promo Code
                  </button>
                </div>

                <div className="table-responsive">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th>COUPON CODE</th>
                        <th>DISCOUNT VALUE</th>
                        <th>CONDITIONS</th>
                        <th>USAGE LIMITS</th>
                        <th>EXPIRY DATE</th>
                        <th>STATUS</th>
                        <th style={{ textAlign: 'right' }}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {coupons.length === 0 ? (
                        <tr>
                          <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            No promo codes created yet. Click "+ Create Promo Code" above.
                          </td>
                        </tr>
                      ) : (
                        coupons.map(c => (
                          <tr key={c.id}>
                            <td>
                              <strong style={{ fontFamily: 'monospace', fontSize: '1rem', color: '#3B82F6', background: '#EFF6FF', padding: '3px 8px', borderRadius: '6px' }}>
                                {c.code}
                              </strong>
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                {c.description}
                              </div>
                            </td>

                            <td>
                              <strong style={{ fontSize: '1.05rem', color: '#10B981' }}>
                                {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue} FLAT OFF`}
                              </strong>
                              {c.discountType === 'percentage' && (
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Max cap: ₹{c.maxDiscount}</div>
                              )}
                            </td>

                            <td>
                              <div>Min Booking: <strong>₹{c.minBookingAmount}</strong></div>
                            </td>

                            <td>
                              <div>
                                <strong>{c.usedCount || 0}</strong> / {c.usageLimit} uses
                              </div>
                              <div style={{ width: '100%', height: '4px', background: '#E2E8F0', borderRadius: '2px', marginTop: '4px' }}>
                                <div
                                  style={{
                                    width: `${Math.min(100, Math.round(((c.usedCount || 0) / (c.usageLimit || 1)) * 100))}%`,
                                    height: '100%',
                                    background: '#3B82F6',
                                    borderRadius: '2px'
                                  }}
                                ></div>
                              </div>
                            </td>

                            <td>
                              <span style={{ fontWeight: 600 }}>{c.expiryDate}</span>
                            </td>

                            <td>
                              <span
                                onClick={() => toggleCouponStatus(c.id)}
                                className={`badge ${c.isActive ? 'badge-success' : 'badge-danger'}`}
                                style={{ cursor: 'pointer', fontSize: '0.75rem', fontWeight: 800 }}
                                title="Click to toggle active state"
                              >
                                {c.isActive ? '✓ Active' : '✕ Disabled'}
                              </span>
                            </td>

                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                                <button
                                  onClick={() => handleOpenCouponModal(c)}
                                  className="btn btn-outline-dark btn-sm"
                                  style={{ fontSize: '0.78rem', padding: '4px 8px' }}
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => {
                                    if (window.confirm(`Delete coupon "${c.code}"?`)) {
                                      deleteCoupon(c.id);
                                      toast(`Coupon "${c.code}" deleted.`, 'info');
                                    }
                                  }}
                                  className="btn btn-danger btn-sm"
                                  style={{ fontSize: '0.78rem', padding: '4px 8px' }}
                                >
                                  ✕
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 10: ANNOUNCEMENTS & ALERTS (NEW) */}
          {/* ======================================================== */}
          {activeTab === 'announcements' && (
            <div>
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <div style={{ fontWeight: '800', color: 'var(--text-dark)' }}>
                    System Broadcast Announcements ({announcements.length})
                  </div>
                  <button onClick={() => setAnnouncementModalOpen(true)} className="btn btn-primary btn-sm">
                    + Broadcast Notice
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {announcements.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                      No announcements published. Click "+ Broadcast Notice" to create one.
                    </div>
                  ) : (
                    announcements.map(ann => (
                      <div
                        key={ann.id}
                        style={{
                          border: '1.5px solid #E2E8F0',
                          borderRadius: '12px',
                          padding: '18px 20px',
                          background: ann.type === 'warning' ? '#FFFBEB' : (ann.type === 'maintenance' ? '#FEF2F2' : '#F8FAFC'),
                          borderColor: ann.type === 'warning' ? '#FDE68A' : (ann.type === 'maintenance' ? '#FECDD3' : '#E2E8F0')
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '1.3rem' }}>
                              {ann.type === 'warning' ? '⚠️' : (ann.type === 'maintenance' ? '🔧' : '📢')}
                            </span>
                            <strong style={{ fontSize: '1.05rem', color: 'var(--text-dark)' }}>
                              {ann.title}
                            </strong>
                            <span className="badge badge-primary" style={{ fontSize: '0.7rem', textTransform: 'uppercase' }}>
                              Audience: {ann.target}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>
                              {ann.status}
                            </span>
                            <button
                              onClick={() => {
                                if (window.confirm(`Delete announcement "${ann.title}"?`)) {
                                  deleteAnnouncement(ann.id);
                                  toast('Announcement removed.', 'info');
                                }
                              }}
                              className="btn btn-danger btn-sm"
                              style={{ padding: '3px 8px', fontSize: '0.74rem' }}
                            >
                              ✕
                            </button>
                          </div>
                        </div>

                        <p style={{ margin: '6px 0 10px 0', fontSize: '0.9rem', color: '#475569', lineHeight: 1.6 }}>
                          {ann.message}
                        </p>

                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          Published on: {ann.createdAt} • Expires: {ann.expiresAt || 'Indefinite'}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 11: AUDIT ACTIVITY LOGS (NEW) */}
          {/* ======================================================== */}
          {activeTab === 'audit' && (
            <div>
              {/* Search & Category Filter */}
              <div className="table-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
                <div className="admin-filter-grid-2">
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>SEARCH AUDIT TRAIL</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Search by action, administrator, or affected record..."
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)' }}>CATEGORY</label>
                    <select className="form-select" value={auditCategoryFilter} onChange={(e) => setAuditCategoryFilter(e.target.value)}>
                      <option value="All">All Categories</option>
                      <option value="Turf Governance">Turf Governance</option>
                      <option value="Finance & Payouts">Finance & Payouts</option>
                      <option value="Support & Refunds">Support & Refunds</option>
                      <option value="User Accounts">User Accounts</option>
                      <option value="Match Registry">Match Registry</option>
                      <option value="Coupons & Promos">Coupons & Promos</option>
                      <option value="Emergency Controls">Emergency Controls</option>
                      <option value="Platform Settings">Platform Settings</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Logs Table */}
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ fontWeight: '800', color: 'var(--text-dark)' }}>
                    Cryptographic Administrative Action Trail ({filteredAuditLogs.length} events)
                  </div>
                  <span className="badge badge-success" style={{ fontSize: '0.75rem', fontWeight: 800 }}>
                    🔒 Immutable Log Engine
                  </span>
                </div>

                <div className="table-responsive">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th>TIMESTAMP</th>
                        <th>ACTOR</th>
                        <th>CATEGORY</th>
                        <th>ACTION & IMPACT</th>
                        <th>AFFECTED RECORD</th>
                        <th>OUTCOME</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAuditLogs.length === 0 ? (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            No audit logs match your search filters.
                          </td>
                        </tr>
                      ) : (
                        filteredAuditLogs.map(log => (
                          <tr key={log.id}>
                            <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                              {log.timestamp}
                            </td>

                            <td>
                              <strong>{log.actorName}</strong>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{log.actorEmail}</div>
                            </td>

                            <td>
                              <span className="badge badge-primary" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>
                                {log.category}
                              </span>
                            </td>

                            <td>
                              <strong style={{ color: 'var(--text-dark)', fontSize: '0.88rem' }}>{log.action}</strong>
                              <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>
                                {log.details}
                              </div>
                            </td>

                            <td>
                              <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#3B82F6', fontSize: '0.84rem' }}>
                                {log.affectedRecord}
                              </span>
                            </td>

                            <td>
                              <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>
                                {log.outcome || 'Success'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 12: PLATFORM SETTINGS & POLICIES (NEW) */}
          {/* ======================================================== */}
          {activeTab === 'settings' && (
            <div>
              <div className="table-card" style={{ maxWidth: '800px', margin: '0 auto', padding: '32px' }}>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '6px' }}>
                  ⚙️ Global Platform Configuration
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '24px' }}>
                  Update commercial platform fee, cancellation policies, maintenance status, and contact endpoints.
                </p>

                <form onSubmit={handleSaveSettings}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '20px', marginBottom: '20px' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontWeight: 700, fontSize: '0.88rem' }}>Platform Commission Rate (%) *</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        className="form-input"
                        required
                        value={settingsForm.platformCommissionRate}
                        onChange={(e) => setSettingsForm({ ...settingsForm, platformCommissionRate: Number(e.target.value) })}
                      />
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Deducted from gross booking volume</span>
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontWeight: 700, fontSize: '0.88rem' }}>Default Cancellation Refund Window (Hours) *</label>
                      <input
                        type="number"
                        min="1"
                        max="48"
                        className="form-input"
                        required
                        value={settingsForm.defaultCancellationWindowHours}
                        onChange={(e) => setSettingsForm({ ...settingsForm, defaultCancellationWindowHours: Number(e.target.value) })}
                      />
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Hours before slot timing for full refund</span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '20px', marginBottom: '20px' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontWeight: 700, fontSize: '0.88rem' }}>Support Desk Email *</label>
                      <input
                        type="email"
                        className="form-input"
                        required
                        value={settingsForm.supportEmail}
                        onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })}
                      />
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontWeight: 700, fontSize: '0.88rem' }}>Helpline Phone Number *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={settingsForm.supportPhone}
                        onChange={(e) => setSettingsForm({ ...settingsForm, supportPhone: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: '20px' }}>
                    <label style={{ fontWeight: 700, fontSize: '0.88rem' }}>Emergency Platform Top Banner Notice</label>
                    <textarea
                      className="form-input"
                      rows="3"
                      placeholder="e.g. Due to heavy rainfall across Mumbai, outdoor turf slots may experience waterlogging checks."
                      value={settingsForm.emergencyNotice}
                      onChange={(e) => setSettingsForm({ ...settingsForm, emergencyNotice: e.target.value })}
                    ></textarea>
                  </div>

                  <div style={{ padding: '16px', background: '#F8FAFC', borderRadius: '10px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>System Maintenance Mode</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Temporarily display maintenance banner to public visitors during database upgrades.
                      </div>
                    </div>
                    <label className="switch" style={{ cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={settingsForm.maintenanceMode}
                        onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceMode: e.target.checked })}
                      />
                    </label>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', fontWeight: 800, padding: '12px' }}>
                    💾 Save Platform Settings & Policies
                  </button>
                </form>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ======================================================== */}
      {/* MODAL 1: ADD / EDIT TURF */}
      {/* ======================================================== */}
      {turfModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '640px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>{editingTurf ? 'Edit Commercial Arena' : 'Add New Commercial Arena'}</h3>
              <button onClick={() => setTurfModalOpen(false)} className="btn-close">✕</button>
            </div>

            <form onSubmit={handleSaveTurf}>
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label>Arena Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={turfForm.name}
                  onChange={(e) => setTurfForm({ ...turfForm, name: e.target.value })}
                  placeholder="e.g. Thunderbolts Sports Arena"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group">
                  <label>City *</label>
                  <select
                    className="form-select"
                    required
                    value={turfForm.city}
                    onChange={(e) => setTurfForm({ ...turfForm, city: e.target.value })}
                  >
                    <optgroup label="Popular Metros">
                      {POPULAR_METROS.map(c => <option key={c} value={c}>{c}</option>)}
                    </optgroup>
                    <optgroup label="All Indian Cities (A-Z)">
                      {ALL_INDIAN_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </optgroup>
                  </select>
                </div>
                <div className="form-group">
                  <label>Area / Locality</label>
                  <input
                    type="text"
                    className="form-input"
                    value={turfForm.area}
                    onChange={(e) => setTurfForm({ ...turfForm, area: e.target.value })}
                    placeholder="Indiranagar"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group">
                  <label>Hourly Rate (₹) *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    value={turfForm.price}
                    onChange={(e) => setTurfForm({ ...turfForm, price: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Rating</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    className="form-input"
                    value={turfForm.rating}
                    onChange={(e) => setTurfForm({ ...turfForm, rating: e.target.value })}
                  />
                </div>
              </div>

              <ImageUploadField
                label="Arena Image (Upload or URL)"
                value={turfForm.image}
                onChange={(nextUrl) => setTurfForm((prev) => ({ ...prev, image: nextUrl }))}
                storagePath={editingTurf?.id ? `venues/${editingTurf.id}` : 'venues/general'}
                onUploadingChange={setIsUploadingModalImage}
                onNotify={(msg, type) => toast(msg, type)}
              />

              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label>Description</label>
                <textarea
                  className="form-input"
                  rows="2"
                  value={turfForm.description}
                  onChange={(e) => setTurfForm({ ...turfForm, description: e.target.value })}
                ></textarea>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button type="button" onClick={() => setTurfModalOpen(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isUploadingModalImage}>
                  {isUploadingModalImage ? 'Uploading Image...' : (editingTurf ? 'Save Changes' : 'Publish Arena')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: EMERGENCY VENUE LOCKDOWN MODAL */}
      {/* ======================================================== */}
      {emergencyModalOpen && selectedTurfForEmergency && (
        <div className="modal-backdrop" onClick={() => setEmergencyModalOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '580px', borderTop: '5px solid #EF4444', borderRadius: '18px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: '#991B1B' }}>
                {selectedTurfForEmergency.isEmergencySuspended ? '✅ Lift Emergency Suspension' : '⚠️ Emergency Venue Suspension'}
              </h3>
              <button onClick={() => setEmergencyModalOpen(false)} className="btn-close">✕</button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-dark)' }}>
                {selectedTurfForEmergency.name}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                📍 {selectedTurfForEmergency.city} • {selectedTurfForEmergency.area || selectedTurfForEmergency.location}
              </div>
            </div>

            {!selectedTurfForEmergency.isEmergencySuspended ? (
              <div>
                {/* Check Future Bookings */}
                {(() => {
                  const todayStr = new Date().toISOString().split('T')[0];
                  const futureBookings = bookings.filter(b =>
                    b.turfId === selectedTurfForEmergency.id &&
                    b.status?.toLowerCase() === 'confirmed' &&
                    b.date >= todayStr
                  );

                  return (
                    <div style={{ background: '#FEF2F2', border: '1.5px solid #FECDD3', padding: '14px', borderRadius: '10px', marginBottom: '16px' }}>
                      <div style={{ fontWeight: 800, color: '#991B1B', fontSize: '0.92rem', marginBottom: '4px' }}>
                        ⚠️ Impact Notice: {futureBookings.length} Upcoming Confirmed Booking(s) Found
                      </div>
                      <p style={{ fontSize: '0.82rem', color: '#B91C1C', margin: 0, lineHeight: 1.5 }}>
                        Applying an emergency lock will immediately freeze future slot bookings for this arena. Confirmed player tickets will NOT be deleted automatically; please coordinate rain refunds through the Support Desk.
                      </p>
                    </div>
                  );
                })()}

                <div className="form-group" style={{ marginBottom: '20px' }}>
                  <label style={{ fontWeight: 800, fontSize: '0.88rem' }}>Reason for Suspension (Mandatory) *</label>
                  <textarea
                    className="form-input"
                    rows="3"
                    required
                    placeholder="e.g. Heavy monsoon waterlogging, turf fiber torn, or pitch floodlight short circuit."
                    value={emergencyReason}
                    onChange={(e) => setEmergencyReason(e.target.value)}
                  ></textarea>
                </div>
              </div>
            ) : (
              <div style={{ background: '#ECFDF5', border: '1.5px solid #A7F3D0', padding: '16px', borderRadius: '10px', marginBottom: '20px' }}>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#065F46', lineHeight: 1.6 }}>
                  Current Suspension Reason: <strong>"{selectedTurfForEmergency.suspensionReason}"</strong>.
                  <br />
                  Confirming will lift the emergency lock, restore the venue to <strong>Approved</strong> status, and allow players to resume booking slots immediately.
                </p>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => setEmergencyModalOpen(false)} className="btn btn-outline">Cancel</button>
              <button
                onClick={handleConfirmEmergencyAction}
                className={`btn ${selectedTurfForEmergency.isEmergencySuspended ? 'btn-primary' : 'btn-danger'}`}
                style={{ fontWeight: 800 }}
              >
                {selectedTurfForEmergency.isEmergencySuspended ? 'Confirm Lift Suspension' : 'Confirm Emergency Lock'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: ADD / EDIT USER */}
      {/* ======================================================== */}
      {userModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>{editingUser ? 'Edit User Credentials' : 'Add New User'}</h3>
              <button onClick={() => setUserModalOpen(false)} className="btn-close">✕</button>
            </div>

            <form onSubmit={handleSaveUser}>
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label>Full Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label>Email Address *</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Home City</label>
                  <select
                    className="form-select"
                    value={userForm.city}
                    onChange={(e) => setUserForm({ ...userForm, city: e.target.value })}
                  >
                    {POPULAR_METROS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group">
                  <label>Role Assignment *</label>
                  <select
                    className="form-select"
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  >
                    <option value="user">Player (user)</option>
                    <option value="turf_owner">Turf Owner (turf_owner)</option>
                    <option value="admin">Administrator (admin)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Account Status</label>
                  <select
                    className="form-select"
                    value={userForm.status}
                    onChange={(e) => setUserForm({ ...userForm, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Blocked">Blocked</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button type="button" onClick={() => setUserModalOpen(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary">{editingUser ? 'Save Changes' : 'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 4: ADD / EDIT SPORT */}
      {/* ======================================================== */}
      {sportModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>{editingSport ? 'Edit Sport Discipline' : 'Add Sport Discipline'}</h3>
              <button onClick={() => setSportModalOpen(false)} className="btn-close">✕</button>
            </div>

            <form onSubmit={handleSaveSport}>
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label>Sport Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. Pickleball"
                  value={sportForm.name}
                  onChange={(e) => setSportForm({ ...sportForm, name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group">
                  <label>Emoji / Icon</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="🏓"
                    value={sportForm.icon}
                    onChange={(e) => setSportForm({ ...sportForm, icon: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Starting Rate (₹)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={sportForm.startingPrice || 800}
                    onChange={(e) => setSportForm({ ...sportForm, startingPrice: parseInt(e.target.value) })}
                  />
                </div>
              </div>

              <ImageUploadField
                label="Sport Image (Upload or URL)"
                value={sportForm.image}
                onChange={(nextUrl) => setSportForm((prev) => ({ ...prev, image: nextUrl }))}
                storagePath="uploads"
                onUploadingChange={setIsUploadingModalImage}
                onNotify={(msg, type) => toast(msg, type)}
              />

              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label>Description</label>
                <textarea
                  className="form-input"
                  rows="2"
                  value={sportForm.description}
                  onChange={(e) => setSportForm({ ...sportForm, description: e.target.value })}
                ></textarea>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button type="button" onClick={() => setSportModalOpen(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isUploadingModalImage}>
                  {isUploadingModalImage ? 'Uploading Image...' : (editingSport ? 'Save Sport' : 'Add to Catalog')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 5: RECONCILE / PROCESS OWNER PAYOUT */}
      {/* ======================================================== */}
      {payoutModalOpen && selectedPayout && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>Reconcile Settlement #{selectedPayout.payoutId}</h3>
              <button onClick={() => setPayoutModalOpen(false)} className="btn-close">✕</button>
            </div>

            <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '10px', marginBottom: '20px', border: '1px solid #E2E8F0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Venue Arena:</span>
                <strong>{selectedPayout.turfName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Owner Partner:</span>
                <strong>{selectedPayout.ownerName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Settlement Period:</span>
                <strong>{selectedPayout.period}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Gross Bookings:</span>
                <strong>₹{selectedPayout.grossAmount?.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Commission Retained ({selectedPayout.commissionRate}%):</span>
                <strong style={{ color: '#3B82F6' }}>-₹{selectedPayout.commissionAmount?.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px dashed #CBD5E1', fontSize: '1.05rem' }}>
                <span style={{ fontWeight: 800 }}>Net Disbursable Payout:</span>
                <strong style={{ color: '#10B981', fontSize: '1.15rem' }}>₹{selectedPayout.netPayout?.toLocaleString()}</strong>
              </div>
            </div>

            {/* Bank details */}
            <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', padding: '12px 14px', borderRadius: '8px', marginBottom: '18px', fontSize: '0.84rem' }}>
              <div style={{ fontWeight: 800, color: '#1E40AF', marginBottom: '4px' }}>Beneficiary Account Credentials:</div>
              <div style={{ color: '#1E3A8A' }}>
                {selectedPayout.bankDetails?.bankName || 'Verified Bank'} • A/C: {selectedPayout.bankDetails?.accountNo || 'N/A'} • IFSC: {selectedPayout.bankDetails?.ifsc || 'N/A'} • UPI: {selectedPayout.bankDetails?.upiId || 'N/A'}
              </div>
            </div>

            <form onSubmit={handleSavePayout}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '14px', marginBottom: '16px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontWeight: 700, fontSize: '0.85rem' }}>Settlement Status *</label>
                  <select
                    className="form-select"
                    value={payoutFormStatus}
                    onChange={(e) => setPayoutFormStatus(e.target.value)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Processing">Processing</option>
                    <option value="Paid">Paid (Disbursed)</option>
                    <option value="Failed">Failed</option>
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                    Bank UTR / Transaction Ref {payoutFormStatus === 'Paid' ? '*' : '(Optional)'}
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    required={payoutFormStatus === 'Paid'}
                    placeholder="e.g. UTR-HDFC-9921094"
                    value={payoutFormRef}
                    onChange={(e) => setPayoutFormRef(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label style={{ fontWeight: 700, fontSize: '0.85rem' }}>Reconciliation Notes</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Bi-weekly batch payout cleared via ICICI Corporate Gateway"
                  value={payoutFormNotes}
                  onChange={(e) => setPayoutFormNotes(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setPayoutModalOpen(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 800 }}>Save Settlement Status</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 6: SUPPORT TICKET REVIEW & REFUND */}
      {/* ======================================================== */}
      {disputeModalOpen && selectedDispute && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '620px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>Review Dispute #{selectedDispute.disputeId}</h3>
              <button onClick={() => setDisputeModalOpen(false)} className="btn-close">✕</button>
            </div>

            <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '10px', marginBottom: '16px', border: '1px solid #E2E8F0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Customer:</span>
                <strong>{selectedDispute.customerName} ({selectedDispute.customerPhone || selectedDispute.customerEmail})</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Booking Reference:</span>
                <strong style={{ color: 'var(--primary-color)' }}>#{selectedDispute.bookingId}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Match Ground:</span>
                <strong>{selectedDispute.turfName} (📅 {selectedDispute.date} • {selectedDispute.timeSlot})</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Issue Category:</span>
                <strong style={{ color: '#EF4444' }}>{selectedDispute.issueType}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px dashed #CBD5E1' }}>
                <span style={{ fontWeight: 700 }}>Disputed Amount:</span>
                <strong style={{ color: '#059669', fontSize: '1.1rem' }}>₹{selectedDispute.amount}</strong>
              </div>
            </div>

            {/* Internal Notes Thread */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ fontWeight: 800, fontSize: '0.84rem', color: '#475569', marginBottom: '6px', display: 'block' }}>
                Internal Admin Notes ({selectedDispute.internalNotes?.length || 0})
              </label>
              <div style={{ maxHeight: '120px', overflowY: 'auto', background: '#F1F5F9', padding: '10px 14px', borderRadius: '8px', fontSize: '0.82rem' }}>
                {(selectedDispute.internalNotes || []).map(n => (
                  <div key={n.id} style={{ marginBottom: '6px', borderBottom: '1px solid #E2E8F0', paddingBottom: '4px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B', fontSize: '0.72rem' }}>
                      <strong>{n.author}</strong>
                      <span>{n.date}</span>
                    </div>
                    <div style={{ color: '#1E293B', marginTop: '2px' }}>{n.note}</div>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleSaveDispute}>
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label style={{ fontWeight: 700, fontSize: '0.85rem' }}>Add New Internal Resolution Note</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Ground manager confirmed floodlight was faulty; approving 100% refund."
                  value={disputeFormNote}
                  onChange={(e) => setDisputeFormNote(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '14px', marginBottom: '16px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontWeight: 700, fontSize: '0.85rem' }}>Resolution Status *</label>
                  <select
                    className="form-select"
                    value={disputeFormStatus}
                    onChange={(e) => setDisputeFormStatus(e.target.value)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Approved">Approved (Refund)</option>
                    <option value="Refunded">Refunded (Settled)</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontWeight: 700, fontSize: '0.85rem' }}>Priority Level</label>
                  <select
                    className="form-select"
                    value={disputeFormPriority}
                    onChange={(e) => setDisputeFormPriority(e.target.value)}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              {(disputeFormStatus === 'Approved' || disputeFormStatus === 'Refunded') && (
                <div className="form-group" style={{ marginBottom: '20px' }}>
                  <label style={{ fontWeight: 700, fontSize: '0.85rem', color: '#10B981' }}>
                    Payment Gateway Refund Reference * (Mandatory for Refund)
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    placeholder="e.g. RFND-RZP-99120492 or UTR-SBI-88129"
                    value={disputeFormRefundRef}
                    onChange={(e) => setDisputeFormRefundRef(e.target.value)}
                  />
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button type="button" onClick={() => setDisputeModalOpen(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 800 }}>Save Resolution</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 7: CREATE / EDIT COUPON */}
      {/* ======================================================== */}
      {couponModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '540px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>{editingCoupon ? 'Edit Promo Code' : 'Create New Promo Code'}</h3>
              <button onClick={() => setCouponModalOpen(false)} className="btn-close">✕</button>
            </div>

            <form onSubmit={handleSaveCoupon}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group">
                  <label>Coupon Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    placeholder="e.g. PLAY50"
                    style={{ textTransform: 'uppercase', fontWeight: 800 }}
                    value={couponForm.code}
                    onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                  />
                </div>
                <div className="form-group">
                  <label>Discount Type *</label>
                  <select
                    className="form-select"
                    value={couponForm.discountType}
                    onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Flat Amount (₹)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group">
                  <label>Discount Value *</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    required
                    placeholder="20"
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label>Max Discount Cap (₹)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="350"
                    value={couponForm.maxDiscount}
                    onChange={(e) => setCouponForm({ ...couponForm, maxDiscount: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group">
                  <label>Min Booking Value (₹)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="1000"
                    value={couponForm.minBookingAmount}
                    onChange={(e) => setCouponForm({ ...couponForm, minBookingAmount: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label>Usage Limit (Claims)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="200"
                    value={couponForm.usageLimit}
                    onChange={(e) => setCouponForm({ ...couponForm, usageLimit: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label>Expiry Date *</label>
                <input
                  type="date"
                  className="form-input"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={couponForm.expiryDate}
                  onChange={(e) => setCouponForm({ ...couponForm, expiryDate: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label>Description / Promotional Tagline</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. 50% discount on Box Cricket weekend matches"
                  value={couponForm.description}
                  onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setCouponModalOpen(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 800 }}>Save Promo Code</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 8: BROADCAST ANNOUNCEMENT */}
      {/* ======================================================== */}
      {announcementModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '560px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>📢 Broadcast System Announcement</h3>
              <button onClick={() => setAnnouncementModalOpen(false)} className="btn-close">✕</button>
            </div>

            <form onSubmit={handleSaveAnnouncement}>
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label>Announcement Title *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. Monsoon Safety Advisory for Outdoor Turfs"
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group">
                  <label>Target Audience *</label>
                  <select
                    className="form-select"
                    value={announcementForm.target}
                    onChange={(e) => setAnnouncementForm({ ...announcementForm, target: e.target.value })}
                  >
                    <option value="all">All Users (Players & Owners)</option>
                    <option value="players">Players Only</option>
                    <option value="turf_owners">Turf Owners Only</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Notice Type</label>
                  <select
                    className="form-select"
                    value={announcementForm.type}
                    onChange={(e) => setAnnouncementForm({ ...announcementForm, type: e.target.value })}
                  >
                    <option value="info">Information (Blue)</option>
                    <option value="warning">Warning / Weather (Yellow)</option>
                    <option value="maintenance">Maintenance (Red)</option>
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label>Expiry Date</label>
                <input
                  type="date"
                  className="form-input"
                  min={new Date().toISOString().split('T')[0]}
                  value={announcementForm.expiresAt}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, expiresAt: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label>Message Content *</label>
                <textarea
                  className="form-input"
                  rows="4"
                  required
                  placeholder="Detail the announcement for marketplace users..."
                  value={announcementForm.message}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, message: e.target.value })}
                ></textarea>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setAnnouncementModalOpen(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 800 }}>Broadcast Announcement</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 9: ADJUST COMMISSION RATE */}
      {/* ======================================================== */}
      {commissionModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '440px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>⚙️ Adjust Platform Commission</h3>
              <button onClick={() => setCommissionModalOpen(false)} className="btn-close">✕</button>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.5, marginBottom: '18px' }}>
              Set the standard marketplace percentage fee retained on commercial match passes.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateAdminSettings({ platformCommissionRate: Number(commissionInputRate) });
                toast(`Platform commission rate updated to ${commissionInputRate}%!`, 'success');
                setCommissionModalOpen(false);
              }}
            >
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label style={{ fontWeight: 800 }}>Commission Rate Percentage (%) *</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  required
                  className="form-input"
                  style={{ fontSize: '1.2rem', fontWeight: 800 }}
                  value={commissionInputRate}
                  onChange={(e) => setCommissionInputRate(e.target.value)}
                />
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Typical industry standard is 8% to 15%</span>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setCommissionModalOpen(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 800 }}>Apply New Rate</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
