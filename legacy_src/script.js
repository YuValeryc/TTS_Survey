// --- CẤU HÌNH CẦN ĐIỀN ---
const SUPABASE_URL = 'https://opnfgwcwysmnhouiqcwe.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wbmZnd2N3eXNtbmhvdWlxY3dlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ2NDU0NDgsImV4cCI6MjA4MDIyMTQ0OH0.vGzWdb-AWAOSEC8DwuFdz9VmvG9cjRLhjRxtsQ48hDA';
const API_KEY = ""; // Bắt buộc phải là chuỗi rỗng

// Danh sách link quà tặng (Sửa tùy ý)
const REWARD_LINKS = [
    { name: "Bộ Dataset Voice Mẫu (Google)", url: "https://google.com" },
    { name: "Ebook AI Voice 2025 (Bing)", url: "https://bing.com" }
];

// --- KHỞI TẠO ---
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let state = {
    sessionId: crypto.randomUUID(), // Tạo ID phiên làm việc mới
    samples: [],
    currentIndex: 0,
    answers: []
};

// DOM Elements
const views = {
    loading: document.getElementById('loading-screen'),
    landing: document.getElementById('landing-screen'),
    survey: document.getElementById('survey-screen'),
    end: document.getElementById('end-screen')
};

// --- LOGIC CHÍNH ---

async function initApp() {
    // 1. KIỂM TRA LOCALSTORAGE: Nếu đã hoàn thành, hiện quà luôn
    if (localStorage.getItem('survey_completed') === 'true') {
        views.loading.classList.add('hidden');
        finishSurvey(); // Nhảy cóc đến màn hình kết thúc
        return;
    }

    try {
        // Lấy 20 mẫu ngẫu nhiên từ Supabase (RPC function)
        const { data, error } = await supabase.rpc('get_random_samples', { limit_count: 20 });

        if (error) throw error;
        if (!data || data.length === 0) {
            // Thay vì alert, dùng console.error để tránh chặn người dùng
            console.error("Lỗi: Không tìm thấy dữ liệu audio trong Database! Vui lòng kiểm tra câu lệnh SQL.");
            views.loading.innerHTML = "<p class='text-red-400'>LỖI: Không tìm thấy dữ liệu audio (0/20). Vui lòng nạp data vào Supabase.</p>";
            return;
        }

        state.samples = data;
        views.loading.classList.add('hidden');
        views.landing.classList.remove('hidden');
        renderStars(); // Vẽ sẵn giao diện sao
    } catch (err) {
        console.error("LỖI KẾT NỐI SUPABASE:", err);
        views.loading.innerHTML = `<p class='text-red-400'>LỖI KẾT NỐI: ${err.message || 'Không thể kết nối API.'}</p>`;
    }
}

function startSurvey() {
    views.landing.classList.add('hidden');
    views.survey.classList.remove('hidden');
    loadQuestion(0);
}

function loadQuestion(index) {
    const sample = state.samples[index];
    if (!sample) return finishSurvey();

    // Dừng tất cả audio đang phát
    document.getElementById('main-audio').pause();
    document.getElementById('ref-audio').pause();

    // Reset inputs
    document.getElementById('mos-input').value = 0;
    updateStars(0);
    document.getElementById('smos-input').value = 5; // Mặc định SMOS là 5
    document.getElementById('smos-value').innerText = "5"; // Mặc định hiển thị là 5

    // Update UI Info
    document.getElementById('current-index').innerText = index + 1;
    // Cập nhật Progress Bar (cộng thêm 1 cho index hiện tại)
    document.getElementById('progress-bar').style.width = `${((index) / state.samples.length) * 100}%`;

    // Audio Player
    const mainAudio = document.getElementById('main-audio');
    mainAudio.src = sample.file_url;
    mainAudio.load();

    // Xử lý Logic TTS (Blind Test)
    const smosSection = document.getElementById('smos-section');
    const refAudio = document.getElementById('ref-audio');
    const isTTS = sample.type === 'TTS';

    if (isTTS) {
        // Hiện phần so sánh SMOS
        smosSection.classList.remove('hidden');
        if (sample.reference_url) {
            refAudio.style.display = 'block';
            refAudio.src = sample.reference_url;
            refAudio.load();
        } else {
            // Nếu là TTS nhưng thiếu link gốc, ẩn ref audio
            refAudio.style.display = 'none';
        }
    } else {
        // Ẩn phần so sánh SMOS nếu là giọng gốc
        smosSection.classList.add('hidden');
        refAudio.pause();
    }
}

async function submitAnswer() {
    const mosScore = parseInt(document.getElementById('mos-input').value);

    // KHÔNG dùng alert(), dùng console.log để tránh chặn người dùng
    if (mosScore === 0) {
        document.getElementById('next-btn').innerHTML = 'Vui lòng đánh giá MOS trước!';
        setTimeout(() => {
            document.getElementById('next-btn').innerHTML = 'Tiếp theo <i class="fa-solid fa-arrow-right ml-2"></i>';
        }, 1500);
        return;
    }

    const currentSample = state.samples[state.currentIndex];
    const isTTS = currentSample.type === 'TTS';
    let smosScore = null;

    if (isTTS) {
        smosScore = parseInt(document.getElementById('smos-input').value);
    }

    // Hiệu ứng Loading nút
    const btn = document.getElementById('next-btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang lưu...';
    btn.disabled = true;

    try {
        // Gửi kết quả lên Supabase
        const { error } = await supabase
            .from('survey_responses')
            .insert({
                session_id: state.sessionId,
                sample_id: currentSample.id,
                mos_score: mosScore,
                smos_score: smosScore
            });

        if (error) throw error;

        // Next Question
        state.currentIndex++;
        if (state.currentIndex < state.samples.length) {
            loadQuestion(state.currentIndex);
        } else {
            finishSurvey();
        }
    } catch (err) {
        console.error("Lỗi gửi đánh giá:", err);
        btn.innerHTML = 'Lỗi gửi (F5 và thử lại)';
    } finally {
        // Đặt lại trạng thái nút (Nếu chưa chuyển trang)
        if (state.currentIndex < state.samples.length) {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    }
}

function finishSurvey() {
    // 1. LƯU LẠI: Đánh dấu là đã làm xong
    localStorage.setItem('survey_completed', 'true');

    // Cập nhật progress bar 100%
    document.getElementById('progress-bar').style.width = '100%';

    views.landing.classList.add('hidden');
    views.survey.classList.add('hidden');
    views.end.classList.remove('hidden');

    // Bắn pháo hoa
    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });

    // Render Link quà
    const rewardList = document.getElementById('reward-list');
    rewardList.innerHTML = REWARD_LINKS.map(link => `
        <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="block p-4 bg-slate-800 rounded-lg hover:bg-slate-700 transition border border-slate-700 flex justify-between items-center group">
            <span class="text-white font-medium group-hover:text-indigo-400 transition">${link.name}</span>
            <i class="fa-solid fa-download text-slate-500 group-hover:text-white"></i>
        </a>
    `).join('');

    // Nút Reset
    let resetBtn = document.getElementById('reset-btn');
    if (!resetBtn) {
        resetBtn = document.createElement('button');
        resetBtn.id = 'reset-btn';
        resetBtn.className = "mt-6 text-sm text-slate-500 hover:text-white underline";
        resetBtn.innerText = "Xóa lịch sử & Làm lại khảo sát";
        resetBtn.onclick = resetSurvey;
        document.getElementById('end-screen').appendChild(resetBtn);
    }
}

function resetSurvey() {
    localStorage.removeItem('survey_completed'); // Xóa dấu đã làm xong
    location.reload(); // Tải lại trang
}


// --- TÍNH NĂNG GEMINI AI PHÂN TÍCH ---

async function analyzeResults() {
    const analyzeBtn = document.getElementById('analyze-btn');
    const analysisOutput = document.getElementById('analysis-output');
    const analysisText = document.getElementById('analysis-text');

    analyzeBtn.disabled = true;
    analysisOutput.classList.remove('hidden');
    analysisText.innerHTML = '<div class="flex items-center text-indigo-400"><i class="fa-solid fa-spinner fa-spin mr-2"></i> Đang gửi dữ liệu đến Gemini để phân tích...</div>';

    try {
        // 1. Lấy dữ liệu thống kê thô từ Supabase (cần JOIN)
        // Lấy tất cả các kết quả khảo sát đã được lưu
        const { data: responses, error: responseError } = await supabase
            .from('survey_responses')
            .select(`
                mos_score,
                smos_score,
                audio_samples (type)
            `);

        if (responseError) throw responseError;

        // 2. Tính toán thống kê cơ bản
        if (!responses || responses.length === 0) {
            analysisText.innerHTML = '<p class="text-red-400">Không có dữ liệu đánh giá nào trong Database để phân tích.</p>';
            return;
        }

        const totalResponses = responses.length;
        const totalSessions = new Set(responses.map(r => r.session_id)).size;

        let mosSum = 0;
        let smosSum = 0;
        let smosCount = 0;

        responses.forEach(r => {
            mosSum += r.mos_score;
            if (r.audio_samples.type === 'TTS' && r.smos_score !== null) {
                smosSum += r.smos_score;
                smosCount++;
            }
        });

        const avgMos = (mosSum / totalResponses).toFixed(2);
        const avgSmOS = smosCount > 0 ? (smosSum / smosCount).toFixed(2) : 'N/A';

        // 3. Chuẩn bị prompt cho Gemini
        const systemPrompt = "Bạn là chuyên gia phân tích chất lượng giọng nói (MOS/SMOS) bằng tiếng Việt. Dựa trên dữ liệu thô cung cấp, hãy viết một bản tóm tắt ngắn (3-4 câu) về chất lượng chung của dataset. Đánh giá tính tự nhiên (MOS) và độ giống (SMOS). Sử dụng ngôn ngữ chuyên nghiệp và khuyến khích người dùng tiếp tục thu thập dữ liệu.";

        const userQuery = `Dữ liệu phân tích sơ bộ: 
- Tổng số phiếu đánh giá (lượt chấm): ${totalResponses}
- Tổng số người tham gia (Session): ${totalSessions}
- Điểm MOS trung bình toàn bộ (Giọng thật & AI): ${avgMos}
- Điểm SMOS trung bình (Chỉ cho giọng AI): ${avgSmOS} (tính trên ${smosCount} phiếu).
Phân tích các số liệu trên. Nếu điểm MOS dưới 3.5, hãy nhận xét rằng chất lượng còn cần cải thiện.`;

        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${API_KEY}`;

        // Retry logic for API call (Exponential Backoff)
        const maxRetries = 3;
        let response = null;
        for (let i = 0; i < maxRetries; i++) {
            try {
                response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: userQuery }] }],
                        systemInstruction: { parts: [{ text: systemPrompt }] },
                    })
                });
                if (response.status === 429) { // Too many requests
                    await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
                    continue;
                }
                if (response.ok) break;
            } catch (error) {
                if (i === maxRetries - 1) throw error;
            }
        }

        if (!response || !response.ok) throw new Error("Lỗi API Gemini: Không nhận được phản hồi.");

        const result = await response.json();
        const generatedText = result.candidates?.[0]?.content?.parts?.[0]?.text || "Không thể tạo bản phân tích.";

        // 4. Hiển thị kết quả
        analysisText.innerHTML = generatedText.replace(/\n/g, '<br>');


    } catch (err) {
        console.error("LỖI PHÂN TÍCH GEMINI:", err);
        analysisText.innerHTML = `<p class="text-red-400">Lỗi: ${err.message || 'Không thể kết nối đến máy chủ AI.'}</p>`;
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = '✨ Phân tích Đánh giá Sơ bộ (Gemini AI)';
    }
}

// --- UI HELPERS ---
function renderStars() {
    const container = document.getElementById('mos-container');
    let html = '';
    for (let i = 1; i <= 5; i++) {
        html += `<i class="fa-solid fa-star star-btn" data-value="${i}" onclick="selectStar(${i})"></i>`;
    }
    container.innerHTML = html;
}

function selectStar(value) {
    document.getElementById('mos-input').value = value;
    updateStars(value);
}

function updateStars(value) {
    const stars = document.querySelectorAll('.star-btn');
    stars.forEach(star => {
        const starVal = parseInt(star.getAttribute('data-value'));
        if (starVal <= value) {
            star.classList.add('active');
        } else {
            star.classList.remove('active');
        }
    });
}

// SMOS Slider Logic
document.getElementById('smos-input').addEventListener('input', (e) => {
    document.getElementById('smos-value').innerText = e.target.value;
});

// Chạy app khi load
initApp();
window.selectStar = selectStar;
window.startSurvey = startSurvey;
window.submitAnswer = submitAnswer;
window.resetSurvey = resetSurvey;
window.analyzeResults = analyzeResults; // Thêm hàm này để HTML gọi