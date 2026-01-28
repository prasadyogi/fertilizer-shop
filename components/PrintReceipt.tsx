'use client'

import { useEffect, useState, useRef } from 'react'
import { X, Printer } from 'lucide-react'
import { format } from 'date-fns'

interface CompanySettings {
  companyName: string
  address: string
  phone: string
  email: string
  gstNumber: string
  logo: string
}

interface PrintReceiptProps {
  type: 'sale' | 'purchase'
  data: any
  onClose: () => void
}

export default function PrintReceipt({ type, data, onClose }: PrintReceiptProps) {
  const [settings, setSettings] = useState<CompanySettings | null>(null)
  const printRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings')
      const data = await response.json()
      setSettings(data)
    } catch (error) {
      console.error('Failed to fetch settings:', error)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (!data) return null

  const isSale = type === 'sale'
  const title = isSale ? 'SALES RECEIPT' : 'PURCHASE INVOICE'
  const partyLabel = isSale ? 'Customer' : 'Supplier'
  const partyName = isSale
    ? (data.customer?.name || 'Walk-in Customer')
    : (data.supplier?.name || 'N/A')

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-auto">
        {/* Header Buttons - Hidden in print */}
        <div className="flex justify-between items-center p-4 border-b print:hidden">
          <h2 className="text-xl font-semibold text-gray-900">Print {title}</h2>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
            >
              <Printer size={18} />
              Print
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Printable Content */}
        <div ref={printRef} className="p-8">
          {/* Company Header */}
          <div className="text-center mb-6 border-b-2 border-gray-300 pb-4">
            {settings?.logo && (
              <img
                src={settings.logo}
                alt="Company Logo"
                className="h-16 mx-auto mb-2"
              />
            )}
            <h1 className="text-2xl font-bold text-gray-900">
              {settings?.companyName || 'Company Name'}
            </h1>
            {settings?.address && (
              <p className="text-sm text-gray-600">{settings.address}</p>
            )}
            <div className="flex justify-center gap-4 text-sm text-gray-600">
              {settings?.phone && <span>Phone: {settings.phone}</span>}
              {settings?.email && <span>Email: {settings.email}</span>}
            </div>
            {settings?.gstNumber && (
              <p className="text-sm text-gray-600">GST: {settings.gstNumber}</p>
            )}
          </div>

          {/* Receipt Title */}
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            <p className="text-sm text-gray-600">
              Date: {format(new Date(isSale ? data.saleDate : data.orderDate), 'dd MMM yyyy, hh:mm a')}
            </p>
            <p className="text-sm text-gray-600">
              Receipt #{(data.id || '').slice(-8).toUpperCase()}
            </p>
          </div>

          {/* Party Information */}
          <div className="mb-6 border border-gray-300 rounded p-4">
            <h3 className="font-semibold text-gray-900 mb-2">{partyLabel} Details:</h3>
            <p className="text-gray-700">{partyName}</p>
          </div>

          {/* Items Table */}
          <table className="w-full mb-6 border-collapse">
            <thead>
              <tr className="border-b-2 border-gray-300">
                <th className="text-left py-2 px-2">#</th>
                <th className="text-left py-2 px-2">Item</th>
                <th className="text-right py-2 px-2">Qty</th>
                <th className="text-right py-2 px-2">Price</th>
                <th className="text-right py-2 px-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {isSale ? (
                <tr className="border-b border-gray-200">
                  <td className="py-2 px-2">1</td>
                  <td className="py-2 px-2">{data.product?.name}</td>
                  <td className="text-right py-2 px-2">
                    {data.quantity} {data.product?.unit}
                  </td>
                  <td className="text-right py-2 px-2">
                    ₹{data.pricePerUnit?.toFixed(2)}
                  </td>
                  <td className="text-right py-2 px-2">
                    ₹{data.totalPrice?.toFixed(2)}
                  </td>
                </tr>
              ) : (
                data.items?.map((item: any, index: number) => (
                  <tr key={item.id} className="border-b border-gray-200">
                    <td className="py-2 px-2">{index + 1}</td>
                    <td className="py-2 px-2">{item.product?.name}</td>
                    <td className="text-right py-2 px-2">
                      {item.quantity} {item.product?.unit}
                    </td>
                    <td className="text-right py-2 px-2">
                      ₹{item.pricePerUnit?.toFixed(2)}
                    </td>
                    <td className="text-right py-2 px-2">
                      ₹{item.totalPrice?.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end mb-6">
            <div className="w-64">
              <div className="flex justify-between py-2 border-b border-gray-200">
                <span className="font-semibold">Subtotal:</span>
                <span>₹{(isSale ? data.totalPrice : data.totalAmount)?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-200">
                <span className="font-semibold">Paid:</span>
                <span className="text-green-600">₹{data.paidAmount?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-2 border-b-2 border-gray-300">
                <span className="font-semibold">Balance Due:</span>
                <span className="text-red-600 font-bold">
                  ₹{((isSale ? data.totalPrice : data.totalAmount) - data.paidAmount)?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between py-2 text-lg font-bold">
                <span>Total:</span>
                <span>₹{(isSale ? data.totalPrice : data.totalAmount)?.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {data.notes && (
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 mb-2">Notes:</h3>
              <p className="text-gray-700">{data.notes}</p>
            </div>
          )}

          {/* Footer */}
          <div className="border-t-2 border-gray-300 pt-4 mt-8 text-center text-sm text-gray-600">
            <p>Thank you for your business!</p>
            <p className="mt-2">This is a computer-generated document and does not require a signature.</p>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print\\:hidden {
            display: none !important;
          }
          ${printRef.current ? `
            #__next,
            #__next > div,
            .fixed,
            ${printRef.current.parentElement?.className} {
              visibility: visible !important;
              position: static !important;
              left: 0 !important;
              top: 0 !important;
            }
          ` : ''}
          .bg-black {
            background: white !important;
          }
          .rounded-lg,
          .shadow-xl {
            box-shadow: none !important;
            border-radius: 0 !important;
          }
        }
      `}</style>
    </div>
  )
}
