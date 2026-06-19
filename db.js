// SR Logistics - Database Utility (db.js)

const STORAGE_KEY = 'sr_logistics_bookings';

// List of offices, drivers, vehicles, locations, types for mock generator
const LOCATIONS = ['Jagtial', 'Raikal'];
const PARCEL_TYPES = ['Grocery Items', 'Agricultural Seeds', 'Textiles/Clothes', 'Electrical Spare Parts', 'Household Goods', 'Fresh Vegetables'];
const DRIVERS = [
  { name: 'Raju', vehicle: 'TS09AB1234' },
  { name: 'Vijay', vehicle: 'TS09CD5678' },
  { name: 'Suresh', vehicle: 'TS09EF9012' },
  { name: 'Krishna', vehicle: 'TS09GH3456' }
];

const SENDER_NAMES = [
  { name: 'Srinivas Traders', mobile: '9876543210', location: 'Jagtial' },
  { name: 'Laxmi Fertilizers', mobile: '9848022134', location: 'Jagtial' },
  { name: 'Balaji Hardware', mobile: '9912345678', location: 'Jagtial' },
  { name: 'Anurag Electricals', mobile: '9000123456', location: 'Jagtial' },
  { name: 'Raju Seeds Depot', mobile: '9440123456', location: 'Raikal' },
  { name: 'Venkateshwara Clothes', mobile: '9550123456', location: 'Raikal' },
  { name: 'Pooja Grocery Store', mobile: '9660123456', location: 'Raikal' }
];

const RECEIVER_NAMES = [
  { name: 'Ramesh Kirana Store', mobile: '9876543211', location: 'Raikal' },
  { name: 'Satish Agri Center', mobile: '9848033221', location: 'Raikal' },
  { name: 'Srinivas Electric & Plumb', mobile: '9948011223', location: 'Raikal' },
  { name: 'Mallesh Provisions', mobile: '9123456789', location: 'Raikal' },
  { name: 'Kiran Kirana Depot', mobile: '9390123456', location: 'Jagtial' },
  { name: 'Naveen Fertilizers', mobile: '9490123456', location: 'Jagtial' },
  { name: 'Sri Laxmi Textiles', mobile: '9590123456', location: 'Jagtial' }
];

// Helper to format date like '18-Jun-2026'
function formatDate(date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(date.getDate()).padStart(2, '0');
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

// Helper to format date and time like '18-Jun-2026 10:30 AM'
function formatDateTime(date) {
  const dStr = formatDate(date);
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  const timeStr = String(hours).padStart(2, '0') + ':' + minutes + ' ' + ampm;
  return `${dStr} ${timeStr}`;
}

// Helper to get weight-bracket based transport charges
function getTransportCharge(weight) {
  if (weight <= 2) return 15;        // Up to 2 kg: ₹10 – ₹20 (average 15)
  if (weight <= 5) return 30;        // 2 – 5 kg: ₹20 – ₹40 (average 30)
  if (weight <= 10) return 60;       // 5 – 10 kg: ₹40 – ₹80 (average 60)
  if (weight <= 25) return 110;      // 10 – 25 kg: ₹80 – ₹150 (average 115, let's say 110)
  if (weight <= 50) return 220;      // 25 – 50 kg: ₹150 – ₹300 (average 225, let's say 220)
  return Math.ceil(weight * 4.5);    // Above 50 kg
}

// Generate charges based on weight, distance and choices
function calculateCharges(weight, bags, needsDelivery, needsPacking) {
  const transport = getTransportCharge(weight);
  const packing = needsPacking ? Math.max(15, bags * 10) : 0;
  const loading = Math.max(10, bags * 5);
  const delivery = needsDelivery ? 30 : 0;
  const total = transport + packing + loading + delivery;
  const gst = 0; // standard GST-free for rural agricultural/small-parcel logistics in this scenario
  const grandTotal = total + gst;
  
  return { transport, packing, loading, delivery, total, gst, grandTotal };
}

// Generate mock data for the past 30 days
function generateMockBookings() {
  const bookings = [];
  const startBookingId = 1001;
  const totalMockRecords = 32;
  const now = new Date('2026-06-19T12:00:00+05:30'); // The user's local date/time is June 19, 2026

  for (let i = 0; i < totalMockRecords; i++) {
    // Generate dates going back up to 30 days
    const bookingDate = new Date(now);
    // Spaced out: more bookings towards current date
    const daysAgo = Math.floor((totalMockRecords - i) * 0.9);
    bookingDate.setDate(now.getDate() - daysAgo);
    
    // Set realistic random hours
    bookingDate.setHours(8 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 6) * 10, 0);

    const bookingIdNum = startBookingId + i;
    const bookingId = `BK-${bookingIdNum}`;
    
    const dateFormatted = formatDate(bookingDate);
    const dateStamp = dateFormatted.replace(/-/g, ''); // 18Jun2026 -> 18Jun2026 or numeric
    // Let's format invoice dates as YYYYMMDD
    const yyyy = bookingDate.getFullYear();
    const mm = String(bookingDate.getMonth() + 1).padStart(2, '0');
    const dd = String(bookingDate.getDate()).padStart(2, '0');
    const invoiceNo = `INV-${yyyy}${mm}${dd}-${String(i + 1).padStart(3, '0')}`;

    // Randomize Locations
    const isJagtialToRaikal = Math.random() > 0.4;
    const fromLoc = isJagtialToRaikal ? 'Jagtial' : 'Raikal';
    const toLoc = isJagtialToRaikal ? 'Raikal' : 'Jagtial';

    // Select matching senders/receivers
    const filteredSenders = SENDER_NAMES.filter(s => s.location === fromLoc);
    const filteredReceivers = RECEIVER_NAMES.filter(r => r.location === toLoc);
    const sender = filteredSenders[Math.floor(Math.random() * filteredSenders.length)];
    const receiver = filteredReceivers[Math.floor(Math.random() * filteredReceivers.length)];

    const parcelType = PARCEL_TYPES[Math.floor(Math.random() * PARCEL_TYPES.length)];
    const bags = 1 + Math.floor(Math.random() * 8);
    const weight = Math.max(5, Math.floor(bags * 10 * (0.6 + Math.random() * 0.8)));

    const needsDelivery = Math.random() > 0.3;
    const needsPacking = Math.random() > 0.4;
    const charges = calculateCharges(weight, bags, needsDelivery, needsPacking);

    const paymentMode = Math.random() > 0.5 ? 'Cash' : (Math.random() > 0.5 ? 'UPI' : 'Card');
    const paymentStatus = Math.random() > 0.15 ? 'Paid' : 'Unpaid';

    // Driver & vehicle info
    const driverObj = DRIVERS[Math.floor(Math.random() * DRIVERS.length)];
    const driverName = driverObj.name;
    const vehicleNo = driverObj.vehicle;

    // Delivery Status logic based on how old the booking is
    let status = 'Delivered';
    let deliveryTime = null;
    
    if (daysAgo === 0) {
      // Bookings from today
      const roll = Math.random();
      if (roll < 0.2) {
        status = 'Booked';
      } else if (roll < 0.5) {
        status = 'In Transit';
      } else if (roll < 0.8) {
        status = 'Out for Delivery';
      } else {
        status = 'Delivered';
        const dTime = new Date(bookingDate);
        dTime.setHours(dTime.getHours() + 3 + Math.floor(Math.random() * 4));
        deliveryTime = formatDateTime(dTime);
      }
    } else if (daysAgo === 1) {
      // Bookings from yesterday
      status = Math.random() > 0.1 ? 'Delivered' : 'Out for Delivery';
      if (status === 'Delivered') {
        const dTime = new Date(bookingDate);
        dTime.setHours(dTime.getHours() + 4 + Math.floor(Math.random() * 4));
        deliveryTime = formatDateTime(dTime);
      }
    } else {
      // Older bookings are all delivered or occasionally cancelled
      status = Math.random() > 0.05 ? 'Delivered' : 'Cancelled';
      if (status === 'Delivered') {
        const dTime = new Date(bookingDate);
        dTime.setHours(dTime.getHours() + 4 + Math.floor(Math.random() * 4));
        deliveryTime = formatDateTime(dTime);
      }
    }

    bookings.push({
      bookingId,
      invoiceNo,
      bookingTime: formatDateTime(bookingDate),
      date: dateFormatted,
      rawDate: bookingDate.toISOString(), // for sorting/filtering
      senderName: sender.name,
      senderMobile: sender.mobile,
      senderLocation: fromLoc,
      receiverName: receiver.name,
      receiverMobile: receiver.mobile,
      receiverLocation: toLoc,
      parcelType,
      bags,
      weight,
      charges,
      paymentMode,
      paymentStatus,
      driverName,
      vehicleNo,
      status,
      deliveryTime,
      bookedAtOffice: `${fromLoc} Office`
    });
  }
  return bookings;
}

// Database helper functions
export const db = {
  // Initialize and get all bookings
  getBookings() {
    let data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      const mockData = generateMockBookings();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mockData));
      return mockData;
    }
    return JSON.parse(data);
  },

  // Save all bookings
  saveBookings(bookings) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  },

  // Get a single booking by Booking ID or Invoice No
  getBooking(searchKey) {
    if (!searchKey) return null;
    const bookings = this.getBookings();
    const key = searchKey.trim().toUpperCase();
    return bookings.find(b => b.bookingId.toUpperCase() === key || b.invoiceNo.toUpperCase() === key) || null;
  },

  // Create a new booking
  createBooking(formData) {
    const bookings = this.getBookings();
    
    // Calculate new booking IDs
    let maxId = 1000;
    bookings.forEach(b => {
      const idNum = parseInt(b.bookingId.replace('BK-', ''));
      if (!isNaN(idNum) && idNum > maxId) {
        maxId = idNum;
      }
    });
    const nextBookingId = `BK-${maxId + 1}`;

    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    
    // Generate invoice no based on daily count
    const datePrefix = `${yyyy}${mm}${dd}`;
    const todayCount = bookings.filter(b => b.invoiceNo.includes(`INV-${datePrefix}`)).length;
    const nextInvoiceNo = `INV-${datePrefix}-${String(todayCount + 1).padStart(3, '0')}`;

    // Calculate charges
    const weight = parseFloat(formData.weight) || 0;
    const bags = parseInt(formData.bags) || 1;
    const needsDelivery = formData.needsDelivery === true;
    const needsPacking = formData.needsPacking === true;
    const charges = calculateCharges(weight, bags, needsDelivery, needsPacking);

    // Assign driver & vehicle randomly
    const driverObj = DRIVERS[Math.floor(Math.random() * DRIVERS.length)];

    const newBooking = {
      bookingId: nextBookingId,
      invoiceNo: nextInvoiceNo,
      bookingTime: formatDateTime(now),
      date: formatDate(now),
      rawDate: now.toISOString(),
      senderName: formData.senderName,
      senderMobile: formData.senderMobile,
      senderLocation: formData.senderLocation,
      receiverName: formData.receiverName,
      receiverMobile: formData.receiverMobile,
      receiverLocation: formData.receiverLocation,
      parcelType: formData.parcelType,
      bags: bags,
      weight: weight,
      charges: charges,
      paymentMode: formData.paymentMode || 'Cash',
      paymentStatus: formData.paymentStatus || 'Unpaid',
      driverName: driverObj.name,
      vehicleNo: driverObj.vehicle,
      status: 'Booked',
      deliveryTime: null,
      bookedAtOffice: `${formData.senderLocation} Office`
    };

    bookings.push(newBooking);
    this.saveBookings(bookings);
    return newBooking;
  },

  // Update tracking status
  updateStatus(bookingId, newStatus, driverName, vehicleNo) {
    const bookings = this.getBookings();
    const idx = bookings.findIndex(b => b.bookingId === bookingId);
    if (idx === -1) return null;

    bookings[idx].status = newStatus;
    if (driverName) bookings[idx].driverName = driverName;
    if (vehicleNo) bookings[idx].vehicleNo = vehicleNo;

    if (newStatus === 'Delivered') {
      bookings[idx].deliveryTime = formatDateTime(new Date());
    } else if (newStatus === 'Cancelled') {
      bookings[idx].deliveryTime = null;
    } else {
      bookings[idx].deliveryTime = null;
    }

    this.saveBookings(bookings);
    return bookings[idx];
  },

  // Compute metrics for the admin page
  getAnalytics() {
    const bookings = this.getBookings();
    
    // Sort chronologically
    const sorted = [...bookings].sort((a, b) => new Date(a.rawDate) - new Date(b.rawDate));
    
    // Total numbers
    const totalBookings = bookings.length;
    const completedBookings = bookings.filter(b => b.status === 'Delivered').length;
    const pendingBookings = bookings.filter(b => ['Booked', 'In Transit', 'Out for Delivery'].includes(b.status)).length;
    
    let totalRevenue = 0;
    let totalWeight = 0;
    bookings.forEach(b => {
      if (b.status !== 'Cancelled') {
        totalRevenue += b.charges.grandTotal;
        totalWeight += b.weight;
      }
    });

    const averageWeight = totalBookings > 0 ? (totalWeight / totalBookings).toFixed(1) : 0;
    const activeRevenue = totalRevenue;

    // Build charts datasets:
    // Group by Date for the past 7 days (Weekly stats)
    // Group by Week or Month for the past 4 weeks (Monthly stats)
    
    const weeklyData = {};
    const monthlyData = {};

    // Get last 7 days keys
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = formatDate(d);
      last7Days.push(key);
      weeklyData[key] = { count: 0, revenue: 0 };
    }

    // Group bookings by date
    bookings.forEach(b => {
      // Weekly aggregation (only fits in last 7 days)
      if (weeklyData[b.date] !== undefined && b.status !== 'Cancelled') {
        weeklyData[b.date].count += 1;
        weeklyData[b.date].revenue += b.charges.grandTotal;
      }

      // Monthly aggregation (group by weeks in last 30 days)
      const bDate = new Date(b.rawDate);
      const diffTime = Math.abs(new Date('2026-06-19T12:00:00+05:30') - bDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      let weekLabel = 'Week 4 (Older)';
      if (diffDays <= 7) {
        weekLabel = 'Week 1 (Recent)';
      } else if (diffDays <= 14) {
        weekLabel = 'Week 2';
      } else if (diffDays <= 21) {
        weekLabel = 'Week 3';
      }
      
      if (!monthlyData[weekLabel]) {
        monthlyData[weekLabel] = { count: 0, revenue: 0 };
      }
      if (b.status !== 'Cancelled') {
        monthlyData[weekLabel].count += 1;
        monthlyData[weekLabel].revenue += b.charges.grandTotal;
      }
    });

    // Make sure all weeks are initialized
    ['Week 1 (Recent)', 'Week 2', 'Week 3', 'Week 4 (Older)'].forEach(w => {
      if (!monthlyData[w]) {
        monthlyData[w] = { count: 0, revenue: 0 };
      }
    });

    return {
      totalBookings,
      completedBookings,
      pendingBookings,
      totalRevenue,
      averageWeight,
      weekly: {
        labels: last7Days,
        counts: last7Days.map(day => weeklyData[day].count),
        revenues: last7Days.map(day => weeklyData[day].revenue)
      },
      monthly: {
        labels: ['Week 4 (Older)', 'Week 3', 'Week 2', 'Week 1 (Recent)'],
        counts: ['Week 4 (Older)', 'Week 3', 'Week 2', 'Week 1 (Recent)'].map(w => monthlyData[w].count),
        revenues: ['Week 4 (Older)', 'Week 3', 'Week 2', 'Week 1 (Recent)'].map(w => monthlyData[w].revenue)
      }
    };
  }
};
export default db;
