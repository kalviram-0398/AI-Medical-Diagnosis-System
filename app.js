/**
 * Nexus MedAI - Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // Backend API URL
    const API_URL = 'http://localhost:8000/analyze';

    // UI Elements
    const analyzeBtn = document.getElementById('analyze-btn');
    const clearBtn = document.querySelector('.clear-btn');
    const statusText = document.getElementById('status-text');
    const loadMockBtn = document.getElementById('load-mock-btn');
    const exportPdfBtn = document.getElementById('export-pdf-btn');
    
    // Inputs
    const fDemographics = document.getElementById('patient-demographics');
    const fSymptoms = document.getElementById('symptoms');
    const fLabs = document.getElementById('labs');

    // Toggles
    const comorbidityToggles = document.querySelectorAll('.pill-toggle');
    
    // File Upload Elements
    const dropzone = document.getElementById('image-dropzone');
    const fileInput = document.getElementById('file-input');
    const filePreview = document.getElementById('file-preview');
    const fileNameDisplay = document.getElementById('file-name');
    const fileSizeDisplay = document.getElementById('file-size');
    const removeFileBtn = document.getElementById('remove-file');

    // States
    const stateEmpty = document.getElementById('empty-state');
    const stateLoading = document.getElementById('loading-state');
    const stateResults = document.getElementById('analysis-results');

    // Result Containers
    const containerAlerts = document.getElementById('critical-alerts');
    const containerTopDx = document.getElementById('top-diagnosis');
    const containerDiffList = document.getElementById('diagnoses-list');
    const containerRecs = document.getElementById('recommendation-list');

    let currentImagingData = null; // Store base64 or file ref

    // --- Comorbidity Toggles ---
    comorbidityToggles.forEach(toggle => {
        toggle.addEventListener('click', () => {
            toggle.classList.toggle('active');
        });
    });

    // --- File Dropzone Logic ---
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFileUpload(e.target.files[0]);
        }
    });

    removeFileBtn.addEventListener('click', () => {
        currentImagingData = null;
        fileInput.value = '';
        dropzone.style.display = 'block';
        filePreview.style.display = 'none';
    });

    function handleFileUpload(file) {
        if (!file.type.startsWith('image/')) {
            alert('Please upload a valid image file (JPEG, PNG).');
            return;
        }

        fileNameDisplay.textContent = file.name;
        fileSizeDisplay.textContent = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
        
        const reader = new FileReader();
        reader.onload = (e) => {
            currentImagingData = e.target.result; // base64
            dropzone.style.display = 'none';
            filePreview.style.display = 'flex';
        };
        reader.readAsDataURL(file);
    }

    // --- Core Action Buttons ---
    analyzeBtn.addEventListener('click', runNeuralAnalysis);
    
    clearBtn.addEventListener('click', resetForm);

    loadMockBtn.addEventListener('click', () => {
        fDemographics.value = "74y/o Female, HR: 105, O2 Sat: 88%";
        fSymptoms.value = "Productive cough, fever, and progressively worsening shortness of breath over 3 days.";
        fLabs.value = "WBC: 15.2 (High), CRP: 120 (High)";
        
        // Mock Toggles
        comorbidityToggles.forEach(t => t.classList.remove('active'));
        document.querySelector('[data-value="COPD"]').classList.add('active');
        document.querySelector('[data-value="Hypertension"]').classList.add('active');

        // Mock Image
        currentImagingData = "mock_xray_data";
        fileNameDisplay.textContent = "chest_ap_view.jpg";
        fileSizeDisplay.textContent = "1.8 MB";
        dropzone.style.display = 'none';
        filePreview.style.display = 'flex';
    });

    exportPdfBtn.addEventListener('click', () => {
        const element = document.getElementById('results-container');
        const opt = {
            margin:       0.5,
            filename:     'Nexus_Clinical_Report.pdf',
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2 },
            jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
        };
        
        // Hide scrollbars temporarily for print
        element.style.overflow = 'visible';
        html2pdf().set(opt).from(element).save().then(() => {
            element.style.overflow = 'auto'; // restore
        });
    });

    function resetForm() {
        fDemographics.value = ''; fSymptoms.value = ''; fLabs.value = '';
        comorbidityToggles.forEach(t => t.classList.remove('active'));
        removeFileBtn.click(); // resets file UI
        setViewState('empty');
    }

    // --- Analysis Logic ---
    async function runNeuralAnalysis() {
        // Gather structured history
        const activeComorbidities = Array.from(document.querySelectorAll('.pill-toggle.active')).map(t => t.getAttribute('data-value'));

        const payload = {
            demographics: fDemographics.value.trim(),
            symptoms: fSymptoms.value.trim(),
            labs: fLabs.value.trim(),
            structured_history: activeComorbidities,
            imaging_data: currentImagingData ? "image_present" : "" // Send flag to avoid huge payload
        };

        if (!payload.symptoms && !payload.labs && !payload.demographics && !payload.imaging_data) {
            alert("No clinical data provided. Please enter parameters or upload imaging.");
            return;
        }

        setViewState('loading');
        
        try {
            // Local JS Simulation instead of Python Backend
            await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate inference latency

            const textToAnalyze = `${payload.demographics} ${payload.symptoms} ${payload.labs} ${payload.structured_history.join(' ')}`.toLowerCase();
            
            let results = {
                criticalAlerts: [],
                diagnoses: [],
                recommendations: []
            };

            // Scenario 3: Imaging - Pneumonia
            if (payload.imaging_data === "image_present" || textToAnalyze.includes("cough")) {
                const isHighRisk = textToAnalyze.includes("copd") || textToAnalyze.includes("smoker") || textToAnalyze.includes("immunocompromised");
                let reasoning = "Radiographic evidence reveals right lower lobe consolidation consistent with infectious etiology.";
                if (isHighRisk) reasoning += " Patient possesses significant comorbidities extending risk profile.";
                
                results.criticalAlerts.push({
                    type: "Respiratory Alert",
                    description: "Evidence of significant lobar consolidation. Monitor oxygen saturation closely."
                });
                results.diagnoses = [
                    { name: "Community-Acquired Pneumonia (CAP)", confidence: payload.imaging_data ? 92 : 75, reasoning: reasoning },
                    { name: "Acute Exacerbation of COPD", confidence: textToAnalyze.includes("copd") ? 68 : 30, reasoning: "Underlying chronic lung disease exacerbation." },
                    { name: "Pulmonary Edema", confidence: 25, reasoning: "Less likely given clinical presentation, but differential to consider in imaging." }
                ];
                results.recommendations = [
                    "Initiate empiric antibiotics covering typical/atypical respiratory pathogens.",
                    "Supplemental O2 to maintain saturations >92%.",
                    "Sputum culture and gram stain prior to antibiotics if productive.",
                    "Consider admission based on CURB-65 criteria."
                ];
            } 
            // Scenario 1: Acute Myocardial Infarction
            else if (textToAnalyze.includes("chest pain") || textToAnalyze.includes("troponin") || textToAnalyze.includes("diaphoresis")) {
                results.criticalAlerts.push({
                    type: "Cardiac Event Alert",
                    description: "Immediate risk of Acute Myocardial Infarction. Evaluate STAT for reperfusion therapy capability."
                });
                results.diagnoses = [
                    { name: "Acute Myocardial Infarction (STEMI/NSTEMI)", confidence: 94, reasoning: "Classic anginal symptoms with elevated cardiac biomarkers indicating myocardial necrosis." },
                    { name: "Unstable Angina", confidence: 65, reasoning: "Similar presentation but without early biomarker elevation. Requires active surveillance." },
                    { name: "Pulmonary Embolism", confidence: 30, reasoning: "Can present with sudden chest pain and shortness of breath." }
                ];
                results.recommendations = [
                    "STAT 12-lead ECG to rule in/out STEMI.",
                    "Administer Aspirin 324mg (chewed) unless contraindicated.",
                    "Consult Cardiology immediately.",
                    "Serial Troponin I every 3-6 hours."
                ];
            } 
            // Scenario 2: Sepsis
            else if (textToAnalyze.includes("fever") && (textToAnalyze.includes("confusion") || textToAnalyze.includes("hypotension") || textToAnalyze.includes("lactate"))) {
                results.criticalAlerts.push({
                    type: "Sepsis Protocol",
                    description: "Patient meets SIRS criteria. High risk of severe sepsis/septic shock. Initiate 1-hour sepsis bundle."
                });
                results.diagnoses = [
                    { name: "Sepsis", confidence: 88, reasoning: "Fever, altered mental status, and abnormal hemodynamics point to systemic infection." },
                    { name: "Urinary Tract Infection", confidence: 55, reasoning: "Common source of sepsis in older demographics." }
                ];
                results.recommendations = [
                    "Draw blood cultures STAT (before antibiotics).",
                    "Administer broad-spectrum IV antibiotics.",
                    "Administer 30 mL/kg crystalloid fluid for hypotension.",
                    "Measure serum lactate."
                ];
            } 
            // Fallback
            else {
                results.diagnoses = [
                    { name: "Further evaluation required", confidence: 45, reasoning: "Clinical data provided is non-specific. Needs more detailed history or symptom description." }
                ];
                results.recommendations = [
                    "Obtain a more comprehensive History of Present Illness (HPI).",
                    "Perform a complete physical examination.",
                    "Consider basic labs (CBC, BMP) if not already drawn."
                ];
            }

            populateResults(results);
            setViewState('results');
        } catch (error) {
            console.error("Diagnostic Engine error:", error);
            alert("Analysis failed. Core logic error.");
            setViewState('empty');
        }
    }

    function setViewState(state) {
        stateEmpty.classList.add('hidden');
        stateLoading.classList.add('hidden');
        stateResults.classList.add('hidden');
        analyzeBtn.disabled = false;
        
        if (state === 'empty') {
            stateEmpty.classList.remove('hidden');
            statusText.textContent = "Ready for Input";
            analyzeBtn.innerHTML = '<span>Initiate Diagnostic Synthesis</span><i class="fa-solid fa-microchip"></i>';
        } else if (state === 'loading') {
            stateLoading.classList.remove('hidden');
            statusText.textContent = "Analyzing...";
            analyzeBtn.disabled = true;
            analyzeBtn.innerHTML = '<span>Processing Multimodal Data...</span><i class="fa-solid fa-spinner fa-spin"></i>';
        } else if (state === 'results') {
            stateResults.classList.remove('hidden');
            statusText.textContent = "Analysis Complete";
            analyzeBtn.innerHTML = '<span>Refresh Assessment</span><i class="fa-solid fa-rotate-right"></i>';
        }
    }

    function populateResults(data) {
        // Alerts
        containerAlerts.innerHTML = '';
        if (data.criticalAlerts && data.criticalAlerts.length > 0) {
            data.criticalAlerts.forEach(alert => {
                const el = document.createElement('div');
                el.className = 'clinical-alert';
                el.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i><div><h4>${escapeHTML(alert.type)}</h4><p>${escapeHTML(alert.description)}</p></div>`;
                containerAlerts.appendChild(el);
            });
        }

        // Diagnoses
        containerTopDx.innerHTML = '';
        containerDiffList.innerHTML = '';
        
        if (data.diagnoses && data.diagnoses.length > 0) {
            const sorted = [...data.diagnoses].sort((a,b) => b.confidence - a.confidence);
            const primary = sorted[0];
            
            containerTopDx.innerHTML = `
                <div class="match-header">
                    <span class="match-score">${primary.confidence}% Confidence</span>
                </div>
                <h4 class="dx-title">${escapeHTML(primary.name)}</h4>
                <p class="dx-desc">${escapeHTML(primary.reasoning)}</p>
            `;

            for (let i = 1; i < sorted.length; i++) {
                const dx = sorted[i];
                const el = document.createElement('div');
                el.className = 'diff-item';
                el.innerHTML = `
                    <div class="left">
                        <span class="name">${escapeHTML(dx.name)}</span>
                        <span class="reason" title="${escapeHTML(dx.reasoning)}">${escapeHTML(dx.reasoning)}</span>
                    </div>
                    <span class="conf">${dx.confidence}%</span>
                `;
                containerDiffList.appendChild(el);
            }
        }

        // Recomendations
        containerRecs.innerHTML = '';
        if (data.recommendations && data.recommendations.length > 0) {
            data.recommendations.forEach(rec => {
                const li = document.createElement('li');
                li.innerHTML = `<span>${escapeHTML(rec)}</span>`;
                containerRecs.appendChild(li);
            });
        }
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({'&': '&amp;','<': '&lt;','>': '&gt;',"'": '&#39;','"': '&quot;'}[tag] || tag)
        );
    }
});
