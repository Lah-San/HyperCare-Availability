import { NextRequest, NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

// Cache the results for 60 seconds to reduce DB load
// In Vercel/Next.js extraction, this might need more robust caching or just rely on SWR on client side
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const client = await clientPromise;
    const db = client.db('hypercare');
    const usersCollection = db.collection('users');

    const users = await usersCollection.find({}).toArray();

    const counts: Record<string, { AM: number; PM: number; FULL: number }> = {};

    users.forEach((user) => {
      const availability = user.availability || {};
      Object.entries(availability).forEach(([date, shift]) => {
        if (!shift) return;
        
        if (!counts[date]) {
          counts[date] = { AM: 0, PM: 0, FULL: 0 };
        }

        if (shift === 'AM') counts[date].AM++;
        else if (shift === 'PM') counts[date].PM++;
        else if (shift === 'FULL') counts[date].FULL++;
      });
    });

    return NextResponse.json(counts);
  } catch (error) {
    console.error('Shift counts error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
