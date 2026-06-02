document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const previewContainer = document.getElementById('preview-container');
    const imagePreviewGrid = document.getElementById('image-preview-grid');
    const fileCountText = document.getElementById('file-count-text');
    const removeImageBtn = document.getElementById('remove-image');
    const addMoreBtn = document.getElementById('add-more-btn');
    
    const extractBtn = document.getElementById('extract-btn');
    const languageSelect = document.getElementById('language-select');
    
    const progressSection = document.getElementById('progress-section');
    const progressText = document.getElementById('progress-text');
    const progressFill = document.getElementById('progress-fill');
    
    const resultText = document.getElementById('result-text');
    const copyBtn = document.getElementById('copy-btn');
    const downloadBtn = document.getElementById('download-btn');

    let currentFiles = [];

    // --- File Upload Handling ---

    // Click to upload
    dropZone.addEventListener('click', () => {
        fileInput.click();
    });

    addMoreBtn.addEventListener('click', () => {
        fileInput.click();
    });

    // Drag and drop
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        
        if (e.dataTransfer.files.length > 0) {
            handleFiles(e.dataTransfer.files);
        }
    });

    // File input change
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFiles(e.target.files);
        }
    });

    function handleFiles(files) {
        const newFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
        
        if (newFiles.length === 0) {
            alert('দয়া করে শুধুমাত্র ছবি (Image) আপলোড করুন।');
            return;
        }

        currentFiles = [...currentFiles, ...newFiles];
        updatePreview();
    }

    function updatePreview() {
        if (currentFiles.length === 0) {
            dropZone.style.display = 'flex';
            previewContainer.style.display = 'none';
            extractBtn.disabled = true;
            
            resultText.value = '';
            copyBtn.disabled = true;
            downloadBtn.disabled = true;
            progressSection.style.display = 'none';
            return;
        }

        imagePreviewGrid.innerHTML = '';
        
        currentFiles.forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const div = document.createElement('div');
                div.className = 'image-preview-item';
                div.innerHTML = `<img src="${e.target.result}" alt="Preview ${index + 1}">`;
                imagePreviewGrid.appendChild(div);
            };
            reader.readAsDataURL(file);
        });

        fileCountText.textContent = `${currentFiles.length} টি ছবি নির্বাচিত`;

        dropZone.style.display = 'none';
        previewContainer.style.display = 'flex';
        extractBtn.disabled = false;
        
        // Reset previous results when new images are added
        resultText.value = '';
        copyBtn.disabled = true;
        downloadBtn.disabled = true;
        progressSection.style.display = 'none';
    }

    // Remove All Images
    removeImageBtn.addEventListener('click', () => {
        currentFiles = [];
        fileInput.value = '';
        updatePreview();
    });

    // --- OCR Handling ---

    extractBtn.addEventListener('click', async () => {
        if (currentFiles.length === 0) return;

        const selectedLang = languageSelect.value;
        
        // UI Updates for loading
        extractBtn.disabled = true;
        removeImageBtn.disabled = true;
        addMoreBtn.disabled = true;
        languageSelect.disabled = true;
        progressSection.style.display = 'block';
        resultText.value = '';
        copyBtn.disabled = true;
        downloadBtn.disabled = true;

        progressFill.style.backgroundColor = "var(--primary-color)";
        progressFill.style.width = "0%";
        progressText.textContent = "শুরু হচ্ছে...";

        try {
            let combinedText = "";
            const totalFiles = currentFiles.length;

            progressText.textContent = "ইঞ্জিন ও ভাষার ডেটা লোড হচ্ছে...";
            const worker = await Tesseract.createWorker(selectedLang, 1, {
                logger: m => {
                    if (m.status === 'recognizing text') {
                        // Calculate overall progress across multiple files manually below
                    } else if (m.status.includes('loading') || m.status.includes('loaded') || m.status === 'initializing api') {
                        progressFill.style.width = "5%";
                    }
                }
            });
            
            for (let i = 0; i < totalFiles; i++) {
                progressText.textContent = `ছবি বিশ্লেষণ করা হচ্ছে (${i + 1}/${totalFiles})...`;
                
                // Base progress logic for files
                const baseProgress = 5 + ((i / totalFiles) * 95);
                progressFill.style.width = `${baseProgress}%`;

                const { data: { text } } = await worker.recognize(currentFiles[i]);
                
                if (totalFiles > 1) {
                    combinedText += `\n--- ছবি ${i + 1} ---\n${text.trim()}\n`;
                } else {
                    combinedText += `${text.trim()}`;
                }
            }
            
            await worker.terminate();

            // Display results
            if (combinedText.trim()) {
                resultText.value = combinedText.trim();
                copyBtn.disabled = false;
                downloadBtn.disabled = false;
            } else {
                resultText.value = "কোনো টেক্সট পাওয়া যায়নি। ছবিগুলি আরও পরিষ্কার হতে পারে বা ভাষা সঠিক নাও হতে পারে।";
            }
            
            progressText.textContent = "সম্পন্ন হয়েছে!";
            progressFill.style.width = "100%";
            progressFill.style.backgroundColor = "var(--success-color)";
            
        } catch (error) {
            console.error(error);
            resultText.value = `ত্রুটি ঘটেছে: ${error.message || 'অজানা ত্রুটি। দয়া করে আপনার ইন্টারনেট কানেকশন চেক করুন।'}`;
            progressText.textContent = "ব্যর্থ হয়েছে!";
            progressFill.style.backgroundColor = "#ef4444";
        } finally {
            // Restore UI controls
            extractBtn.disabled = false;
            removeImageBtn.disabled = false;
            addMoreBtn.disabled = false;
            languageSelect.disabled = false;
        }
    });

    // --- Actions ---

    copyBtn.addEventListener('click', () => {
        resultText.select();
        document.execCommand('copy');
        window.getSelection().removeAllRanges();
        
        // Visual feedback
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg> কপি হয়েছে`;
        
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
        }, 2000);
    });

    downloadBtn.addEventListener('click', () => {
        const text = resultText.value;
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `extracted_text_${new Date().getTime()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });
});
