# Fertilizer Shop - Inventory & Accounts Management System

A comprehensive web application for managing fertilizer shop inventory, sales, purchases, customer accounts, and financial tracking. Built with Next.js, TypeScript, PostgreSQL, and Tailwind CSS.

## Features

### Inventory Management
- Add, edit, and delete products
- Track stock levels with automatic alerts for low stock
- Real-time inventory updates on sales and purchases
- Stock movement history

### Sales Management
- Record sales transactions
- Link sales to customers or walk-in purchases
- Automatic inventory deduction
- Track payment status and dues

### Purchase Management
- Create purchase orders from suppliers
- Multi-product purchase orders
- Automatic inventory addition
- Track supplier dues

### Customer & Supplier Management
- Maintain customer and supplier databases
- Track total dues for each party
- View transaction history
- Contact information management

### Payment Tracking
- Record payments received from customers
- Record payments made to suppliers
- Automatic due amount updates
- Complete payment history

### Financial Reports
- Dashboard with key metrics
- Revenue, expenses, and profit calculation
- Customer and supplier dues summary
- Low stock alerts

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Deployment**: Vercel

## Getting Started

### Prerequisites

- Node.js 18+ installed
- PostgreSQL database (local or cloud)

### Installation

1. Navigate to the project directory

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Set up environment variables:
\`\`\`bash
cp .env.example .env
\`\`\`

Edit \`.env\` and update:
- \`DATABASE_URL\`: Your PostgreSQL connection string
- \`NEXTAUTH_SECRET\`: Generate using \`openssl rand -base64 32\`
- \`NEXTAUTH_URL\`: Your application URL (use \`http://localhost:3000\` for development)

4. Push the database schema:
\`\`\`bash
npm run db:push
\`\`\`

5. Seed the database with initial data:
\`\`\`bash
npm run db:seed
\`\`\`

This will create:
- Admin user (email: admin@shop.com, password: admin123)
- Sample products, customers, and suppliers

6. Run the development server:
\`\`\`bash
npm run dev
\`\`\`

7. Open [http://localhost:3000](http://localhost:3000) in your browser

### Default Login Credentials

- **Email**: admin@shop.com
- **Password**: admin123

**Important**: Change the admin password after first login!

## Deploying to Vercel

1. Create a Vercel Postgres database in your Vercel project
2. Copy the DATABASE_URL connection string
3. Set environment variables in Vercel:
   - DATABASE_URL
   - NEXTAUTH_SECRET (generate with \`openssl rand -base64 32\`)
   - NEXTAUTH_URL (your Vercel deployment URL)
4. Deploy to Vercel
5. Run seed command after deployment

## Mobile Responsive

All pages are fully responsive and work seamlessly on mobile devices, tablets, and desktops.

## License

MIT License - feel free to use this for your business!
