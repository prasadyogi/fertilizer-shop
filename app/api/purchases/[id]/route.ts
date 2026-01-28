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
    const { supplierId, paidAmount, notes, items } = body
    const { id } = await params

    // Get the old purchase order
    const oldPurchase = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: { items: true }
    })

    if (!oldPurchase) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    // Calculate new total amount
    const totalAmount = items.reduce((sum: number, item: any) => {
      return sum + (parseFloat(item.quantity) * parseFloat(item.pricePerUnit))
    }, 0)

    const paid = parseFloat(paidAmount) || 0
    const oldPaid = oldPurchase.paidAmount
    const oldTotal = oldPurchase.totalAmount

    const result = await prisma.$transaction(async (tx) => {
      // Reverse old purchase items inventory
      for (const oldItem of oldPurchase.items) {
        await tx.product.update({
          where: { id: oldItem.productId },
          data: { quantity: { decrement: oldItem.quantity } }
        })

        await tx.stockMovement.create({
          data: {
            productId: oldItem.productId,
            quantity: -oldItem.quantity,
            type: 'adjustment',
            reference: id,
            notes: 'Purchase updated - old item removed'
          }
        })
      }

      // Delete old purchase items
      await tx.purchaseOrderItem.deleteMany({
        where: { purchaseOrderId: id }
      })

      // Create new purchase items and update inventory
      for (const item of items) {
        const itemTotal = parseFloat(item.quantity) * parseFloat(item.pricePerUnit)

        await tx.purchaseOrderItem.create({
          data: {
            purchaseOrderId: id,
            productId: item.productId,
            quantity: parseFloat(item.quantity),
            pricePerUnit: parseFloat(item.pricePerUnit),
            totalPrice: itemTotal
          }
        })

        // Update product quantity
        await tx.product.update({
          where: { id: item.productId },
          data: { quantity: { increment: parseFloat(item.quantity) } }
        })

        // Create stock movement
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: parseFloat(item.quantity),
            type: 'purchase',
            reference: id,
            notes: 'Purchase updated'
          }
        })
      }

      // Update purchase order
      const purchase = await tx.purchaseOrder.update({
        where: { id },
        data: {
          supplierId,
          totalAmount,
          paidAmount: paid,
          notes
        },
        include: { items: { include: { product: true } }, supplier: true }
      })

      // Update supplier due
      const supplierChanged = supplierId !== oldPurchase.supplierId

      if (supplierChanged) {
        // Restore old supplier due
        const oldDue = oldTotal - oldPaid
        await tx.supplier.update({
          where: { id: oldPurchase.supplierId },
          data: { totalDue: { decrement: oldDue } }
        })

        // Add new supplier due
        const newDue = totalAmount - paid
        await tx.supplier.update({
          where: { id: supplierId },
          data: { totalDue: { increment: newDue } }
        })
      } else {
        // Same supplier, update due difference
        const oldDue = oldTotal - oldPaid
        const newDue = totalAmount - paid
        const dueDiff = newDue - oldDue

        if (dueDiff !== 0) {
          await tx.supplier.update({
            where: { id: supplierId },
            data: { totalDue: { increment: dueDiff } }
          })
        }
      }

      return purchase
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Purchase update error:', error)
    return NextResponse.json({ error: 'Failed to update purchase' }, { status: 500 })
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

    // Get the purchase order data before deleting
    const purchase = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: { items: true }
    })

    if (!purchase) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    await prisma.$transaction(async (tx) => {
      // Restore inventory for all items
      for (const item of purchase.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            quantity: {
              decrement: item.quantity
            }
          }
        })

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: -item.quantity,
            type: 'adjustment',
            reference: id,
            notes: 'Purchase deleted - stock removed'
          }
        })
      }

      // Update supplier due
      const dueAmount = purchase.totalAmount - purchase.paidAmount
      if (dueAmount > 0) {
        await tx.supplier.update({
          where: { id: purchase.supplierId },
          data: {
            totalDue: {
              decrement: dueAmount
            }
          }
        })
      }

      // Delete purchase items (cascade will handle this, but being explicit)
      await tx.purchaseOrderItem.deleteMany({
        where: { purchaseOrderId: id }
      })

      // Delete the purchase order
      await tx.purchaseOrder.delete({
        where: { id }
      })
    })

    return NextResponse.json({ message: 'Purchase deleted successfully' })
  } catch (error) {
    console.error('Purchase deletion error:', error)
    return NextResponse.json({ error: 'Failed to delete purchase' }, { status: 500 })
  }
}
