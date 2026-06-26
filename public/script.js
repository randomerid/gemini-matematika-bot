const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Array to store the conversation history
let conversationHistory = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // Add user message to UI and history
  appendMessage('user', userMessage);
  conversationHistory.push({ role: 'user', text: userMessage });
  input.value = '';

  // Add loading indicator
  const loadingId = appendLoadingIndicator();

  // Disable input & button while loading
  const submitBtn = form.querySelector('button');
  input.disabled = true;
  submitBtn.disabled = true;

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ conversation: conversationHistory }),
    });

    // Remove loading indicator
    removeLoadingIndicator(loadingId);

    if (!response.ok) {
      throw new Error('Gagal menghubungi server');
    }

    const data = await response.json();
    const botReply = data.result;

    appendMessage('bot', botReply);
    // Add bot response to history (as 'model' role matching Gemini's requirement)
    conversationHistory.push({ role: 'model', text: botReply });
  } catch (error) {
    console.error(error);
    removeLoadingIndicator(loadingId);
    appendMessage('bot', 'Maaf, terjadi kesalahan saat menghubungi server. Silakan coba lagi.');
    // Remove the failed user message from history so it doesn't pollute subsequent requests
    conversationHistory.pop();
  } finally {
    // Re-enable input & button
    input.disabled = false;
    submitBtn.disabled = false;
    input.focus();
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  
  if (sender === 'bot') {
    // Parse markdown if marked is loaded, otherwise fallback to line breaks
    if (typeof marked !== 'undefined') {
      msg.innerHTML = marked.parse(text);
    } else {
      msg.innerHTML = text.replace(/\n/g, '<br>');
    }
  } else {
    // Prevent XSS in user messages by setting textContent
    msg.textContent = text;
  }
  
  chatBox.appendChild(msg);
  
  // Clear floating element issues
  const clearfix = document.createElement('div');
  clearfix.style.clear = 'both';
  chatBox.appendChild(clearfix);
  
  chatBox.scrollTop = chatBox.scrollHeight;
}

function appendLoadingIndicator() {
  const id = 'loading-' + Date.now();
  const msg = document.createElement('div');
  msg.classList.add('message', 'bot', 'loading-indicator');
  msg.id = id;
  msg.innerHTML = `
    <div class="typing-indicator">
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;
  chatBox.appendChild(msg);
  
  const clearfix = document.createElement('div');
  clearfix.style.clear = 'both';
  chatBox.appendChild(clearfix);
  
  chatBox.scrollTop = chatBox.scrollHeight;
  return id;
}

function removeLoadingIndicator(id) {
  const el = document.getElementById(id);
  if (el) {
    // Also remove the clearfix sibling if present
    const next = el.nextSibling;
    if (next && next.style && next.style.clear === 'both') {
      next.remove();
    }
    el.remove();
  }
}

