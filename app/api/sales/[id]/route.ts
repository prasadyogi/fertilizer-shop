import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { customerId, productId, quantity, pricePerUnit, paidAmount, notes } = body
    const { id } = await params

    // Get the old sale data
    const oldSale = await prisma.sale.findUnique({
      where: { id }
    })

    if (!oldSale) {
      return NextResponse.json({ error: 'Sale not found' }, { status: 404 })
    }

    const newTotalPrice = parseFloat(quantity) * parseFloat(pricePerUnit)
    const newPaid = parseFloat(paidAmount) || 0
    const oldTotalPrice = oldSale.totalPrice
    const oldPaid = oldSale.paidAmount

    const result = await prisma.$transaction(async (tx) => {
      // Update sale
      const sale = await tx.sale.update({
        where: { id },
        data: {
          customerId: customerId || null,
          productId,
          quantity: parseFloat(quantity),
          pricePerUnit: parseFloat(pricePerUnit),
          totalPrice: newTotalPrice,
          paidAmount: newPaid,
          notes
        }
      })

      // If product changed or quantity changed, update inventory
      const quantityDiff = parseFloat(quantity) - oldSale.quantity
      const productChanged = productId !== oldSale.productId

      if (productChanged) {
        // Restore old product quantity
        await tx.product.update({
          where: { id: oldSale.productId },
          data: { quantity: { increment: oldSale.quantity } }
        })

        // Deduct from new product
        await tx.product.update({
          where: { id: productId },
          data: { quantity: { decrement: parseFloat(quantity) } }
        })

        // Create stock movements
        await tx.stockMovement.create({
          data: {
            productId: oldSale.productId,
            quantity: oldSale.quantity,
            type: 'adjustment',
            reference: id,
            notes: 'Sale updated - product changed'
          }
        })

        await tx.stockMovement.create({
          data: {
            productId,
            quantity: -parseFloat(quantity),
            type: 'sale',
            reference: id,
            notes: 'Sale updated - new product'
          }
        })
      } else if (quantityDiff !== 0) {
        // Same product, different quantity
        await tx.product.update({
          where: { id: productId },
          data: { quantity: { decrement: quantityDiff } }
        })

        await tx.stockMovement.create({
          data: {
            productId,
            quantity: -quantityDiff,
            type: 'adjustment',
            reference: id,
            notes: 'Sale quantity updated'
          }
        })
      }

      // Update customer dues
      const customerChanged = customerId !== oldSale.customerId

      if (customerChanged) {
        // Restore old customer due
        if (oldSale.customerId) {
          const oldDue = oldTotalPrice - oldPaid
          await tx.customer.update({
            where: { id: oldSale.customerId },
            data: { totalDue: { decrement: oldDue } }
          })
        }

        // Add new customer due
        if (customerId) {
          const newDue = newTotalPrice - newPaid
          await tx.customer.update({
            where: { id: customerId },
            data: { totalDue: { increment: newDue } }
          })
        }
      } else if (customerId) {
        // Same customer, update due difference
        const oldDue = oldTotalPrice - oldPaid
        const newDue = newTotalPrice - newPaid
        const dueDiff = newDue - oldDue

        if (dueDiff !== 0) {
          await tx.customer.update({
            where: { id: customerId },
            data: { totalDue: { increment: dueDiff } }
          })
        }
      }

      return sale
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Sale update error:', error)
    return NextResponse.json({ error: 'Failed to update sale' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Get the sale data before deleting
    const sale = await prisma.sale.findUnique({
      where: { id }
    })

    if (!sale) {
      return NextResponse.json({ error: 'Sale not found' }, { status: 404 })
    }

    await prisma.$transaction(async (tx) => {
      // Restore product quantity
      await tx.product.update({
        where: { id: sale.productId },
        data: {
          quantity: {
            increment: sale.quantity
          }
        }
      })

      // Create stock movement
      await tx.stockMovement.create({
        data: {
          productId: sale.productId,
          quantity: sale.quantity,
          type: 'adjustment',
          reference: id,
          notes: 'Sale deleted - stock restored'
        }
      })

      // Update customer due if applicable
      if (sale.customerId) {
        const dueAmount = sale.totalPrice - sale.paidAmount
        if (dueAmount > 0) {
          await tx.customer.update({
            where: { id: sale.customerId },
            data: {
              totalDue: {
                decrement: dueAmount
              }
            }
          })
        }
      }

      // Delete the sale
      await tx.sale.delete({
        where: { id }
      })
    })

    return NextResponse.json({ message: 'Sale deleted successfully' })
  } catch (error) {
    console.error('Sale deletion error:', error)
    return NextResponse.json({ error: 'Failed to delete sale' }, { status: 500 })
  }
}
