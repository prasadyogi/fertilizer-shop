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

    const payments = await prisma.payment.findMany({
      orderBy: { paymentDate: 'desc' },
      include: {
        customer: true,
        supplier: true
      }
    })

    return NextResponse.json(payments)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch payments' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { amount, paymentType, customerId, supplierId, notes } = body

    const result = await prisma.$transaction(async (tx) => {
      // Create payment
      const payment = await tx.payment.create({
        data: {
          amount: parseFloat(amount),
          paymentType,
          customerId: customerId || null,
          supplierId: supplierId || null,
          notes
        }
      })

      // Update customer/supplier due
      if (paymentType === 'received' && customerId) {
        await tx.customer.update({
          where: { id: customerId },
          data: {
            totalDue: {
              decrement: parseFloat(amount)
            }
          }
        })
      } else if (paymentType === 'paid' && supplierId) {
        await tx.supplier.update({
          where: { id: supplierId },
          data: {
            totalDue: {
              decrement: parseFloat(amount)
            }
          }
        })
      }

      return payment
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('Payment creation error:', error)
    return NextResponse.json({ error: 'Failed to create payment' }, { status: 500 })
  }
}
