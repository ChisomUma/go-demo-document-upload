// app/api/journey/tasks/route.ts
import { NextResponse } from 'next/server';
import axios from 'axios';

export async function POST(request: Request) {
  try {
    const { token, journeyInstanceId } = await request.json();

    const response = await axios.post(
      `${process.env.GBG_API_BASE_URL}/captain/api/journey/task/list`,
      {
        resourceId: journeyInstanceId,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    // Handle the response - it might be an array or an object with tasks property
    const tasks = Array.isArray(response.data) ? response.data : response.data.tasks || [];

    return NextResponse.json({
      success: true,
      tasks: tasks,
    });
  } catch (error: any) {
    console.error('Get tasks error:', error.response?.data || error.message);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to get tasks',
        details: error.response?.data || error.message,
      },
      { status: 500 }
    );
  }
}
