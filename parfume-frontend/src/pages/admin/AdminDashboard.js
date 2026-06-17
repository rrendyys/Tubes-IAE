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
  Cell,
  Legend
} from "recharts";

const AdminDashboard = () => {
  const [totalUsers, setTotalUsers] = useState(0);
  const [products, setProducts] = useState([]);

  // Revenue Bulanan (Dummy)
  const salesData = [
    { month: "Jan", sales: 1200000 },
    { month: "Feb", sales: 1800000 },
    { month: "Mar", sales: 1500000 },
    { month: "Apr", sales: 2500000 },
    { month: "Mei", sales: 2100000 },
    { month: "Jun", sales: 3200000 },
  ];

  // Produk Terlaris (Dummy)
  const bestSellerData = [
    { name: "Farhampton", value: 40 },
    { name: "Alpha", value: 25 },
    { name: "Orgsm", value: 15 },
    { name: "EOS", value: 20 },
  ];

  const COLORS = [
    "#22C55E",
    "#3B82F6",
    "#F59E0B",
    "#EF4444"
  ];

useEffect(() => {
  const token = localStorage.getItem("token");

  fetch("http://localhost:5001/users", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
    .then((res) => res.json())
    .then((data) => {
      console.log(data);
      setTotalUsers(data.length);
    })
    .catch((err) => console.log(err));
}, []);

  useEffect(() => {
    fetch("http://localhost:5002/products")
      .then((res) => res.json())
      .then((data) => {
        setProducts(data);
      })
      .catch((err) => console.log(err));
  }, []);

  return (
    <div>

      {/* STAT CARDS */}
      <div className="dashboard-stats">

        <div className="stat-card">
          <h4>Total Products</h4>
          <h2>{products.length}</h2>
        </div>

        <div className="stat-card">
          <h4>Total Users</h4>
          <h2>{totalUsers}</h2>
        </div>

        <div className="stat-card">
          <h4>Total Orders</h4>
          <h2>0</h2>
        </div>

        <div className="stat-card">
          <h4>Total Revenue</h4>
          <h2>Rp 0</h2>
        </div>

      </div>

      {/* CHART ROW */}
      <div className="dashboard-row">

        {/* BAR CHART */}
        <div className="dashboard-chart-card">

          <h3>Sales Overview</h3>

          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={salesData}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar
                dataKey="sales"
                fill="#22C55E"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>

        </div>

        {/* PIE CHART */}
        <div className="dashboard-pie-card">

          <h3>Best Seller Products</h3>

          <ResponsiveContainer width="100%" height={350}>
            <PieChart>

              <Pie
                data={bestSellerData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="45%"
                outerRadius={90}
                label
              >
                {bestSellerData.map((entry, index) => (
                  <Cell
                    key={index}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>

              <Legend
                verticalAlign="bottom"
                align="center"
              />

            </PieChart>
          </ResponsiveContainer>

        </div>

      </div>

    </div>
  );
};

export default AdminDashboard;