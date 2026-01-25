document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const uploadPlaceholder = document.getElementById('upload-placeholder');
    const canvas = document.getElementById('image-canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const colorPreview = document.getElementById('color-preview');
    const hexValue = document.getElementById('hex-value');
    const rgbValue = document.getElementById('rgb-value');
    const copyBtns = document.querySelectorAll('.copy-btn');

    let isImageLoaded = false;
    let isLocked = false;

    // --- Upload Logic ---

    // Click to upload
    uploadPlaceholder.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        handleFile(e.target.files[0]);
    });

    // Drag & Drop
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        if (e.dataTransfer.files.length) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    function handleFile(file) {
        if (!file || !file.type.startsWith('image/')) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                renderImage(img);
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }

    function renderImage(img) {
        // Calculate scale to fit within container while maintaining aspect ratio
        // We will resize the canvas to match the container's available size, but internal resolution
        // will match the image or a scaled down version if it's massive to perform well.

        // For simplicity and quality, let's keep canvas size correlated to visual size 
        // but pixel density high enough.

        // Actually, easiest approach for accurate color picking is:
        // Set canvas width/height to image natural width/height
        // Use CSS to fit it in the container (object-fit equivalent)
        // But context.getImageData works on canvas pixels. 
        // If we scale with CSS, mouse coordinates need to be mapped.

        // Better approach:
        // Fit canvas to container. Draw image scaled.
        const containerWidth = dropZone.clientWidth;
        const containerHeight = dropZone.clientHeight;

        // Simple resizing logic
        let drawWidth = img.naturalWidth;
        let drawHeight = img.naturalHeight;

        // If image is bigger than container, scale it down to fit
        // If smaller, maybe center it? Let's just fit it nicely.
        const scale = Math.min(
            containerWidth / img.naturalWidth,
            containerHeight / img.naturalHeight
        );

        // Set canvas to the visual size we want
        canvas.width = img.naturalWidth * scale;
        canvas.height = img.naturalHeight * scale;

        // Draw
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // UI Updates
        uploadPlaceholder.style.display = 'none';
        canvas.style.display = 'block';
        document.body.classList.remove('empty-state');
        isImageLoaded = true;
        isLocked = false; // Reset lock on new image load
    }

    // --- Color Picking Logic ---

    canvas.addEventListener('mousemove', (e) => {
        if (!isImageLoaded || isLocked) return;
        pickColor(e);
    });

    canvas.addEventListener('click', (e) => {
        if (!isImageLoaded) return;

        isLocked = !isLocked;

        if (isLocked) {
            // Ensure we capture the color exactly where we clicked
            pickColor(e);
        } else {
            // On unlock, we also probably want to update to the current mouse position
            // which is exactly where we clicked.
            pickColor(e);
        }
    });

    // Removed contextmenu listener as we are using left click now.
    // However, we might still want to prevent context menu if user accidentally right clicks? 
    // Or just let it be default. User didn't ask to block it if we aren't using it.
    // Let's remove the blocker to return standard browser behavior for right click.

    function pickColor(e) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Get pixel data
        // Check bounds just in case
        if (x < 0 || y < 0 || x > canvas.width || y > canvas.height) return;

        const pixel = ctx.getImageData(x, y, 1, 1).data;
        const [r, g, b] = pixel;

        updateColorDisplay(r, g, b);
    }

    function updateColorDisplay(r, g, b) {
        // RGB
        const rgbString = `rgb(${r}, ${g}, ${b})`;

        // Hex
        const hexString = rgbToHex(r, g, b);

        // Update UI
        colorPreview.style.backgroundColor = rgbString;
        rgbValue.textContent = rgbString;
        hexValue.textContent = hexString;

        // Update text brightness for contrast in the preview box if you wanted text there
        // But we have separate side panel.
    }

    function rgbToHex(r, g, b) {
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
    }

    // --- Copy Logic ---
    copyBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const group = btn.closest('.color-value-group');
            const value = group.querySelector('.value').textContent;
            navigator.clipboard.writeText(value).then(() => {
                const originalText = btn.textContent;
                btn.textContent = 'Copied!';
                setTimeout(() => {
                    btn.textContent = originalText;
                }, 1500);
            });
        });
    });

    // Window Resize handling to redraw/rescale currently skipped for simplicity
    // Ideally we'd store the current image and re-render on resize.
});
