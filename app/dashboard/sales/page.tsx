'use client'

import { useEffect, useState } from 'react'
import { Plus, Barcode, Printer, Edit, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import BarcodeScanner from '@/components/BarcodeScanner'
import PrintReceipt from '@/components/PrintReceipt'

interface Sale {
  id: string
  quantity: number
  pricePerUnit: number
  totalPrice: number
  paidAmount: number
  saleDate: string
  notes?: string
  product: { id: string; name: string; unit: string }
  customer?: { id: string; name: string }
}

interface Product {
  id: string
  name: string
  unit: string
  pricePerUnit: number
  quantity: number
}

interface Customer {
  id: string
  name: string
}

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false)
  const [printingSale, setPrintingSale] = useState<Sale | null>(null)
  const [editingSale, setEditingSale] = useState<Sale | null>(null)
  const [formData, setFormData] = useState({
    customerId: '',
    productId: '',
    quantity: '',
    pricePerUnit: '',
    paidAmount: '',
    notes: ''
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [salesRes, productsRes, customersRes] = await Promise.all([
        fetch('/api/sales'),
        fetch('/api/products'),
        fetch('/api/customers')
      ])
      const salesData = await salesRes.json()
      const productsData = await productsRes.json()
      const customersData = await customersRes.json()

      // Only set data if it's an array
      if (Array.isArray(salesData)) {
        setSales(salesData)
      }
      if (Array.isArray(productsData)) {
        setProducts(productsData)
      }
      if (Array.isArray(customersData)) {
        setCustomers(customersData)
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const url = editingSale ? `/api/sales/${editingSale.id}` : '/api/sales'
      const method = editingSale ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        await fetchData()
        resetForm()
        alert(editingSale ? 'Sale updated successfully!' : 'Sale recorded successfully!')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to save sale')
      }
    } catch (error) {
      console.error('Failed to save sale:', error)
      alert('Failed to save sale')
    }
  }

  const resetForm = () => {
    setShowForm(false)
    setEditingSale(null)
    setFormData({
      customerId: '',
      productId: '',
      quantity: '',
      pricePerUnit: '',
      paidAmount: '',
      notes: ''
    })
  }

  const handleEdit = (sale: Sale) => {
    setEditingSale(sale)
    setFormData({
      customerId: sale.customer?.id || '',
      productId: sale.product.id,
      quantity: sale.quantity.toString(),
      pricePerUnit: sale.pricePerUnit.toString(),
      paidAmount: sale.paidAmount.toString(),
      notes: sale.notes || ''
    })
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this sale? Inventory and customer dues will be updated.')) {
      return
    }

    try {
      const response = await fetch(`/api/sales/${id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        await fetchData()
        alert('Sale deleted successfully!')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete sale')
      }
    } catch (error) {
      console.error('Failed to delete sale:', error)
      alert('Failed to delete sale')
    }
  }

  const handleProductChange = (productId: string) => {
    const product = products.find(p => p.id === productId)
    setFormData({
      ...formData,
      productId,
      pricePerUnit: product?.pricePerUnit.toString() || ''
    })
  }

  const handleBarcodeScan = async (barcode: string) => {
    try {
      const response = await fetch(`/api/products?barcode=${encodeURIComponent(barcode)}`)

      if (response.ok) {
        const product = await response.json()
        setFormData({
          ...formData,
          productId: product.id,
          pricePerUnit: product.pricePerUnit.toString()
        })
        setShowForm(true)
        alert(`Product found: ${product.name}`)
      } else {
        alert('Product not found with this barcode')
      }
    } catch (error) {
      console.error('Failed to search product by barcode:', error)
      alert('Failed to search product')
    }
  }

  const totalPrice = formData.quantity && formData.pricePerUnit
    ? (parseFloat(formData.quantity) * parseFloat(formData.pricePerUnit)).toFixed(2)
    : '0.00'

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Sales</h1>
          <p className="text-gray-600 mt-1">Record and manage sales transactions</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowBarcodeScanner(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            <Barcode size={20} />
            Scan Barcode
          </button>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
          >
            <Plus size={20} />
            New Sale
          </button>
        </div>
      </div>

      {showBarcodeScanner && (
        <BarcodeScanner
          onScan={handleBarcodeScan}
          onClose={() => setShowBarcodeScanner(false)}
        />
      )}

      {showForm && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">{editingSale ? 'Edit Sale' : 'Record New Sale'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Customer (Optional)
                </label>
                <select
                  value={formData.customerId}
                  onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product *
                </label>
                <select
                  required
                  value={formData.productId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                >
                  <option value="">Select Product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} (Stock: {product.quantity} {product.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity *
                </label>
                <input
                  type="number"
                  required
                  step="0.01"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price per Unit *
                </label>
                <input
                  type="number"
                  required
                  step="0.01"
                  value={formData.pricePerUnit}
                  onChange={(e) => setFormData({ ...formData, pricePerUnit: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Total Price
                </label>
                <input
                  type="text"
                  disabled
                  value={`₹${totalPrice}`}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount Paid
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.paidAmount}
                  onChange={(e) => setFormData({ ...formData, paidAmount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
                Record Sale
              </button>
              <button type="button" onClick={resetForm} className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-lg text-gray-600">Loading sales...</div>
          </div>
        ) : sales.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-lg text-gray-500">No sales yet. Record your first sale!</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Paid</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sales.map((sale) => (
                  <tr key={sale.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(sale.saleDate), 'MMM dd, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {sale.product.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {sale.customer?.name || 'Walk-in'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {sale.quantity} {sale.product.unit}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ₹{sale.totalPrice.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                      ₹{sale.paidAmount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                      ₹{(sale.totalPrice - sale.paidAmount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(sale)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Edit Sale"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(sale.id)}
                          className="text-red-600 hover:text-red-900"
                          title="Delete Sale"
                        >
                          <Trash2 size={18} />
                        </button>
                        <button
                          onClick={() => setPrintingSale(sale)}
                          className="text-green-600 hover:text-green-900"
                          title="Print Receipt"
                        >
                          <Printer size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {printingSale && (
        <PrintReceipt
          type="sale"
          data={printingSale}
          onClose={() => setPrintingSale(null)}
        />
      )}
    </div>
  )
}
