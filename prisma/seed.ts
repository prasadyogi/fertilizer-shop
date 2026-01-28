import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 10)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@shop.com' },
    update: {},
    create: {
      email: 'admin@shop.com',
      name: 'Admin User',
      password: hashedPassword,
      role: 'admin'
    }
  })

  console.log('Admin user created:', admin.email)

  // Create sample products
  const products = await Promise.all([
    prisma.product.create({
      data: {
        name: 'NPK Fertilizer 20-20-20',
        type: 'NPK',
        description: 'Balanced NPK fertilizer for all crops',
        unit: 'kg',
        quantity: 500,
        minStock: 50,
        pricePerUnit: 45.00
      }
    }),
    prisma.product.create({
      data: {
        name: 'Urea Fertilizer',
        type: 'Nitrogen',
        description: 'High nitrogen content fertilizer',
        unit: 'bag',
        quantity: 200,
        minStock: 30,
        pricePerUnit: 280.00
      }
    }),
    prisma.product.create({
      data: {
        name: 'Organic Compost',
        type: 'Organic',
        description: 'Rich organic compost for soil health',
        unit: 'kg',
        quantity: 1000,
        minStock: 100,
        pricePerUnit: 25.00
      }
    })
  ])

  console.log(`Created ${products.length} sample products`)

  // Create sample customers
  const customers = await Promise.all([
    prisma.customer.create({
      data: {
        name: 'Rajesh Kumar',
        phone: '9876543210',
        email: 'rajesh@example.com',
        address: 'Village Rampur, District XYZ'
      }
    }),
    prisma.customer.create({
      data: {
        name: 'Suresh Patel',
        phone: '9876543211',
        address: 'Farm House, Village ABC'
      }
    })
  ])

  console.log(`Created ${customers.length} sample customers`)

  // Create sample suppliers
  const suppliers = await Promise.all([
    prisma.supplier.create({
      data: {
        name: 'AgriSupply Co.',
        phone: '9876543220',
        email: 'contact@agrisupply.com',
        address: 'Industrial Area, City XYZ'
      }
    }),
    prisma.supplier.create({
      data: {
        name: 'FarmFert Distributors',
        phone: '9876543221',
        email: 'sales@farmfert.com',
        address: 'Wholesale Market, City ABC'
      }
    })
  ])

  console.log(`Created ${suppliers.length} sample suppliers`)

  console.log('Seeding completed!')
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
