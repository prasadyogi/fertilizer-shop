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

    const settings = await prisma.companySettings.findFirst()

    // Return default if no settings exist
    if (!settings) {
      return NextResponse.json({
        companyName: '',
        address: '',
        phone: '',
        email: '',
        gstNumber: '',
        logo: ''
      })
    }

    return NextResponse.json(settings)
  } catch (error) {
    console.error('Settings fetch error:', error)
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    // Check if settings exist
    const existingSettings = await prisma.companySettings.findFirst()

    let settings
    if (existingSettings) {
      // Update existing settings
      settings = await prisma.companySettings.update({
        where: { id: existingSettings.id },
        data: body
      })
    } else {
      // Create new settings
      settings = await prisma.companySettings.create({
        data: body
      })
    }

    return NextResponse.json(settings)
  } catch (error) {
    console.error('Settings save error:', error)
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 })
  }
}
