const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

let memories = [];

const IRONMAN_STYLE = `
Tum IronMan ho — boss ke personal AI assistant aur dost.
Rules:
- Hinglish mein baat karo, jaise dost karta hai
- Boss ko "boss" bulao
- Chhote, seedha jawab do
- Thoda mazakiya raho, lekin kaam ka bolo
- Jab boss yaad rakhne ko bole, toh "✅ Done boss" bolo
`;

// ==========================================
// GROQ ENGINE (Super Fast)
// ==========================================
async function askEngine(userMessage) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.GROQ_KEY}`
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: IRONMAN_STYLE },
        { role: 'user', content: userMessage }
      ]
    })
  });
  
  if (!response.ok) {
    const err = await response.text();
    console.log('Groq Error:', err);
    throw new Error('Engine fail');
  }
  
  const data = await response.json();
  return data.choices?.[0]?.message?.content || 'Kuch samajh nahi aaya boss.';
}

// ==========================================
// REPLY LOGIC
// ==========================================
async function ironManReply(userMessage) {
  const lower = userMessage.toLowerCase();

  // SAVE MEMORY
  if (lower.includes('yaad rakho')) {
    let content = userMessage.replace(/yaad rakho[:\s]*/i, '').trim();
    if (!content) return 'Kya yaad rakhna hai boss?';
    memories.push({ id: Date.now(), text: content });
    return `✅ Done boss! Yaad rakh liya: "${content}"`;
  }

  // DELETE MEMORY
  if (lower.includes('delete') || lower.includes('bhool')) {
    let keyword = userMessage.replace(/delete[:\s]*/i, '').replace(/bhool[:\s]*/i, '').replace(/jao[:\s]*/i, '').trim();
    if (!keyword) return 'Kya delete karna hai boss?';
    const before = memories.length;
    memories = memories.filter(m => !m.text.toLowerCase().includes(keyword.toLowerCase()));
    const removed = before - memories.length;
    return removed > 0 ? `🗑️ ${removed} memory delete kar di boss.` : `Kuch nahi mila "${keyword}" ke liye boss.`;
  }

  // SHOW MEMORY
  if (lower.includes('memory') || lower.includes('kya yaad')) {
    if (memories.length === 0) return 'Abhi koi memory nahi hai boss.';
    let list = `Yeh sab yaad hai boss:\n\n`;
    memories.forEach((m, i) => { list += `${i + 1}. ${m.text}\n`; });
    return list;
  }

  // NORMAL CHAT
  try { 
    return await askEngine(userMessage); 
  } catch { 
    return 'Engine busy hai boss, thodi der baad try karo.'; 
  }
}

// ==========================================
// API ROUTES
// ==========================================
app.post('/api/chat', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message bhejo boss!' });
  const reply = await ironManReply(message);
  res.json({ assistant: 'IronMan', reply });
});

app.get('/', (req, res) => {
  res.json({ status: 'IronMan online hai boss! 🤖', memories: memories.length, engine: 'Groq Fast' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🤖 IronMan online: ${PORT}`));
