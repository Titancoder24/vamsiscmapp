import React from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { PieChart, Pie, Cell } from "recharts";
import { FileText, UserPlus, AlertCircle, CheckCircle } from "lucide-react";

const barData = [
  { name: "01/24", accuracy: 90 },
  { name: "02/24", accuracy: 85 },
  { name: "03/24", accuracy: 95 },
  { name: "04/24", accuracy: 92 },
  { name: "05/24", accuracy: 93 },
  { name: "06/24", accuracy: 94 },
  { name: "07/24", accuracy: 95 },
];

const pieData = [
  { name: "GS1", value: 40, color: "#3B82F6" },
  { name: "GS2", value: 30, color: "#10B981" },
  { name: "Essay", value: 15, color: "#F59E0B" },
  { name: "GS3", value: 15, color: "#8B5CF6" },
];

const activities = [
  { icon: <FileText className="w-5 h-5 text-blue-500" />, text: "New model answer uploaded", subject: "GS1", time: "2 minutes ago" },
  { icon: <CheckCircle className="w-5 h-5 text-blue-500" />, text: "Manual review completed", subject: "Essay", time: "15 minutes ago" },
  { icon: <UserPlus className="w-5 h-5 text-blue-500" />, text: "New mentor added", subject: "GS2", time: "1 hour ago" },
  { icon: <AlertCircle className="w-5 h-5 text-blue-500" />, text: "System alert: Accuracy drop detected", subject: "GS3", time: "2 hours ago" },
];

export default function Dashboard() {
  return (
    <div className="p-6 space-y-6">
      {/* Top Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white shadow rounded-2xl p-4">
          <h3 className="text-gray-500 text-sm">Total Evaluations</h3>
          <p className="text-3xl font-bold">12,543</p>
          <p className="text-green-500 text-sm">+12.5%</p>
        </div>
        <div className="bg-white shadow rounded-2xl p-4">
          <h3 className="text-gray-500 text-sm">Registered Students</h3>
          <p className="text-3xl font-bold">3,842</p>
          <p className="text-green-500 text-sm">+8.2%</p>
        </div>
        <div className="bg-white shadow rounded-2xl p-4">
          <h3 className="text-gray-500 text-sm">Pending Reviews</h3>
          <p className="text-3xl font-bold">156</p>
          <p className="text-red-500 text-sm">-5.3%</p>
        </div>
        <div className="bg-white shadow rounded-2xl p-4">
          <h3 className="text-gray-500 text-sm">AI Success Rate</h3>
          <p className="text-3xl font-bold">94.8%</p>
          <p className="text-green-500 text-sm">+2.1%</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white shadow rounded-2xl p-4 lg:col-span-2">
          <h3 className="text-gray-800 font-semibold mb-4">AI Evaluation Performance</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={barData}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="accuracy" fill="#3B82F6" barSize={30} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white shadow rounded-2xl p-4">
          <h3 className="text-gray-800 font-semibold mb-4">Subject Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                outerRadius={80}
                innerRadius={50}
                paddingAngle={5}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-around mt-4">
            {pieData.map((d, i) => (
              <div key={i} className="text-sm">
                <span
                  className="inline-block w-3 h-3 rounded-full mr-2"
                  style={{ backgroundColor: d.color }}
                ></span>
                {d.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white shadow rounded-2xl p-4">
        <h3 className="text-gray-800 font-semibold mb-4">Recent Activity</h3>
        <ul className="space-y-4">
          {activities.map((activity, index) => (
            <li key={index} className="flex justify-between items-center border-b last:border-none pb-2">
              <div className="flex items-center space-x-3">
                {activity.icon}
                <div>
                  <p className="text-gray-700">{activity.text}</p>
                  <p className="text-gray-500 text-sm">{activity.subject}</p>
                </div>
              </div>
              <span className="text-gray-400 text-xs">{activity.time}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
