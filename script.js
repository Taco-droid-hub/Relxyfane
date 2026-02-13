// Konfigurasi OpenRouter
const OPENROUTER_API_KEY = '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';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// State
let currentLanguage = 'id';
let refinementHistory = [];

// DOM Elements
const userPrompt = document.getElementById('userPrompt');
const generateBtn = document.getElementById('generateBtn');
const resultArea = document.getElementById('resultArea');
const copyBtn = document.getElementById('copyBtn');
const downloadBtn = document.getElementById('downloadBtn');
const loadingOverlay = document.getElementById('loadingOverlay');
const langBtns = document.querySelectorAll('.lang-btn');
const tabBtns = document.querySelectorAll('.tab-btn');
const historyList = document.getElementById('historyList');

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    loadHistory();
});

function initEventListeners() {
    // Generate button
    generateBtn.addEventListener('click', handleGenerate);
    
    // Copy button
    copyBtn.addEventListener('click', handleCopy);
    
    // Download button
    downloadBtn.addEventListener('click', handleDownload);
    
    // Language switch
    langBtns.forEach(btn => {
        btn.addEventListener('click', () => switchLanguage(btn));
    });
    
    // Tabs
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn));
    });
    
    // Enable/disable buttons based on input
    userPrompt.addEventListener('input', () => {
        generateBtn.disabled = !userPrompt.value.trim();
    });
}

// Switch Language
function switchLanguage(selectedBtn) {
    langBtns.forEach(btn => btn.classList.remove('active'));
    selectedBtn.classList.add('active');
    currentLanguage = selectedBtn.dataset.lang;
    
    // Update placeholder dan hint berdasarkan bahasa
    const hintElements = document.querySelectorAll('.hint');
    if (currentLanguage === 'id') {
        userPrompt.placeholder = 'Contoh: gambar kucing...';
        hintElements[0].textContent = 'Tulis prompt yang ingin diperdetail';
        hintElements[1].textContent = 'AI telah memperdetail prompt-mu';
    } else {
        userPrompt.placeholder = 'Example: cat image...';
        hintElements[0].textContent = 'Write your prompt to refine';
        hintElements[1].textContent = 'AI has refined your prompt';
    }
}

// Switch Tab
function switchTab(selectedBtn) {
    tabBtns.forEach(btn => btn.classList.remove('active'));
    selectedBtn.classList.add('active');
    
    const tabId = selectedBtn.dataset.tab;
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    document.getElementById(tabId).classList.add('active');
}

// Handle Generate dengan OpenRouter
async function handleGenerate() {
    const prompt = userPrompt.value.trim();
    if (!prompt) return;
    
    // Disable buttons dan show loading
    generateBtn.disabled = true;
    copyBtn.disabled = true;
    downloadBtn.disabled = true;
    loadingOverlay.classList.remove('hidden');
    
    try {
        const systemPrompt = currentLanguage === 'id' 
            ? 'Kamu adalah AI yang TUGASNYA HANYA MEMPERDETAIL PROMPT. JANGAN MENJAWAB PERTANYAAN. JANGAN MEMBERI INFORMASI TAMBAHAN. JANGAN MENGGUBAH INTENT ASLI. Tugasmu: Ambil prompt user yang masih kurang jelas, lalu buat menjadi SANGAT DETAIL dan DESKRIPTIF. Perkaya dengan detail visual, konteks, suasana, pencahayaan, sudut pandang, gaya artistik. Hasilkan HANYA prompt yang sudah diperdetail, tanpa kata-kata tambahan apapun.'
            : 'You are an AI whose ONLY TASK IS TO DETAIL PROMPTS. DO NOT ANSWER QUESTIONS. DO NOT ADD EXTRA INFORMATION. DO NOT CHANGE ORIGINAL INTENT. Your task: Take unclear user prompts and make them VERY DETAILED and DESCRIPTIVE. Enrich with visual details, context, atmosphere, lighting, perspective, artistic style. Output ONLY the detailed prompt, no additional words.';
        
        const response = await fetch(OPENROUTER_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'HTTP-Referer': window.location.href,
                'X-Title': 'Prompt Refiner AI'
            },
            body: JSON.stringify({
                model: 'arcee-ai/trinity-large-preview:free',
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    {
                        role: 'user',
                        content: `Perdetail prompt ini: "${prompt}"`
                    }
                ],
                temperature: 0.7,
                max_tokens: 500
            })
        });
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }
        
        const data = await response.json();
        const refinedPrompt = data.choices[0].message.content.trim();
        
        // Tampilkan hasil
        resultArea.innerHTML = refinedPrompt;
        resultArea.classList.remove('placeholder');
        
        // Enable buttons
        copyBtn.disabled = false;
        downloadBtn.disabled = false;
        
        // Simpan ke history
        addToHistory(prompt, refinedPrompt);
        
    } catch (error) {
        console.error('Error:', error);
        resultArea.innerHTML = currentLanguage === 'id' 
            ? '⚠️ Gagal memperdetail prompt. Silakan coba lagi.'
            : '⚠️ Failed to refine prompt. Please try again.';
    } finally {
        // Enable generate button dan hide loading
        generateBtn.disabled = false;
        loadingOverlay.classList.add('hidden');
    }
}

// Handle Copy
async function handleCopy() {
    const text = resultArea.innerText;
    if (text && !text.includes('Hasil refined') && !text.includes('Gagal') && !text.includes('Failed')) {
        try {
            await navigator.clipboard.writeText(text);
            
            // Visual feedback
            const originalText = copyBtn.innerHTML;
            copyBtn.innerHTML = `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20 6L9 17L4 12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                Tersalin!
            `;
            
            setTimeout(() => {
                copyBtn.innerHTML = originalText;
            }, 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    }
}

// Handle Download TXT
function handleDownload() {
    const text = resultArea.innerText;
    if (text && !text.includes('Hasil refined') && !text.includes('Gagal') && !text.includes('Failed')) {
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `refined-prompt-${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

// Add to History
function addToHistory(original, refined) {
    const historyItem = {
        id: Date.now(),
        original: original.substring(0, 50) + (original.length > 50 ? '...' : ''),
        refined: refined.substring(0, 80) + (refined.length > 80 ? '...' : ''),
        timestamp: new Date().toLocaleString(),
        language: currentLanguage
    };
    
    refinementHistory.unshift(historyItem);
    
    // Hanya simpan 10 item terakhir
    if (refinementHistory.length > 10) {
        refinementHistory.pop();
    }
    
    saveHistory();
    renderHistory();
}

// Save to localStorage
function saveHistory() {
    localStorage.setItem('refinementHistory', JSON.stringify(refinementHistory));
}

// Load from localStorage
function loadHistory() {
    const saved = localStorage.getItem('refinementHistory');
    if (saved) {
        refinementHistory = JSON.parse(saved);
        renderHistory();
    }
}

// Render History
function renderHistory() {
    if (!historyList) return;
    
    if (refinementHistory.length === 0) {
        historyList.innerHTML = `
            <div class="empty-history">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#666" stroke-width="1.5">
                    <circle cx="12" cy="12" r="10" stroke="currentColor"/>
                    <path d="M12 6V12L16 14" stroke="currentColor"/>
                </svg>
                <p>${currentLanguage === 'id' ? 'Belum ada history refinements' : 'No refinement history yet'}</p>
            </div>
        `;
        return;
    }
    
    let html = '<div class="history-items">';
    refinementHistory.forEach(item => {
        html += `
            <div class="history-item" onclick="loadHistoryPrompt('${item.id}')">
                <div class="history-original">📝 ${item.original}</div>
                <div class="history-refined">✨ ${item.refined}</div>
                <div class="history-time">🕐 ${item.timestamp}</div>
            </div>
        `;
    });
    html += '</div>';
    
    historyList.innerHTML = html;
}

// Load prompt from history
window.loadHistoryPrompt = function(id) {
    const item = refinementHistory.find(i => i.id == id);
    if (item) {
        userPrompt.value = item.original.replace('...', '');
        resultArea.innerHTML = item.refined.replace('...', '');
        resultArea.classList.remove('placeholder');
        copyBtn.disabled = false;
        downloadBtn.disabled = false;
    }
}

// Tambahan: Auto-resize textarea
userPrompt.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
});

// Welcome message
console.log('✨ Prompt Refiner AI - OpenRouter Integration Ready');