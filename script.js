const STORAGE_KEY = 'danger_chat_messages_v1';
const USER_KEY = 'danger_chat_username_v1';

const usernameModal = document.getElementById('usernameModal');
const usernameInput = document.getElementById('usernameInput');
const saveUsernameBtn = document.getElementById('saveUsernameBtn');
const currentUserBadge = document.getElementById('currentUserBadge');

const messagesEl = document.getElementById('messages');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');

const emojiPanel = document.getElementById('emojiPanel');
const toggleEmojiBtn = document.getElementById('toggleEmojiBtn');

const recordBtn = document.getElementById('recordBtn');
const recordStatus = document.getElementById('recordStatus');

const template = document.getElementById('messageTemplate');

let messages = loadMessages();
let username = localStorage.getItem(USER_KEY) || '';
let mediaRecorder = null;
let audioChunks = [];
let isRecording = false;

function loadMessages() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveMessages() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
}

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString('uz-UZ', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit'
  });
}

function updateUserUI() {
  currentUserBadge.textContent = username || 'User';
  if (username) {
    usernameModal.classList.add('hidden');
  } else {
    usernameModal.classList.remove('hidden');
  }
}

function renderMessages() {
  messagesEl.innerHTML = '';

  if (!messages.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = '<p>Hali xabar yo‘q.</p><p>Birinchi bo‘lib yozib ko‘ring 🚀</p>';
    messagesEl.appendChild(empty);
    return;
  }

  messages.forEach((msg) => {
    const node = template.content.firstElementChild.cloneNode(true);
    node.dataset.id = msg.id;
    if (msg.username === username) node.classList.add('mine');

    node.querySelector('.msg-user').textContent = msg.username;
    node.querySelector('.msg-time').textContent = formatTime(msg.createdAt);

    const textEl = node.querySelector('.msg-text');
    const audioEl = node.querySelector('.msg-audio');
    const deleteBtn = node.querySelector('.delete-btn');

    if (msg.type === 'audio') {
      textEl.textContent = '🎙️ Ovozli xabar';
      audioEl.hidden = false;
      audioEl.src = msg.audioUrl;
    } else {
      textEl.textContent = msg.text;
    }

    if (msg.username !== username) {
      deleteBtn.classList.add('hidden');
    } else {
      deleteBtn.addEventListener('click', () => {
        messages = messages.filter((item) => item.id !== msg.id);
        saveMessages();
        renderMessages();
      });
    }

    messagesEl.appendChild(node);
  });

  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function addTextMessage() {
  const text = messageInput.value.trim();
  if (!text || !username) return;

  messages.push({
    id: Date.now().toString(),
    type: 'text',
    text,
    username,
    createdAt: new Date().toISOString()
  });

  saveMessages();
  renderMessages();
  messageInput.value = '';
  autoResizeTextarea();
}

function autoResizeTextarea() {
  messageInput.style.height = 'auto';
  messageInput.style.height = Math.min(messageInput.scrollHeight, 160) + 'px';
}

async function startRecording() {
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    recordStatus.textContent = 'Bu brauzer ovoz yozishni qo‘llamaydi';
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks = [];
    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(audioChunks, { type: 'audio/webm' });
      const audioUrl = URL.createObjectURL(blob);

      messages.push({
        id: Date.now().toString(),
        type: 'audio',
        audioUrl,
        username,
        createdAt: new Date().toISOString()
      });

      saveMessages();
      renderMessages();

      stream.getTracks().forEach(track => track.stop());
      recordStatus.textContent = 'Ovozli xabar yuborildi';
    };

    mediaRecorder.start();
    isRecording = true;
    recordBtn.classList.add('recording');
    recordStatus.textContent = 'Ovoz yozilyapti... qayta bossangiz to‘xtaydi';
  } catch {
    recordStatus.textContent = 'Mikrofonga ruxsat berilmadi';
  }
}

function stopRecording() {
  if (mediaRecorder && isRecording) {
    mediaRecorder.stop();
    isRecording = false;
    recordBtn.classList.remove('recording');
  }
}

saveUsernameBtn.addEventListener('click', () => {
  const value = usernameInput.value.trim();
  if (!value) return alert('Username kiriting');
  username = value;
  localStorage.setItem(USER_KEY, username);
  updateUserUI();
  renderMessages();
});

usernameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveUsernameBtn.click();
});

sendBtn.addEventListener('click', addTextMessage);

messageInput.addEventListener('input', autoResizeTextarea);
messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    addTextMessage();
  }
});

toggleEmojiBtn.addEventListener('click', () => {
  emojiPanel.classList.toggle('show');
});

document.querySelectorAll('.emoji-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    messageInput.value += btn.textContent;
    autoResizeTextarea();
    messageInput.focus();
  });
});

recordBtn.addEventListener('click', () => {
  if (!username) return alert('Avval username kiriting');
  if (isRecording) stopRecording();
  else startRecording();
});

updateUserUI();
renderMessages();
autoResizeTextarea();
