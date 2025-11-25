// app/api/journey/upload/route.ts
import { NextResponse } from 'next/server';
import axios from 'axios';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const token = formData.get('token') as string;
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    // Convert file to base64
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Image = buffer.toString('base64');

    // Start journey in PREFILL MODE with document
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
            documents: [
              {
                side1Image: base64Image, // Document goes here!
              },
            ],
            biometrics: [],
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('Full upload response:', JSON.stringify(response.data, null, 2));

    // Extract instanceId - could be at different paths
    const instanceId = response.data.instanceId || response.data.resourceId || response.data.id || response.data.journeyInstanceId;

    if (!instanceId) {
      console.error('No instanceId found in response. Full data:', response.data);
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to get journey instance ID from API response',
          details: response.data
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      instanceId: instanceId,
      data: response.data,
    });
  } catch (error: any) {
    console.error('Upload error:', error.response?.data || error.message);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to upload document',
        details: error.response?.data || error.message,
      },
      { status: 500 }
    );
  }
}
