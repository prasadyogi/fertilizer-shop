import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')

    if (type === 'dashboard') {
      try {
      // Get dashboard statistics
      const [
        totalProducts,
        allProducts,
        totalCustomers,
        totalSuppliers,
        totalSales,
        totalPurchases,
        totalRevenue,
        totalExpenses,
        customersWithDue,
        suppliersWithDue
      ] = await Promise.all([
        prisma.product.count(),
        prisma.product.findMany({
          select: {
            quantity: true,
            minStock: true
          }
        }),
        prisma.customer.count(),
        prisma.supplier.count(),
        prisma.sale.count(),
        prisma.purchaseOrder.count(),
        prisma.sale.aggregate({
          _sum: {
            totalPrice: true
          }
        }),
        prisma.purchaseOrder.aggregate({
          _sum: {
            totalAmount: true
          }
        }),
        prisma.customer.aggregate({
          _sum: {
            totalDue: true
          }
        }),
        prisma.supplier.aggregate({
          _sum: {
            totalDue: true
          }
        })
      ])

      // Calculate low stock products in JavaScript
      const lowStockProducts = allProducts.filter(p => p.quantity <= p.minStock).length

      const revenue = totalRevenue._sum.totalPrice || 0
      const expenses = totalExpenses._sum.totalAmount || 0
      const profit = revenue - expenses

        return NextResponse.json({
          totalProducts,
          lowStockProducts,
          totalCustomers,
          totalSuppliers,
          totalSales,
          totalPurchases,
          revenue,
          expenses,
          profit,
          customerDues: customersWithDue._sum.totalDue || 0,
          supplierDues: suppliersWithDue._sum.totalDue || 0
        })
      } catch (dbError) {
        console.error('Dashboard stats database error:', dbError)
        // Return default values if database fails
        return NextResponse.json({
          totalProducts: 0,
          lowStockProducts: 0,
          totalCustomers: 0,
          totalSuppliers: 0,
          totalSales: 0,
          totalPurchases: 0,
          revenue: 0,
          expenses: 0,
          profit: 0,
          customerDues: 0,
          supplierDues: 0
        })
      }
    }

    if (type === 'low-stock') {
      try {
        const allProducts = await prisma.product.findMany({
          orderBy: {
            quantity: 'asc'
          }
        })

        // Filter low stock products in JavaScript
        const lowStockProducts = allProducts.filter(p => p.quantity <= p.minStock)

        return NextResponse.json(lowStockProducts)
      } catch (dbError) {
        console.error('Low stock database error:', dbError)
        // Return empty array if database fails
        return NextResponse.json([])
      }
    }

    return NextResponse.json({ error: 'Invalid report type' }, { status: 400 })
  } catch (error) {
    console.error('Report generation error:', error)
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 })
  }
}
