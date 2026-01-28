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

    const sales = await prisma.sale.findMany({
      orderBy: { saleDate: 'desc' },
      include: {
        product: true,
        customer: true
      }
    })

    return NextResponse.json(sales)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch sales' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { customerId, productId, quantity, pricePerUnit, paidAmount, notes } = body

    const totalPrice = parseFloat(quantity) * parseFloat(pricePerUnit)
    const paid = parseFloat(paidAmount) || 0

    const result = await prisma.$transaction(async (tx) => {
      // Create sale
      const sale = await tx.sale.create({
        data: {
          customerId: customerId || null,
          productId,
          quantity: parseFloat(quantity),
          pricePerUnit: parseFloat(pricePerUnit),
          totalPrice,
          paidAmount: paid,
          notes
        }
      })

      // Update product quantity
      await tx.product.update({
        where: { id: productId },
        data: {
          quantity: {
            decrement: parseFloat(quantity)
          }
        }
      })

      // Create stock movement
      await tx.stockMovement.create({
        data: {
          productId,
          quantity: -parseFloat(quantity),
          type: 'sale',
          reference: sale.id,
          notes: `Sale to ${customerId ? 'customer' : 'walk-in'}`
        }
      })

      // Update customer due if applicable
      if (customerId && paid < totalPrice) {
        await tx.customer.update({
          where: { id: customerId },
          data: {
            totalDue: {
              increment: totalPrice - paid
            }
          }
        })
      }

      return sale
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('Sale creation error:', error)
    return NextResponse.json({ error: 'Failed to create sale' }, { status: 500 })
  }
}
