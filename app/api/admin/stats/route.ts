import { NextRequest, NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

export async function GET(request: NextRequest) {
  try {
    const client = await clientPromise;
    const db = client.db('hypercare');
    const usersCollection = db.collection('users');

    const users = await usersCollection.find({}).toArray();

    // Calculate stats
    let totalShifts = 0;
    const shiftCounts = {
      AM: 0,
      PM: 0,
      FULL: 0,
    };

    const dateDistribution: Record<string, { AM: number; PM: number; FULL: number }> = {};

    users.forEach((user) => {
      const availability = user.availability || {};
      Object.entries(availability).forEach(([date, shift]) => {
        if (!shift) return;

        totalShifts++;
        if (shift === 'AM') shiftCounts.AM++;
        else if (shift === 'PM') shiftCounts.PM++;
        else if (shift === 'FULL') shiftCounts.FULL++;

        if (!dateDistribution[date]) {
          dateDistribution[date] = { AM: 0, PM: 0, FULL: 0 };
        }
        if (shift === 'AM' || shift === 'PM' || shift === 'FULL') {
             dateDistribution[date][shift]++;
        }
      });
    });

    // Format chart data
    const chartData = [
      { name: 'AM Shift', value: shiftCounts.AM, fill: '#3b82f6' },
      { name: 'PM Shift', value: shiftCounts.PM, fill: '#f97316' },
      { name: 'Full Day', value: shiftCounts.FULL, fill: '#16a34a' },
    ];

    // Response
    return NextResponse.json({
      totalUsers: users.length,
      totalShifts,
      chartData,
      users: users.map(u => ({
        userId: u._id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        shiftCount: Object.keys(u.availability || {}).length,
        availability: u.availability || {}
      })),
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
