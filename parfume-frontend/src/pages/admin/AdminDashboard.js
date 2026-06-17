import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { 
  getAllUsers, 
  getRevenueAnalytics, 
  getFilteredRevenueAnalytics,
  getSalesLogs
} from "../../api/adminService";
import { productAPI } from "../../api/axiosConfig";

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [recentUsers, setRecentUsers] = useState([]);
  const [lifetimeRevenue, setLifetimeRevenue] = useState({ total_pendapatan: 0, total_transaksi: 0 });
  
  // Sales logs for the recent transaction list
  const [salesLogs, setSalesLogs] = useState([]);
  const [activeTab, setActiveTab] = useState("All");

  // States for dynamic analytics
  const [period, setPeriod] = useState("weekly");
  const [analyticsData, setAnalyticsData] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    barChartData: [],
    pieChartData: []
  });
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  const COLORS = [
    "#C25B36", // gold
    "#314D4F", // earthy
    "#22C55E", // green
    "#3B82F6", // blue
    "#A855F7", // purple
    "#F97316"  // orange
  ];

  const PASTEL_BGS = [
    "rgba(194, 91, 54, 0.1)",
    "rgba(49, 77, 79, 0.1)",
    "rgba(34, 197, 94, 0.1)",
    "rgba(59, 130, 246, 0.1)",
    "rgba(168, 85, 247, 0.1)",
    "rgba(249, 115, 22, 0.1)"
  ];

  // Fetch initial/lifetime data on mount
  useEffect(() => {
    const fetchLifetimeData = async () => {
      setLoading(true);
      
      // Fetch users
      getAllUsers()
        .then(users => {
          setTotalUsers(users.length || 0);
          // Sort descending by ID/created_at to get newest
          const sorted = [...users].reverse();
          setRecentUsers(sorted.slice(0, 3));
        })
        .catch(err => console.error("Error fetching users:", err));
        
      // Fetch products
      productAPI.get("/products")
        .then(res => setProducts(res.data || []))
        .catch(err => console.error("Error fetching products:", err));
        
      // Fetch lifetime revenue
      getRevenueAnalytics()
        .then(rev => setLifetimeRevenue(rev || { total_pendapatan: 0, total_transaksi: 0 }))
        .catch(err => console.error("Error fetching lifetime revenue:", err));

      // Fetch sales logs
      getSalesLogs()
        .then(logs => setSalesLogs(logs || []))
        .catch(err => console.error("Error fetching sales logs:", err))
        .finally(() => setLoading(false));
    };

    fetchLifetimeData();
  }, []);

  // Fetch period-specific analytics when period changes
  useEffect(() => {
    const fetchPeriodAnalytics = async () => {
      setAnalyticsLoading(true);
      try {
        const data = await getFilteredRevenueAnalytics(period);
        setAnalyticsData(data || {
          totalRevenue: 0,
          totalOrders: 0,
          barChartData: [],
          pieChartData: []
        });
      } catch (err) {
        console.error("Error fetching period analytics:", err);
      } finally {
        setAnalyticsLoading(false);
      }
    };

    fetchPeriodAnalytics();
  }, [period]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: '#162425',
          color: '#fff',
          padding: '0.75rem 1rem',
          borderRadius: '8px',
          fontSize: '0.85rem',
          boxShadow: '0 8px 25px rgba(0,0,0,0.2)',
          border: 'none'
        }}>
          <p style={{ margin: 0, fontWeight: 600 }}>{label}</p>
          <p style={{ margin: '4px 0 0', color: '#C25B36' }}>
            Rp {Number(payload[0].value).toLocaleString("id-ID")}
          </p>
        </div>
      );
    }
    return null;
  };

  const PieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          background: '#162425',
          color: '#fff',
          padding: '0.75rem 1rem',
          borderRadius: '8px',
          fontSize: '0.85rem',
          boxShadow: '0 8px 25px rgba(0,0,0,0.2)',
          border: 'none'
        }}>
          <p style={{ margin: 0, fontWeight: 600 }}>{data.name}</p>
          <p style={{ margin: '4px 0 0', color: '#C25B36', fontWeight: 500 }}>
            Terjual: {data.value} botol
          </p>
        </div>
      );
    }
    return null;
  };

  const getPeriodText = () => {
    if (period === 'weekly') return '7 Hari Terakhir';
    if (period === 'monthly') return '30 Hari Terakhir';
    return 'Tahun Ini';
  };

  // Filter sales logs for the tab
  const filteredLogs = salesLogs.filter(log => {
    if (activeTab === "All") return true;
    const status = (log.status || "").toLowerCase();
    if (activeTab === "Success") return status === "success";
    if (activeTab === "Pending") return status === "pending" || status === "challenge";
    if (activeTab === "Failed") return status === "failed" || status === "cancel" || status === "deny" || status === "expire";
    return true;
  }).slice(0, 4); // Show top 4 orders

  // Get initial character for avatar
  const getInitials = (name) => {
    if (!name) return "?";
    return name.charAt(0).toUpperCase();
  };

  // Helper to get status class for layout styling
  const getStatusClass = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "success") return "success";
    if (s === "pending" || s === "challenge") return "pending";
    return "failed";
  };

  // Helper for currency formatting
  const formatIDR = (num) => {
    return `Rp ${Number(num || 0).toLocaleString("id-ID")}`;
  };

  // Format Date for table
  const formatDateShort = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}`;
  };

  const formatDateLong = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const options = { day: 'numeric', month: 'short', year: 'numeric' };
    return date.toLocaleDateString('id-ID', options);
  };

  return (
    <div className="eduka-dashboard">
      {/* GREETING SECTION */}
      <div className="admin-welcome">
        <h1>Welcome back, Admin 👋</h1>
        <p>Overview dan laporan aktivitas toko parfum HMNS Anda hari ini.</p>
      </div>

      {/* STAT CARDS - GRADIENT STYLES */}
      <div className="dashboard-stats-gradient">
        <div className="stat-card-gradient card-products">
          <div className="card-gradient-content">
            <h4>Total Products</h4>
            <h2>{loading ? "..." : products.length}</h2>
            <p className="card-gradient-sub">Produk parfum terdaftar</p>
          </div>
          <div className="card-gradient-icon">📦</div>
        </div>

        <div className="stat-card-gradient card-users">
          <div className="card-gradient-content">
            <h4>Total Users</h4>
            <h2>{loading ? "..." : totalUsers}</h2>
            <p className="card-gradient-sub">Customer & Admin aktif</p>
          </div>
          <div className="card-gradient-icon">👥</div>
        </div>

        <div className="stat-card-gradient card-orders">
          <div className="card-gradient-content">
            <h4>Total Orders</h4>
            <h2>{loading ? "..." : (lifetimeRevenue.total_transaksi || 0)}</h2>
            <p className="card-gradient-sub">Transaksi Sukses (Lifetime)</p>
          </div>
          <div className="card-gradient-icon">🛒</div>
        </div>

        <div className="stat-card-gradient card-revenue">
          <div className="card-gradient-content">
            <h4>Total Revenue</h4>
            <h2>{loading ? "..." : formatIDR(lifetimeRevenue.total_pendapatan)}</h2>
            <p className="card-gradient-sub">Pendapatan Bersih (Lifetime)</p>
          </div>
          <div className="card-gradient-icon">💰</div>
        </div>
      </div>

      {/* MAIN TWO COLUMN GRID (EDUKA LAYOUT) */}
      <div className="eduka-grid">
        
        {/* LEFT COLUMN: LIST TRANSAKSI & USER BARU */}
        <div className="eduka-grid-left">
          
          {/* TRANSAKSI TERBARU (TABBED) */}
          <div className="eduka-card-light mb-4">
            <div className="eduka-card-header">
              <h3>Transaksi Terbaru</h3>
              <div className="eduka-tabs">
                <button 
                  className={activeTab === "All" ? "active" : ""} 
                  onClick={() => setActiveTab("All")}
                >
                  Semua
                </button>
                <button 
                  className={activeTab === "Success" ? "active" : ""} 
                  onClick={() => setActiveTab("Success")}
                >
                  Sukses
                </button>
                <button 
                  className={activeTab === "Pending" ? "active" : ""} 
                  onClick={() => setActiveTab("Pending")}
                >
                  Pending
                </button>
                <button 
                  className={activeTab === "Failed" ? "active" : ""} 
                  onClick={() => setActiveTab("Failed")}
                >
                  Gagal
                </button>
              </div>
            </div>

            <div className="eduka-list-container">
              {loading ? (
                <div className="admin-loading">Loading transactions...</div>
              ) : filteredLogs.length === 0 ? (
                <div className="no-data-msg">Tidak ada transaksi dalam kategori ini.</div>
              ) : (
                filteredLogs.map((log, index) => (
                  <div key={log.id || index} className="eduka-list-item">
                    <div className="item-avatar-group">
                      <div 
                        className="item-avatar" 
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      >
                        {getInitials(log.customer_name)}
                      </div>
                      <div className="item-details">
                        <strong>{log.customer_name || "Guest Customer"}</strong>
                        <span>ID: #{log.id}</span>
                      </div>
                    </div>
                    <div className="item-subdetails text-muted">
                      {formatDateShort(log.created_at)}
                    </div>
                    <div className="item-price">
                      <strong>{formatIDR(log.total_harga)}</strong>
                    </div>
                    <div className="item-status">
                      <span className={`status-badge-pill ${getStatusClass(log.status)}`}>
                        {log.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* USER BARU BERGABUNG */}
          <div className="eduka-card-light">
            <div className="eduka-card-header">
              <h3>User Baru Terdaftar</h3>
            </div>
            
            <div className="eduka-profile-list">
              {loading ? (
                <div className="admin-loading">Loading users...</div>
              ) : recentUsers.length === 0 ? (
                <div className="no-data-msg">Belum ada user terdaftar.</div>
              ) : (
                recentUsers.map((user, index) => (
                  <div key={user.id || index} className="eduka-profile-item">
                    <div className="profile-avatar-group">
                      <div 
                        className="profile-avatar" 
                        style={{ 
                          backgroundColor: PASTEL_BGS[index % PASTEL_BGS.length],
                          color: COLORS[index % COLORS.length]
                        }}
                      >
                        {getInitials(user.nama)}
                      </div>
                      <div className="profile-info">
                        <strong>{user.nama}</strong>
                        <span>{user.email}</span>
                      </div>
                    </div>
                    <div className="profile-meta">
                      <span className="profile-badge-role">{user.role}</span>
                      <span className="profile-date">{formatDateLong(user.created_at)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: CHARTS SECTION */}
        <div className="eduka-grid-right">
          
          {/* TREN PENDAPATAN (BAR CHART) */}
          <div className="eduka-chart-card-light mb-4">
            <div className="chart-header-controls">
              <div className="chart-title-sub">
                <h3>Tren Pendapatan</h3>
                <span className="period-total">
                  Total: {formatIDR(analyticsData.totalRevenue)}
                </span>
              </div>
              <div className="chart-dropdown">
                <span>Tampilkan: </span>
                <select value={period} onChange={(e) => setPeriod(e.target.value)}>
                  <option value="weekly">Mingguan</option>
                  <option value="monthly">Bulanan</option>
                  <option value="yearly">Tahunan</option>
                </select>
              </div>
            </div>

            {analyticsLoading ? (
              <div className="admin-loading">Loading chart data...</div>
            ) : analyticsData.barChartData.length === 0 ? (
              <p className="no-data-msg">Belum ada data penjualan pada periode ini.</p>
            ) : (
              <div className="chart-wrapper" style={{ marginTop: '1.5rem' }}>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={analyticsData.barChartData}>
                    <XAxis 
                      dataKey="label" 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#6B7280', fontSize: 11 }}
                    />
                    <YAxis 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#6B7280', fontSize: 11 }}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(22, 36, 37, 0.03)' }} />
                    <Bar
                      dataKey="sales"
                      fill="#C25B36"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* PARFUM TERLARIS (DONUT CHART WITH RIGHT LEGEND) */}
          <div className="eduka-chart-card-light">
            <div className="chart-header-controls">
              <div className="chart-title-sub">
                <h3>Parfum Terlaris</h3>
                <span className="period-total">
                  Top 5 - {getPeriodText()}
                </span>
              </div>
            </div>

            {analyticsLoading ? (
              <div className="admin-loading">Loading chart data...</div>
            ) : (
              <div className="donut-chart-container">
                <div className="donut-chart-visual">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={analyticsData.pieChartData.length > 0 ? analyticsData.pieChartData : [{ name: "Belum Ada Data", value: 1 }]}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {(analyticsData.pieChartData.length > 0 ? analyticsData.pieChartData : [{ name: "Belum Ada Data", value: 1 }]).map((entry, index) => (
                          <Cell
                            key={index}
                            fill={analyticsData.pieChartData.length > 0 ? COLORS[index % COLORS.length] : "#E5E7EB"}
                          />
                        ))}
                      </Pie>
                      {analyticsData.pieChartData.length > 0 && <Tooltip content={<PieTooltip />} />}
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="donut-chart-legend">
                  {analyticsData.pieChartData.length > 0 ? (
                    analyticsData.pieChartData.map((entry, index) => (
                      <div key={index} className="legend-item">
                        <span 
                          className="legend-color-dot" 
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        ></span>
                        <div className="legend-info">
                          <span className="legend-name">{entry.name}</span>
                          <span className="legend-value">{entry.value} botol</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="legend-item">
                      <span className="legend-color-dot" style={{ backgroundColor: "#E5E7EB" }}></span>
                      <div className="legend-info">
                        <span className="legend-name">Belum Ada Data</span>
                        <span className="legend-value">0 botol</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};

export default AdminDashboard;