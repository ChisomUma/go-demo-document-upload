// app/api/journey/status/route.ts
import { NextResponse } from 'next/server';
import axios from 'axios';

export async function POST(request: Request) {
  try {
    const { token, instanceId } = await request.json();

    console.log('Status check - instanceId:', instanceId);

    if (!instanceId) {
      return NextResponse.json(
        { success: false, error: 'No instanceId provided' },
        { status: 400 }
      );
    }

    const url = `${process.env.GBG_API_BASE_URL}/captain/api/journey/state/fetch`;
    console.log('Status check URL:', url);
    console.log('Status check payload:', { instanceId });

    const response = await axios.post(
      url,
      {
        instanceId: instanceId,  // API expects instanceId, not resourceId
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('Status response:', JSON.stringify(response.data, null, 2));

    return NextResponse.json({
      success: true,
      state: response.data,
    });
  } catch (error: any) {
    console.error('Status check error:', error.response?.data || error.message);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to check status',
        details: error.response?.data || error.message,
      },
      { status: 500 }
    );
  }
}
