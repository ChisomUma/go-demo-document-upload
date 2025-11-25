// app/api/journey/start/route.ts
import { NextResponse } from 'next/server';
import axios from 'axios';

export async function POST(request: Request) {
  try {
    const { token } = await request.json();

    const response = await axios.post(
      `${process.env.GBG_API_BASE_URL}/captain/api/journey/start`,
      {
        resourceId: process.env.GBG_JOURNEY_ID,
        context: {
          subject: {
            identity: {
              firstName: 'Demo',
              lastName: 'User',
            },
          },
          documents: [],
          biometrics: [],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return NextResponse.json({
      success: true,
      journeyInstanceId: response.data.resourceId,
      data: response.data,
    });
  } catch (error: any) {
    console.error('Start journey error:', error.response?.data || error.message);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to start journey',
        details: error.response?.data || error.message,
      },
      { status: 500 }
    );
  }
}
