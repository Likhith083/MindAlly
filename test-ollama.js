// Simple test script to verify Ollama connection
const fetch = require('node-fetch');

async function testOllamaConnection() {
  try {
    console.log('Testing Ollama connection...');
    
    // Test 1: Check if Ollama is running
    const tagsResponse = await fetch('http://localhost:11434/api/tags');
    if (tagsResponse.ok) {
      const tags = await tagsResponse.json();
      console.log('✅ Ollama is running');
      console.log('Available models:', tags.models.map(m => m.name));
    } else {
      console.log('❌ Ollama is not responding');
      return;
    }
    
    // Test 2: Test a simple generation
    const generateResponse = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama3.1:latest',
        prompt: 'Hello, how are you?',
        stream: false,
        options: {
          temperature: 0.7,
          max_tokens: 100,
        },
      }),
    });
    
    if (generateResponse.ok) {
      const result = await generateResponse.json();
      console.log('✅ Ollama generation test successful');
      console.log('Response:', result.response);
    } else {
      console.log('❌ Ollama generation failed:', generateResponse.status);
    }
    
  } catch (error) {
    console.error('❌ Error testing Ollama:', error.message);
  }
}

testOllamaConnection();
