import { NextRequest, NextResponse } from 'next/server';
import { GoogleAIService } from '@/lib/google-ai-service';
import Conversation from '@/lib/models/Conversation';
import User from '@/lib/models/User';
import connectDB from '@/lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const { message, sessionId, userId } = await request.json();

    if (!message || !sessionId || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get user preferences
    const user = await User.findById(userId).select('+preferences.ai.googleApiKey');
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user has Google API key configured
    if (user.preferences.ai.provider !== 'google' || !user.preferences.ai.googleApiKey) {
      return NextResponse.json(
        { error: 'Google AI not configured. Please set up your Google API key in settings.' },
        { status: 400 }
      );
    }

    // Initialize Google AI service
    const googleAI = new GoogleAIService(user.preferences.ai.googleApiKey);

    // Get conversation history
    let conversation = await Conversation.findOne({
      userId,
      'context.sessionId': sessionId
    });

    if (!conversation) {
      // Create new conversation
      conversation = new Conversation({
        userId,
        messages: [],
        context: {
          sessionId,
          lastActivity: new Date(),
          totalMessages: 0,
        }
      });
    }

    // Add user message to conversation
    conversation.messages.push({
      role: 'user',
      content: message,
      timestamp: new Date(),
    });

    // Prepare conversation history for AI
    const conversationHistory = conversation.messages.slice(-10); // Last 10 messages for context
    const formattedMessages = GoogleAIService.formatMessages(conversationHistory);

    // Generate AI response
    const systemPrompt = GoogleAIService.getMentalHealthSystemPrompt();
    const response = await googleAI.generateResponse(formattedMessages, systemPrompt);

    // Add AI response to conversation
    conversation.messages.push({
      role: 'assistant',
      content: response.content,
      timestamp: new Date(),
      metadata: {
        model: 'gemini-1.5-flash',
        tokens: response.tokens,
        latency: response.latency,
      },
    });

    // Update conversation context
    conversation.context.lastActivity = new Date();
    conversation.context.totalMessages = conversation.messages.length;

    // Save conversation
    await conversation.save();

    return NextResponse.json({
      message: response.content,
      metadata: {
        model: 'gemini-1.5-flash',
        tokens: response.tokens,
        latency: response.latency,
        sessionId,
      },
    });

  } catch (error) {
    console.error('Google AI Chat Error:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Get conversation history
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const sessionId = searchParams.get('sessionId');

    if (!userId || !sessionId) {
      return NextResponse.json(
        { error: 'Missing userId or sessionId' },
        { status: 400 }
      );
    }

    const conversation = await Conversation.findOne({
      userId,
      'context.sessionId': sessionId
    });

    if (!conversation) {
      return NextResponse.json({ messages: [] });
    }

    return NextResponse.json({
      messages: conversation.messages,
      context: conversation.context,
    });

  } catch (error) {
    console.error('Get Conversation Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Clear conversation history
export async function DELETE(request: NextRequest) {
  try {
    await connectDB();

    const { userId, sessionId } = await request.json();

    if (!userId || !sessionId) {
      return NextResponse.json(
        { error: 'Missing userId or sessionId' },
        { status: 400 }
      );
    }

    await Conversation.deleteOne({
      userId,
      'context.sessionId': sessionId
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Clear Conversation Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
