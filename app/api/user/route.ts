import { NextRequest, NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db('hypercare');
    const users = db.collection('users');

    const user = await users.findOne({ email: email.trim().toLowerCase() });

    if (user) {
      return NextResponse.json({
        exists: true,
        user: {
          userId: user._id.toString(),
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          availability: user.availability || {},
        },
      });
    }

    return NextResponse.json({ exists: false });
  } catch (error) {
    console.error('Error checking user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, firstName, lastName, availability } = body;

    if (!email || !firstName || !lastName) {
      return NextResponse.json(
        { error: 'Email, First name and last name are required' },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db('hypercare');
    const users = db.collection('users');

    // Check if email already exists to avoid duplicates if race condition
    const existingUser = await users.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
        return NextResponse.json({
            success: true,
            user: {
              userId: existingUser._id.toString(),
              email: existingUser.email,
              firstName: existingUser.firstName,
              lastName: existingUser.lastName,
              availability: existingUser.availability || {},
            },
        });
    }

    const result = await users.insertOne({
      email: email.trim().toLowerCase(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      availability: availability || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      user: {
        userId: result.insertedId.toString(),
        email: email.trim().toLowerCase(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        availability: availability || {},
      },
    });
  } catch (error) {
    console.error('Error saving user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
