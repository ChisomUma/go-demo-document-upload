// app/api/auth/route.ts
import { NextResponse } from 'next/server';
import axios from 'axios';

export async function POST() {
  try {
    const response = await axios.post(
      process.env.GBG_AUTH_URL!,
      new URLSearchParams({
        grant_type: 'password',
        client_id: process.env.GBG_CLIENT_ID!,
        client_secret: process.env.GBG_CLIENT_SECRET!,
        username: process.env.GBG_USERNAME!,
        password: process.env.GBG_PASSWORD!,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    return NextResponse.json({
      success: true,
      token: response.data.access_token,
      expiresIn: response.data.expires_in,
    });
  } catch (error: any) {
    console.error('Authentication error:', error.response?.data || error.message);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to authenticate with GBG GO API',
        details: error.response?.data?.error_description || error.message,
      },
      { status: 401 }
    );
  }
}
