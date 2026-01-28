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
    const barcode = searchParams.get('barcode')

    // If barcode is provided, search for specific product
    if (barcode) {
      const product = await prisma.product.findUnique({
        where: { barcode }
      })

      if (!product) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 })
      }

      return NextResponse.json(product)
    }

    // Otherwise return all products
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(products)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, barcode, type, description, unit, quantity, minStock, pricePerUnit } = body

    // Check if barcode already exists
    if (barcode) {
      const existing = await prisma.product.findUnique({
        where: { barcode }
      })

      if (existing) {
        return NextResponse.json({ error: 'Product with this barcode already exists' }, { status: 400 })
      }
    }

    const product = await prisma.product.create({
      data: {
        name,
        barcode: barcode || null,
        type,
        description,
        unit,
        quantity: parseFloat(quantity) || 0,
        minStock: parseFloat(minStock) || 10,
        pricePerUnit: parseFloat(pricePerUnit)
      }
    })

    return NextResponse.json(product, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 })
  }
}
