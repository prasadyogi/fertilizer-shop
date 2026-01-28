'use client'

import { useEffect, useState } from 'react'
import {
  Package,
  ShoppingCart,
  TruckIcon,
  Users,
  DollarSign,
  TrendingUp,
  AlertTriangle
} from 'lucide-react'

interface DashboardStats {
  totalProducts: number
  lowStockProducts: number
  totalCustomers: number
  totalSuppliers: number
  totalSales: number
  totalPurchases: number
  revenue: number
  expenses: number
  profit: number
  customerDues: number
  supplierDues: number
}

interface LowStockProduct {
  id: string
  name: string
  quantity: number
  minStock: number
  unit: string
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [lowStock, setLowStock] = useState<LowStockProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [statsRes, lowStockRes] = await Promise.all([
        fetch('/api/reports?type=dashboard'),
        fetch('/api/reports?type=low-stock')
      ])

      const statsData = await statsRes.json()
      const lowStockData = await lowStockRes.json()

      setStats(statsData)
      setLowStock(lowStockData)
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading dashboard...</div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-red-600">Failed to load dashboard data</div>
      </div>
    )
  }

  const statCards = [
    {
      title: 'Total Products',
      value: stats.totalProducts,
      icon: Package,
      color: 'bg-blue-500'
    },
    {
      title: 'Total Sales',
      value: stats.totalSales,
      icon: ShoppingCart,
      color: 'bg-green-500'
    },
    {
      title: 'Total Customers',
      value: stats.totalCustomers,
      icon: Users,
      color: 'bg-purple-500'
    },
    {
      title: 'Total Suppliers',
      value: stats.totalSuppliers,
      icon: TruckIcon,
      color: 'bg-orange-500'
    }
  ]

  const financialCards = [
    {
      title: 'Revenue',
      value: `₹${(stats.revenue || 0).toFixed(2)}`,
      icon: TrendingUp,
      color: 'bg-green-600'
    },
    {
      title: 'Expenses',
      value: `₹${(stats.expenses || 0).toFixed(2)}`,
      icon: DollarSign,
      color: 'bg-red-600'
    },
    {
      title: 'Profit',
      value: `₹${(stats.profit || 0).toFixed(2)}`,
      icon: DollarSign,
      color: (stats.profit || 0) >= 0 ? 'bg-green-700' : 'bg-red-700'
    },
    {
      title: 'Customer Dues',
      value: `₹${(stats.customerDues || 0).toFixed(2)}`,
      icon: DollarSign,
      color: 'bg-yellow-600'
    }
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Overview of your fertilizer shop</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.title}
              className="bg-white rounded-lg shadow p-6 flex items-center"
            >
              <div className={`${card.color} p-3 rounded-lg mr-4`}>
                <Icon className="text-white" size={24} />
              </div>
              <div>
                <p className="text-gray-600 text-sm">{card.title}</p>
                <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Financial Overview */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Financial Overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {financialCards.map((card) => {
            const Icon = card.icon
            return (
              <div
                key={card.title}
                className="bg-white rounded-lg shadow p-6"
              >
                <div className="flex items-center mb-2">
                  <div className={`${card.color} p-2 rounded-lg mr-3`}>
                    <Icon className="text-white" size={20} />
                  </div>
                  <p className="text-gray-600 text-sm">{card.title}</p>
                </div>
                <p className="text-xl font-bold text-gray-900">{card.value}</p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Low Stock Alert */}
      {lowStock.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="text-red-600" size={24} />
            <h2 className="text-xl font-semibold text-gray-900">
              Low Stock Alert ({lowStock.length})
            </h2>
          </div>
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Product Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Current Stock
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Min Stock
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {lowStock.map((product) => (
                    <tr key={product.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {product.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 font-semibold">
                        {product.quantity} {product.unit}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {product.minStock} {product.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
