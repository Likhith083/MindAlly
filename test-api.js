// Test the Next.js API endpoint
const fetch = require('node-fetch');

async function testAPIEndpoint() {
  try {
    console.log('Testing Next.js API endpoint...');
    
    // Start the dev server if not running
    console.log('Make sure the Next.js dev server is running on port 3000');
    
    // Test the health check endpoint
    const healthResponse = await fetch('http://localhost:3000/api/ai/chat', {
      method: 'GET',
    });
    
    if (healthResponse.ok) {
      const health = await healthResponse.json();
      console.log('✅ API health check successful');
      console.log('Ollama status:', health.status);
      console.log('Available models:', health.models);
    } else {
      console.log('❌ API health check failed:', healthResponse.status);
    }
    
    // Test the chat endpoint
    const chatResponse = await fetch('http://localhost:3000/api/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: 'Hello, how are you?',
        model: 'llama3.1:latest',
        isCrisis: false,
      }),
    });
    
    if (chatResponse.ok) {
      const result = await chatResponse.json();
      console.log('✅ Chat API test successful');
      console.log('Response:', result.response);
    } else {
      console.log('❌ Chat API failed:', chatResponse.status);
      const error = await chatResponse.text();
      console.log('Error details:', error);
    }
    
  } catch (error) {
    console.error('❌ Error testing API:', error.message);
    console.log('Make sure the Next.js dev server is running: npm run dev');
  }
}

testAPIEndpoint();
