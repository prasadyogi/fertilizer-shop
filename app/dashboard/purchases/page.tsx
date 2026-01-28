'use client'

import { useEffect, useState } from 'react'
import { Plus, Trash2, Scan, Printer, Edit } from 'lucide-react'
import { format } from 'date-fns'
import BarcodeScanner from '@/components/BarcodeScanner'
import PrintReceipt from '@/components/PrintReceipt'

interface PurchaseOrder {
  id: string
  orderDate: string
  totalAmount: number
  paidAmount: number
  status: string
  notes?: string
  supplier: { id: string; name: string }
  items: {
    id: string
    quantity: number
    pricePerUnit: number
    totalPrice: number
    product: { id: string; name: string; unit: string }
  }[]
}

interface Product {
  id: string
  name: string
  unit: string
  barcode?: string
}

interface Supplier {
  id: string
  name: string
}

interface PurchaseItem {
  productId: string
  quantity: string
  pricePerUnit: string
}

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<PurchaseOrder[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [editingPurchase, setEditingPurchase] = useState<PurchaseOrder | null>(null)
  const [formData, setFormData] = useState({
    supplierId: '',
    paidAmount: '',
    notes: ''
  })
  const [items, setItems] = useState<PurchaseItem[]>([
    { productId: '', quantity: '', pricePerUnit: '' }
  ])
  const [showScanner, setShowScanner] = useState(false)
  const [scanningItemIndex, setScanningItemIndex] = useState<number | null>(null)
  const [printingPurchase, setPrintingPurchase] = useState<PurchaseOrder | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [purchasesRes, productsRes, suppliersRes] = await Promise.all([
        fetch('/api/purchases'),
        fetch('/api/products'),
        fetch('/api/suppliers')
      ])

      const purchasesData = await purchasesRes.json()
      const productsData = await productsRes.json()
      const suppliersData = await suppliersRes.json()

      // Only set data if it's an array
      if (Array.isArray(purchasesData)) setPurchases(purchasesData)
      if (Array.isArray(productsData)) setProducts(productsData)
      if (Array.isArray(suppliersData)) setSuppliers(suppliersData)
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const validItems = items.filter(
      item => item.productId && item.quantity && item.pricePerUnit
    )

    if (validItems.length === 0) {
      alert('Please add at least one product')
      return
    }

    try {
      const url = editingPurchase ? `/api/purchases/${editingPurchase.id}` : '/api/purchases'
      const method = editingPurchase ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          items: validItems
        })
      })

      if (response.ok) {
        await fetchData()
        resetForm()
        alert(editingPurchase ? 'Purchase order updated successfully!' : 'Purchase order created successfully!')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to save purchase order')
      }
    } catch (error) {
      console.error('Failed to save purchase:', error)
      alert('Failed to save purchase order')
    }
  }

  const resetForm = () => {
    setShowForm(false)
    setEditingPurchase(null)
    setFormData({ supplierId: '', paidAmount: '', notes: '' })
    setItems([{ productId: '', quantity: '', pricePerUnit: '' }])
  }

  const handleEdit = (purchase: PurchaseOrder) => {
    setEditingPurchase(purchase)
    setFormData({
      supplierId: purchase.supplier.id,
      paidAmount: purchase.paidAmount.toString(),
      notes: purchase.notes || ''
    })
    setItems(purchase.items.map(item => ({
      productId: item.product.id,
      quantity: item.quantity.toString(),
      pricePerUnit: item.pricePerUnit.toString()
    })))
    setShowForm(true)
  }

  const handleDeletePurchase = async (id: string) => {
    if (!confirm('Are you sure you want to delete this purchase order? Inventory and supplier dues will be updated.')) {
      return
    }

    try {
      const response = await fetch(`/api/purchases/${id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        await fetchData()
        alert('Purchase order deleted successfully!')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete purchase order')
      }
    } catch (error) {
      console.error('Failed to delete purchase:', error)
      alert('Failed to delete purchase order')
    }
  }

  const addItem = () => {
    setItems([...items, { productId: '', quantity: '', pricePerUnit: '' }])
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: keyof PurchaseItem, value: string) => {
    const newItems = [...items]
    newItems[index][field] = value
    setItems(newItems)
  }

  const handleScan = (barcode: string) => {
    const product = products.find(p => p.barcode === barcode)
    if (product && scanningItemIndex !== null) {
      updateItem(scanningItemIndex, 'productId', product.id)
      setShowScanner(false)
      setScanningItemIndex(null)
    } else {
      alert('Product not found with barcode: ' + barcode)
    }
  }

  const openScanner = (index: number) => {
    setScanningItemIndex(index)
    setShowScanner(true)
  }

  const totalAmount = items.reduce((sum, item) => {
    const qty = parseFloat(item.quantity) || 0
    const price = parseFloat(item.pricePerUnit) || 0
    return sum + (qty * price)
  }, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Purchase Orders</h1>
          <p className="text-gray-600 mt-1">Manage supplier purchases and restocking</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
        >
          <Plus size={20} />
          New Purchase
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">{editingPurchase ? 'Edit Purchase Order' : 'Create Purchase Order'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Supplier *
                </label>
                <select
                  required
                  value={formData.supplierId}
                  onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                >
                  <option value="">Select Supplier</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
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
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Products *
              </label>
              {items.map((item, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-2 mb-2">
                  <div className="md:col-span-4 flex gap-2">
                    <select
                      value={item.productId}
                      onChange={(e) => updateItem(index, 'productId', e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    >
                      <option value="">Select Product</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => openScanner(index)}
                      className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-1"
                      title="Scan Barcode"
                    >
                      <Scan size={18} />
                    </button>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Quantity"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                    className="md:col-span-3 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Price/Unit"
                    value={item.pricePerUnit}
                    onChange={(e) => updateItem(index, 'pricePerUnit', e.target.value)}
                    className="md:col-span-3 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="md:col-span-2 px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 flex items-center justify-center"
                    disabled={items.length === 1}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addItem}
                className="mt-2 text-green-600 hover:text-green-700 text-sm font-medium"
              >
                + Add Another Product
              </button>
            </div>

            <div className="text-lg font-semibold">
              Total Amount: ₹{totalAmount.toFixed(2)}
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
                Create Purchase Order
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
            <div className="text-lg text-gray-600">Loading purchases...</div>
          </div>
        ) : purchases.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-lg text-gray-500">No purchase orders yet</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Supplier</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Items</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Paid</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {purchases.map((purchase) => (
                  <tr key={purchase.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(purchase.orderDate), 'MMM dd, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {purchase.supplier.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {purchase.items.map((item) => (
                        <div key={item.id}>
                          {item.product.name} ({item.quantity} {item.product.unit})
                        </div>
                      ))}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ₹{purchase.totalAmount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                      ₹{purchase.paidAmount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                      ₹{(purchase.totalAmount - purchase.paidAmount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(purchase)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Edit Purchase"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDeletePurchase(purchase.id)}
                          className="text-red-600 hover:text-red-900"
                          title="Delete Purchase"
                        >
                          <Trash2 size={18} />
                        </button>
                        <button
                          onClick={() => setPrintingPurchase(purchase)}
                          className="text-green-600 hover:text-green-900"
                          title="Print Invoice"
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

      {showScanner && (
        <BarcodeScanner
          onScan={handleScan}
          onClose={() => {
            setShowScanner(false)
            setScanningItemIndex(null)
          }}
        />
      )}

      {printingPurchase && (
        <PrintReceipt
          type="purchase"
          data={printingPurchase}
          onClose={() => setPrintingPurchase(null)}
        />
      )}
    </div>
  )
}
