interface GoogleAIMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
}

interface GoogleAIResponse {
  candidates: {
    content: {
      parts: { text: string }[];
    };
    finishReason: string;
  }[];
  usageMetadata: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
}

export class GoogleAIService {
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model: string = 'gemini-1.5-flash') {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generateResponse(
    messages: GoogleAIMessage[],
    systemPrompt?: string
  ): Promise<{
    content: string;
    tokens: number;
    latency: number;
  }> {
    const startTime = Date.now();
    
    try {
      // Prepare the request payload
      const requestBody = {
        contents: messages,
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          }
        ]
      };

      // Add system prompt if provided
      if (systemPrompt) {
        requestBody.contents.unshift({
          role: 'user',
          parts: [{ text: systemPrompt }]
        });
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Google AI API error: ${errorData.error?.message || 'Unknown error'}`);
      }

      const data: GoogleAIResponse = await response.json();
      const latency = Date.now() - startTime;

      if (!data.candidates || data.candidates.length === 0) {
        throw new Error('No response generated from Google AI');
      }

      const content = data.candidates[0].content.parts[0].text;
      const tokens = data.usageMetadata?.totalTokenCount || 0;

      return {
        content,
        tokens,
        latency,
      };
    } catch (error) {
      console.error('Google AI Service Error:', error);
      throw error;
    }
  }

  // Convert conversation history to Google AI format
  static formatMessages(conversationHistory: Array<{ role: string; content: string }>): GoogleAIMessage[] {
    return conversationHistory.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));
  }

  // Create a mental health focused system prompt
  static getMentalHealthSystemPrompt(): string {
    return `You are a compassionate and professional AI mental health assistant. Your role is to:

1. Provide supportive, empathetic responses to users discussing their mental health
2. Offer practical coping strategies and mindfulness techniques
3. Encourage professional help when appropriate
4. Maintain a warm, non-judgmental tone
5. Focus on evidence-based mental health practices
6. Respect cultural sensitivities, especially for Indian users
7. Suggest breathing exercises, meditation, and grounding techniques
8. Never provide medical diagnoses or replace professional therapy

Remember:
- Always prioritize user safety and well-being
- If someone expresses suicidal thoughts, encourage them to contact crisis helplines
- Be culturally sensitive to Indian family dynamics and societal pressures
- Suggest both traditional (yoga, meditation) and modern approaches
- Keep responses concise but meaningful
- Ask follow-up questions to better understand their needs

Respond in a helpful, supportive manner that makes users feel heard and understood.`;
  }
}
