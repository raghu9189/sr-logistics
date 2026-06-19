// SR Logistics - Main Application Script (app.js)
import { db } from './db.js';

// Elements
const navBtns = document.querySelectorAll('.nav-btn');
const views = document.querySelectorAll('.view-panel');
const toastContainer = document.getElementById('toast-container');

// Forms & Booking Inputs
const bookingForm = document.getElementById('booking-form');
const weightInput = document.getElementById('weight');
const bagsInput = document.getElementById('bags');
const needsDeliveryInput = document.getElementById('needs-delivery');
const needsPackingInput = document.getElementById('needs-packing');

// Booking Charges Live Preview Elements
const previewTransport = document.getElementById('preview-transport');
const previewPacking = document.getElementById('preview-packing');
const previewLoading = document.getElementById('preview-loading');
const previewDelivery = document.getElementById('preview-delivery');
const previewTotal = document.getElementById('preview-total');
const previewGst = document.getElementById('preview-gst');
const previewGrand = document.getElementById('preview-grand');

// Tracking Elements
const trackSearchBtn = document.getElementById('track-search-btn');
const trackSearchInput = document.getElementById('track-search-input');
const trackResultArea = document.getElementById('track-result-area');

// Admin Elements
const adminTotalRevenue = document.getElementById('admin-total-revenue');
const adminTotalBookings = document.getElementById('admin-total-bookings');
const adminCompleted = document.getElementById('admin-completed');
const adminPending = document.getElementById('admin-pending');
const adminAvgWeight = document.getElementById('admin-avg-weight');
const adminSearchInput = document.getElementById('admin-search-input');
const adminStatusFilter = document.getElementById('admin-status-filter');
const adminBookingsTableBody = document.getElementById('admin-bookings-table-body');

// Modal Elements
const invoiceModal = document.getElementById('invoice-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const invoiceToggleTabs = document.querySelectorAll('.invoice-toggle-tab');
const invoiceViews = document.querySelectorAll('.invoice-content-view');

// Print areas
const printableClassic = document.getElementById('printable-area-classic');
const printableMobile = document.getElementById('printable-area-mobile');

// Status Editor Modal Elements
const statusModal = document.getElementById('status-modal');
const statusModalCloseBtn = document.getElementById('status-modal-close-btn');
const statusForm = document.getElementById('status-form');
const statusModalTitle = document.getElementById('status-modal-title');
const editBookingIdInput = document.getElementById('edit-booking-id');
const editStatusSelect = document.getElementById('edit-status');
const editDriverInput = document.getElementById('edit-driver');
const editVehicleInput = document.getElementById('edit-vehicle');

// Chart variables to store chart instances for updates
let weeklyChartInstance = null;
let monthlyChartInstance = null;

// Initialize Web App
document.addEventListener('DOMContentLoaded', () => {
  // Navigation Routing
  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetView = btn.dataset.view;
      switchView(targetView);
    });
  });

  // Home Quick Links
  document.querySelectorAll('[data-link]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = el.dataset.link;
      switchView(targetView);
    });
  });

  // Booking Page Live Charges Preview
  if (weightInput) {
    [weightInput, bagsInput, needsDeliveryInput, needsPackingInput].forEach(el => {
      el.addEventListener('input', updateLiveCharges);
    });
  }

  // Booking Form Submission
  if (bookingForm) {
    bookingForm.addEventListener('submit', handleBookingSubmit);
  }

  // Tracking Search Click
  if (trackSearchBtn) {
    trackSearchBtn.addEventListener('click', handleTrackSearch);
    trackSearchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handleTrackSearch();
    });
  }

  // Admin search and filters
  if (adminSearchInput) {
    adminSearchInput.addEventListener('input', renderAdminTable);
  }
  if (adminStatusFilter) {
    adminStatusFilter.addEventListener('change', renderAdminTable);
  }

  // Modal close handlers
  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', () => invoiceModal.classList.remove('active'));
  }
  if (statusModalCloseBtn) {
    statusModalCloseBtn.addEventListener('click', () => statusModal.classList.remove('active'));
  }

  // Close modals when clicking overlay background
  [invoiceModal, statusModal].forEach(modal => {
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
      });
    }
  });

  // Invoice toggle layout tabs (Classic ASCII / Mobile Card UI)
  invoiceToggleTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      invoiceToggleTabs.forEach(t => t.classList.remove('active'));
      invoiceViews.forEach(v => v.classList.remove('active'));
      
      tab.classList.add('active');
      const targetView = document.getElementById(tab.dataset.target);
      if (targetView) targetView.classList.add('active');
    });
  });

  // Wire up action buttons inside Invoice Modals
  document.querySelectorAll('.invoice-print-btn').forEach(btn => {
    btn.addEventListener('click', () => window.print());
  });

  document.querySelectorAll('.invoice-share-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const bookingId = btn.dataset.bookingId;
      shareInvoiceData(bookingId);
    });
  });

  // Status Form Edit submit
  if (statusForm) {
    statusForm.addEventListener('submit', handleStatusSubmit);
  }

  // Initialize DB with data
  db.getBookings();
  
  // Show Home Screen first
  switchView('home');
});

// Routing View switcher
function switchView(viewId) {
  // Update nav highlight
  navBtns.forEach(btn => {
    if (btn.dataset.view === viewId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Toggle visible panels
  views.forEach(panel => {
    if (panel.id === `${viewId}-view`) {
      panel.classList.add('active');
    } else {
      panel.classList.remove('active');
    }
  });

  // Specific view loaders
  if (viewId === 'home') {
    loadHomeStats();
  } else if (viewId === 'admin') {
    loadAdminDashboard();
  } else if (viewId === 'booking') {
    // Reset form and live charge previews
    bookingForm.reset();
    updateLiveCharges();
  }
}

// Toast System
export function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let icon = 'ℹ️';
  if (type === 'success') icon = '✅';
  if (type === 'warning') icon = '⚠️';
  if (type === 'error') icon = '❌';

  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
  toastContainer.appendChild(toast);

  // Auto remove after 3.5s
  setTimeout(() => {
    toast.style.animation = 'toastSlideIn 0.3s ease reverse forwards';
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}

// Home Statistics overview loader
function loadHomeStats() {
  const analytics = db.getAnalytics();
  document.getElementById('home-revenue').textContent = `₹ ${analytics.totalRevenue.toLocaleString('en-IN')}`;
  document.getElementById('home-bookings').textContent = analytics.totalBookings;
  document.getElementById('home-completed').textContent = analytics.completedBookings;
  document.getElementById('home-pending').textContent = analytics.pendingBookings;
}

// Helper to get weight-bracket based transport charges
function getLiveTransportCharge(weight) {
  if (weight <= 2) return 15;        // Up to 2 kg: ₹10 – ₹20 (average 15)
  if (weight <= 5) return 30;        // 2 – 5 kg: ₹20 – ₹40 (average 30)
  if (weight <= 10) return 60;       // 5 – 10 kg: ₹40 – ₹80 (average 60)
  if (weight <= 25) return 110;      // 10 – 25 kg: ₹80 – ₹150 (average 115, let's say 110)
  if (weight <= 50) return 220;      // 25 – 50 kg: ₹150 – ₹300 (average 225, let's say 220)
  return Math.ceil(weight * 4.5);    // Above 50 kg
}

// Live Charges calculator on typing in Booking
function updateLiveCharges() {
  const weight = parseFloat(weightInput.value) || 0;
  const bags = parseInt(bagsInput.value) || 1;
  const needsDelivery = needsDeliveryInput.checked;
  const needsPacking = needsPackingInput.checked;

  // Exact matching algorithm used in db.js
  const transport = getLiveTransportCharge(weight);
  const packing = needsPacking ? Math.max(15, bags * 10) : 0;
  const loading = Math.max(10, bags * 5);
  const delivery = needsDelivery ? 30 : 0;
  const total = transport + packing + loading + delivery;
  const gst = 0;
  const grandTotal = total + gst;

  // Update DOM elements
  previewTransport.textContent = `₹${transport}`;
  previewPacking.textContent = `₹${packing}`;
  previewLoading.textContent = `₹${loading}`;
  previewDelivery.textContent = `₹${delivery}`;
  previewTotal.textContent = `₹${total}`;
  previewGst.textContent = `₹${gst}`;
  previewGrand.textContent = `₹${grandTotal}`;
}

// Form Submission handling for new booking
function handleBookingSubmit(e) {
  e.preventDefault();
  
  const formData = {
    senderName: document.getElementById('sender-name').value.trim(),
    senderMobile: document.getElementById('sender-mobile').value.trim(),
    senderLocation: document.getElementById('sender-location').value,
    receiverName: document.getElementById('receiver-name').value.trim(),
    receiverMobile: document.getElementById('receiver-mobile').value.trim(),
    receiverLocation: document.getElementById('receiver-location').value,
    parcelType: document.getElementById('parcel-type').value.trim(),
    weight: parseFloat(weightInput.value) || 0,
    bags: parseInt(bagsInput.value) || 1,
    needsDelivery: needsDeliveryInput.checked,
    needsPacking: needsPackingInput.checked,
    paymentMode: document.getElementById('payment-mode').value,
    paymentStatus: document.getElementById('payment-status').value
  };

  // Basic mobile number checks (simple length-based validation for mobile)
  if (formData.senderMobile.length < 10 || formData.receiverMobile.length < 10) {
    showToast('Please enter valid 10-digit mobile numbers.', 'warning');
    return;
  }

  if (formData.senderLocation === formData.receiverLocation) {
    showToast('Sender and Receiver locations cannot be the same.', 'warning');
    return;
  }

  // Create booking in database
  try {
    const booking = db.createBooking(formData);
    showToast(`Booking ${booking.bookingId} created successfully!`, 'success');
    
    // Reset booking form
    bookingForm.reset();
    updateLiveCharges();
    
    // Load and Show Invoice Modal
    populateInvoiceModal(booking);
    invoiceModal.classList.add('active');
  } catch (err) {
    console.error(err);
    showToast('Failed to create booking.', 'error');
  }
}

// Render invoice modals with details
function populateInvoiceModal(booking) {
  // Add booking ID as attribute to print/share buttons
  document.querySelectorAll('.invoice-print-btn, .invoice-share-btn').forEach(btn => {
    btn.dataset.bookingId = booking.bookingId;
  });

  // Render Mobile Invoice Template
  const paymentCheckmark = booking.paymentStatus === 'Paid' ? 'Paid ✅' : 'Unpaid ❌';
  const statusCheckmark = booking.status === 'Delivered' ? 'Delivered ✅' : (booking.status === 'Cancelled' ? 'Cancelled ❌' : `${booking.status} ⏳`);
  
  // Fill the simulated mobile view
  document.getElementById('mobile-inv-no').textContent = `Invoice #${booking.bookingId.replace('BK-', '')}`;
  document.getElementById('mobile-inv-date').textContent = booking.date;
  document.getElementById('mobile-inv-status').textContent = statusCheckmark;
  
  document.getElementById('mobile-sender-name').textContent = booking.senderName;
  document.getElementById('mobile-sender-loc').textContent = booking.senderLocation;
  document.getElementById('mobile-receiver-name').textContent = booking.receiverName;
  document.getElementById('mobile-receiver-loc').textContent = booking.receiverLocation;
  
  document.getElementById('mobile-parcel-desc').textContent = `${booking.parcelType} (${booking.bags} Bag${booking.bags > 1 ? 's' : ''})`;
  document.getElementById('mobile-parcel-wt').textContent = `${booking.weight} KG`;
  
  document.getElementById('mobile-charge-transport').textContent = `₹${booking.charges.transport}`;
  document.getElementById('mobile-charge-packing').textContent = `₹${booking.charges.packing}`;
  document.getElementById('mobile-charge-loading').textContent = `₹${booking.charges.loading}`;
  document.getElementById('mobile-charge-delivery').textContent = `₹${booking.charges.delivery}`;
  document.getElementById('mobile-charge-total').textContent = `₹${booking.charges.grandTotal}`;
  document.getElementById('mobile-payment-status').textContent = paymentCheckmark;

  // Render Classic ASCII layout exactly like the prompt layout
  const textInvoice = `--------------------------------------------------
                  SR LOGISTICS
         Raikal - Jagtial Transport Service
--------------------------------------------------

Invoice No : ${booking.invoiceNo}
Date       : ${booking.date}
Booking ID : ${booking.bookingId}

--------------------------------------------------
SENDER DETAILS
--------------------------------------------------
Name    : ${booking.senderName}
Mobile  : ${booking.senderMobile}
Location: ${booking.senderLocation}

--------------------------------------------------
RECEIVER DETAILS
--------------------------------------------------
Name    : ${booking.receiverName}
Mobile  : ${booking.receiverMobile}
Location: ${booking.receiverLocation}

--------------------------------------------------
PARCEL DETAILS
--------------------------------------------------
Parcel Type : ${booking.parcelType}
No. of Bags : ${booking.bags}
Weight      : ${booking.weight} KG

--------------------------------------------------
CHARGES
--------------------------------------------------
Transport Charge      ₹ ${booking.charges.transport}
Packing Charge        ₹ ${booking.charges.packing}
Loading Charge        ₹ ${booking.charges.loading}
Delivery Charge       ₹ ${booking.charges.delivery}
------------------------------------
Total Amount          ₹ ${booking.charges.total}
GST (if applicable)   ₹ ${booking.charges.gst}
------------------------------------
Grand Total           ₹ ${booking.charges.grandTotal}
------------------------------------

Payment Mode : ${booking.paymentMode}
Payment Status : ${booking.paymentStatus}

--------------------------------------------------
TRACKING DETAILS
--------------------------------------------------
Booked At    : ${booking.bookedAtOffice}
Driver Name  : ${booking.driverName}
Vehicle No   : ${booking.vehicleNo}

Status : ${booking.status}
${booking.deliveryTime ? `Delivered At : ${booking.deliveryTime}\n` : ''}--------------------------------------------------
Thank You For Choosing SR Logistics
Customer Care: +91 XXXXX XXXXX
--------------------------------------------------`;

  // Inject classical print content
  printableClassic.textContent = textInvoice;
}

// Sharing invoice data simulation
function shareInvoiceData(bookingId) {
  const booking = db.getBooking(bookingId);
  if (!booking) return;

  const shareText = `📦 SR Logistics Invoice Details
Booking ID: ${booking.bookingId}
Invoice No: ${booking.invoiceNo}
Sender: ${booking.senderName} (${booking.senderLocation})
Receiver: ${booking.receiverName} (${booking.receiverLocation})
Status: ${booking.status}
Grand Total: ₹${booking.charges.grandTotal}
Payment: ${booking.paymentStatus}
Track your shipment live in our app!`;

  if (navigator.share) {
    navigator.share({
      title: 'SR Logistics Invoice',
      text: shareText,
      url: window.location.href
    })
    .then(() => showToast('Shared successfully!', 'success'))
    .catch(() => {
      copyToClipboard(shareText);
    });
  } else {
    copyToClipboard(shareText);
  }
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text)
    .then(() => showToast('Invoice text copied to clipboard! You can paste and share.', 'success'))
    .catch(() => showToast('Failed to copy share data.', 'error'));
}

// Handle Tracking Search
function handleTrackSearch() {
  const searchKey = trackSearchInput.value.trim();
  if (!searchKey) {
    showToast('Please enter a Booking ID or Invoice Number.', 'warning');
    return;
  }

  const booking = db.getBooking(searchKey);
  
  if (!booking) {
    trackResultArea.innerHTML = `
      <div class="glass-card" style="text-align: center; padding: 40px 20px;">
        <span style="font-size: 3rem; display: block; margin-bottom: 16px;">🔍</span>
        <h3 style="margin-bottom: 8px;">Shipment Not Found</h3>
        <p style="color: var(--text-secondary); max-width: 400px; margin: 0 auto;">We couldn't find any bookings matching "${searchKey}". Please double-check the ID (e.g., BK-1001 or INV-YYYYMMDD-001) and try again.</p>
      </div>
    `;
    return;
  }

  // Draw visual tracking layout
  const nodes = [
    { key: 'Booked', title: 'Booked', desc: `Parcel accepted at ${booking.bookedAtOffice} on ${booking.bookingTime}` },
    { key: 'In Transit', title: 'In Transit', desc: `Dispatched with Driver ${booking.driverName} (${booking.vehicleNo})` },
    { key: 'Out for Delivery', title: 'Out for Delivery', desc: 'Out for delivery in destination town' },
    { key: 'Delivered', title: 'Delivered', desc: booking.deliveryTime ? `Successfully delivered on ${booking.deliveryTime}` : 'Handed over to consignee' }
  ];

  // If status is cancelled, modify layout
  if (booking.status === 'Cancelled') {
    nodes.push({ key: 'Cancelled', title: 'Cancelled', desc: 'This shipment has been cancelled' });
  }

  // Get index of current status to highlight timeline
  const activeIdx = nodes.findIndex(n => n.key === booking.status);

  let timelineHtml = '';
  nodes.forEach((node, idx) => {
    let nodeClass = '';
    
    if (booking.status === 'Cancelled' && node.key === 'Cancelled') {
      nodeClass = 'cancelled active';
    } else if (booking.status === 'Cancelled') {
      nodeClass = idx < activeIdx ? 'completed' : 'muted';
    } else {
      if (idx < activeIdx) {
        nodeClass = 'completed';
      } else if (idx === activeIdx) {
        nodeClass = 'active';
      }
    }

    timelineHtml += `
      <div class="timeline-node ${nodeClass}">
        <div class="timeline-marker"></div>
        <div class="timeline-content">
          <div class="timeline-node-title">
            <span>${node.title}</span>
            ${idx <= activeIdx && node.key === booking.status ? '<span class="badge badge-blue" style="font-size: 0.6rem;">Current</span>' : ''}
          </div>
          <div class="timeline-node-desc">${node.desc}</div>
        </div>
      </div>
    `;
  });

  trackResultArea.innerHTML = `
    <div class="glass-card">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 16px; margin-bottom: 24px; border-bottom: 1px solid var(--glass-border); padding-bottom: 16px;">
        <div>
          <h2 style="font-size: 1.4rem; font-weight: 700;">${booking.bookingId}</h2>
          <p style="color: var(--text-secondary); font-size: 0.85rem;">Invoice No: ${booking.invoiceNo}</p>
        </div>
        <div style="text-align: right;">
          <span class="badge ${booking.status === 'Delivered' ? 'badge-green' : (booking.status === 'Cancelled' ? 'badge-red' : 'badge-amber')}">${booking.status}</span>
          <p style="color: var(--text-secondary); font-size: 0.85rem; margin-top: 4px;">Booked: ${booking.date}</p>
        </div>
      </div>

      <div class="tracking-header-cards">
        <div class="tracking-header-card">
          <h5>Route Details</h5>
          <p>${booking.senderLocation} ➡️ ${booking.receiverLocation}</p>
        </div>
        <div class="tracking-header-card">
          <h5>Sender & Receiver</h5>
          <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 4px;">From: ${booking.senderName}</p>
          <p style="font-size: 0.85rem; color: var(--text-secondary);">To: ${booking.receiverName}</p>
        </div>
        <div class="tracking-header-card">
          <h5>Parcel Details</h5>
          <p>${booking.parcelType}</p>
          <p style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 4px;">${booking.bags} Bags | ${booking.weight} KG</p>
        </div>
        <div class="tracking-header-card">
          <h5>Driver & Truck</h5>
          <p>${booking.driverName}</p>
          <p style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 4px;">${booking.vehicleNo}</p>
        </div>
      </div>

      <div style="border-top: 1px solid var(--glass-border); padding-top: 24px;">
        <h3 style="font-size: 1.1rem; font-weight: 600; margin-bottom: 20px; text-align: center;">Delivery Progress Timeline</h3>
        <div class="timeline-container">
          ${timelineHtml}
        </div>
      </div>

      <div style="margin-top: 32px; display: flex; justify-content: center; gap: 12px;">
        <button class="btn btn-secondary" id="track-show-invoice-btn">📄 View Invoice</button>
      </div>
    </div>
  `;

  // Attach event listener to invoice button
  document.getElementById('track-show-invoice-btn').addEventListener('click', () => {
    populateInvoiceModal(booking);
    invoiceModal.classList.add('active');
  });
}

// Load and render Admin Dashboard
function loadAdminDashboard() {
  const analytics = db.getAnalytics();
  
  // Fill Summary widgets
  adminTotalRevenue.textContent = `₹ ${analytics.totalRevenue.toLocaleString('en-IN')}`;
  adminTotalBookings.textContent = analytics.totalBookings;
  adminCompleted.textContent = analytics.completedBookings;
  adminPending.textContent = analytics.pendingBookings;
  adminAvgWeight.textContent = `${analytics.averageWeight} KG`;

  // Render Charts using Chart.js
  renderCharts(analytics);

  // Render Bookings List table
  renderAdminTable();
}

// Initialize / Update Chart.js instances
function renderCharts(analytics) {
  // Color configuration
  const cssBlue = '#0088ff';
  const cssGreen = '#10b981';
  
  // 1. Weekly Stats Chart
  const weeklyCtx = document.getElementById('weeklyChart').getContext('2d');
  if (weeklyChartInstance) {
    weeklyChartInstance.destroy();
  }

  weeklyChartInstance = new Chart(weeklyCtx, {
    type: 'bar',
    data: {
      labels: analytics.weekly.labels.map(l => l.split('-').slice(0, 2).join(' ')), // Shorten date e.g. 18 Jun
      datasets: [
        {
          label: 'Bookings',
          data: analytics.weekly.counts,
          backgroundColor: 'rgba(0, 136, 255, 0.45)',
          borderColor: cssBlue,
          borderWidth: 1.5,
          yAxisID: 'y'
        },
        {
          label: 'Revenue (₹)',
          data: analytics.weekly.revenues,
          type: 'line',
          borderColor: cssGreen,
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          borderWidth: 3,
          tension: 0.35,
          yAxisID: 'y1'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#94a3b8', font: { family: 'Outfit' } }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#94a3b8', font: { family: 'Outfit' } }
        },
        y: {
          position: 'left',
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#94a3b8', font: { family: 'Outfit', size: 10 } },
          title: { display: true, text: 'No. of Bookings', color: '#94a3b8' }
        },
        y1: {
          position: 'right',
          grid: { drawOnChartArea: false },
          ticks: { color: '#94a3b8', font: { family: 'Outfit', size: 10 } },
          title: { display: true, text: 'Revenue in ₹', color: '#94a3b8' }
        }
      }
    }
  });

  // 2. Monthly Stats Chart
  const monthlyCtx = document.getElementById('monthlyChart').getContext('2d');
  if (monthlyChartInstance) {
    monthlyChartInstance.destroy();
  }

  monthlyChartInstance = new Chart(monthlyCtx, {
    type: 'line',
    data: {
      labels: analytics.monthly.labels,
      datasets: [
        {
          label: 'Weekly Revenue (₹)',
          data: analytics.monthly.revenues,
          borderColor: cssBlue,
          backgroundColor: 'rgba(0, 136, 255, 0.15)',
          fill: true,
          tension: 0.4,
          borderWidth: 3,
          yAxisID: 'y'
        },
        {
          label: 'Weekly Bookings',
          data: analytics.monthly.counts,
          borderColor: cssGreen,
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          borderWidth: 2,
          yAxisID: 'y1'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#94a3b8', font: { family: 'Outfit' } }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#94a3b8', font: { family: 'Outfit' } }
        },
        y: {
          position: 'left',
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#94a3b8', font: { family: 'Outfit', size: 10 } },
          title: { display: true, text: 'Revenue in ₹', color: '#94a3b8' }
        },
        y1: {
          position: 'right',
          grid: { drawOnChartArea: false },
          ticks: { color: '#94a3b8', font: { family: 'Outfit', size: 10 } },
          title: { display: true, text: 'Bookings Volume', color: '#94a3b8' }
        }
      }
    }
  });
}

// Render Admin Table listing all bookings
function renderAdminTable() {
  const bookings = db.getBookings();
  const searchVal = adminSearchInput.value.toLowerCase().trim();
  const statusFilter = adminStatusFilter.value;

  // Filter bookings
  const filteredBookings = bookings.filter(b => {
    const matchesSearch = 
      b.bookingId.toLowerCase().includes(searchVal) ||
      b.invoiceNo.toLowerCase().includes(searchVal) ||
      b.senderName.toLowerCase().includes(searchVal) ||
      b.receiverName.toLowerCase().includes(searchVal) ||
      b.senderMobile.includes(searchVal);
      
    const matchesStatus = (statusFilter === 'all') || (b.status === statusFilter);

    return matchesSearch && matchesStatus;
  });

  // Sort bookings (newest first)
  filteredBookings.sort((a, b) => new Date(b.rawDate) - new Date(a.rawDate));

  // Build rows HTML
  let rowsHtml = '';
  if (filteredBookings.length === 0) {
    rowsHtml = `<tr><td colspan="10" style="text-align: center; padding: 30px; color: var(--text-secondary);">No bookings matching filters.</td></tr>`;
  } else {
    filteredBookings.forEach(b => {
      let badgeClass = 'badge-blue';
      if (b.status === 'Delivered') badgeClass = 'badge-green';
      if (b.status === 'Cancelled') badgeClass = 'badge-red';
      if (b.status === 'Out for Delivery' || b.status === 'In Transit') badgeClass = 'badge-amber';

      rowsHtml += `
        <tr>
          <td style="font-weight: 600;">${b.bookingId}</td>
          <td>${b.date}</td>
          <td>
            <div style="font-weight: 500;">${b.senderName}</div>
            <div style="font-size: 0.75rem; color: var(--text-secondary);">${b.senderLocation}</div>
          </td>
          <td>
            <div style="font-weight: 500;">${b.receiverName}</div>
            <div style="font-size: 0.75rem; color: var(--text-secondary);">${b.receiverLocation}</div>
          </td>
          <td>
            <div>${b.parcelType}</div>
            <div style="font-size: 0.75rem; color: var(--text-secondary);">${b.bags} Bag${b.bags > 1 ? 's' : ''} | ${b.weight} KG</div>
          </td>
          <td style="font-weight: 600; color: var(--accent-green);">₹${b.charges.grandTotal}</td>
          <td>
            <span class="badge ${b.paymentStatus === 'Paid' ? 'badge-green' : 'badge-red'}">${b.paymentStatus}</span>
          </td>
          <td>
            <span class="badge ${badgeClass}">${b.status}</span>
          </td>
          <td>
            <div style="font-size: 0.8rem; font-weight: 500;">${b.driverName}</div>
            <div style="font-size: 0.7rem; color: var(--text-secondary);">${b.vehicleNo}</div>
          </td>
          <td>
            <div style="display: flex; gap: 8px;">
              <button class="btn btn-secondary btn-sm edit-status-btn" data-id="${b.bookingId}" style="padding: 4px 8px; font-size: 0.75rem;">✏️ Status</button>
              <button class="btn btn-secondary btn-sm view-invoice-btn" data-id="${b.bookingId}" style="padding: 4px 8px; font-size: 0.75rem;">📄 Invoice</button>
            </div>
          </td>
        </tr>
      `;
    });
  }

  adminBookingsTableBody.innerHTML = rowsHtml;

  // Wire up action triggers
  document.querySelectorAll('.view-invoice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const b = db.getBooking(btn.dataset.id);
      if (b) {
        populateInvoiceModal(b);
        invoiceModal.classList.add('active');
      }
    });
  });

  document.querySelectorAll('.edit-status-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const b = db.getBooking(btn.dataset.id);
      if (b) {
        openStatusModal(b);
      }
    });
  });
}

// Open Status edit modal
function openStatusModal(booking) {
  statusModalTitle.textContent = `Update Status for ${booking.bookingId}`;
  editBookingIdInput.value = booking.bookingId;
  editStatusSelect.value = booking.status;
  editDriverInput.value = booking.driverName;
  editVehicleInput.value = booking.vehicleNo;

  statusModal.classList.add('active');
}

// Status Form Submit handler
function handleStatusSubmit(e) {
  e.preventDefault();

  const id = editBookingIdInput.value;
  const status = editStatusSelect.value;
  const driver = editDriverInput.value.trim();
  const vehicle = editVehicleInput.value.trim();

  if (!driver || !vehicle) {
    showToast('Driver Name and Vehicle Number are required.', 'warning');
    return;
  }

  const updated = db.updateStatus(id, status, driver, vehicle);
  if (updated) {
    showToast(`Successfully updated ${id} to ${status}!`, 'success');
    statusModal.classList.remove('active');
    
    // Refresh admin data and dashboard
    loadAdminDashboard();
  } else {
    showToast('Failed to update status.', 'error');
  }
}
