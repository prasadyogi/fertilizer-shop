import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const purchases = await prisma.purchaseOrder.findMany({
      orderBy: { orderDate: 'desc' },
      include: {
        supplier: true,
        items: {
          include: {
            product: true
          }
        }
      }
    })

    return NextResponse.json(purchases)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch purchases' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { supplierId, items, paidAmount, notes } = body

    const totalAmount = items.reduce((sum: number, item: any) => {
      return sum + (parseFloat(item.quantity) * parseFloat(item.pricePerUnit))
    }, 0)

    const paid = parseFloat(paidAmount) || 0

    const result = await prisma.$transaction(async (tx) => {
      // Create purchase order
      const purchaseOrder = await tx.purchaseOrder.create({
        data: {
          supplierId,
          totalAmount,
          paidAmount: paid,
          status: 'completed',
          notes
        }
      })

      // Create purchase items and update product quantities
      for (const item of items) {
        const totalPrice = parseFloat(item.quantity) * parseFloat(item.pricePerUnit)

        // Create purchase item
        await tx.purchaseOrderItem.create({
          data: {
            purchaseOrderId: purchaseOrder.id,
            productId: item.productId,
            quantity: parseFloat(item.quantity),
            pricePerUnit: parseFloat(item.pricePerUnit),
            totalPrice
          }
        })

        // Update product quantity
        await tx.product.update({
          where: { id: item.productId },
          data: {
            quantity: {
              increment: parseFloat(item.quantity)
            }
          }
        })

        // Create stock movement
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: parseFloat(item.quantity),
            type: 'purchase',
            reference: purchaseOrder.id,
            notes: `Purchase from supplier`
          }
        })
      }

      // Update supplier due
      if (paid < totalAmount) {
        await tx.supplier.update({
          where: { id: supplierId },
          data: {
            totalDue: {
              increment: totalAmount - paid
            }
          }
        })
      }

      return purchaseOrder
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('Purchase creation error:', error)
    return NextResponse.json({ error: 'Failed to create purchase' }, { status: 500 })
  }
}
