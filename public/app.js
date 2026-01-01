const chatWindow = document.getElementById('chat-window');
const form = document.getElementById('composer');
const textarea = document.getElementById('message');
const statusBadge = document.getElementById('status');
const sendButton = form.querySelector('button');

const messages = [];
let isSending = false;

function setStatus(text, state) {
  statusBadge.textContent = text;
  statusBadge.dataset.state = state || '';
}

function scrollToBottom() {
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function appendMessage(role, content, isError = false) {
  const wrapper = document.createElement('div');
  wrapper.className = `message ${role}${isError ? ' error' : ''}`;

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = content;

  wrapper.appendChild(bubble);
  chatWindow.appendChild(wrapper);
  scrollToBottom();
}

function resizeTextarea() {
  textarea.style.height = 'auto';
  const nextHeight = Math.min(textarea.scrollHeight, 140);
  textarea.style.height = `${nextHeight}px`;
}

async function checkHealth() {
  try {
    const response = await fetch('/health');
    if (response.ok) {
      setStatus('Claude CLI ready', 'ok');
      return;
    }
  } catch (error) {
    // ignore
  }

  setStatus('Backend offline', 'error');
}

async function sendMessage(text) {
  if (isSending) {
    return;
  }

  isSending = true;
  sendButton.disabled = true;

  const trimmed = text.trim();
  if (!trimmed) {
    isSending = false;
    sendButton.disabled = false;
    return;
  }

  messages.push({ role: 'user', content: trimmed });
  appendMessage('user', trimmed);

  try {
    const response = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      const errorMessage = data.error || 'Failed to get a response.';
      appendMessage('assistant', errorMessage, true);
      return;
    }

    messages.push({ role: 'assistant', content: data.message });
    appendMessage('assistant', data.message);
  } catch (error) {
    appendMessage('assistant', 'Network error. Please try again.', true);
  } finally {
    isSending = false;
    sendButton.disabled = false;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = textarea.value;
  textarea.value = '';
  resizeTextarea();
  sendMessage(value);
});

textarea.addEventListener('input', resizeTextarea);
textarea.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
    event.preventDefault();
    form.requestSubmit();
  }
});

checkHealth();
