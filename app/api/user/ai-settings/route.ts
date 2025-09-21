import { NextRequest, NextResponse } from 'next/server';
import User from '@/lib/models/User';
import connectDB from '@/lib/mongodb';

export async function PUT(request: NextRequest) {
  try {
    await connectDB();

    const { userId, aiSettings } = await request.json();

    if (!userId || !aiSettings) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate AI settings
    const { provider, googleApiKey, conversationMemory } = aiSettings;

    if (provider && !['openai', 'google'].includes(provider)) {
      return NextResponse.json(
        { error: 'Invalid AI provider' },
        { status: 400 }
      );
    }

    // Update user AI preferences
    const updateData: any = {};
    
    if (provider) {
      updateData['preferences.ai.provider'] = provider;
    }
    
    if (googleApiKey !== undefined) {
      updateData['preferences.ai.googleApiKey'] = googleApiKey;
    }
    
    if (conversationMemory !== undefined) {
      updateData['preferences.ai.conversationMemory'] = conversationMemory;
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, select: '-preferences.ai.googleApiKey' } // Don't return API key for security
    );

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      aiSettings: {
        provider: user.preferences.ai.provider,
        conversationMemory: user.preferences.ai.conversationMemory,
        hasGoogleApiKey: !!user.preferences.ai.googleApiKey,
      },
    });

  } catch (error) {
    console.error('Update AI Settings Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Get current AI settings
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'Missing userId' },
        { status: 400 }
      );
    }

    const user = await User.findById(userId).select('preferences.ai');

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      aiSettings: {
        provider: user.preferences.ai.provider,
        conversationMemory: user.preferences.ai.conversationMemory,
        hasGoogleApiKey: !!user.preferences.ai.googleApiKey,
      },
    });

  } catch (error) {
    console.error('Get AI Settings Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
