import React, { useRef, useEffect, useState } from 'react';
import { fabric } from 'fabric';
import './App.css';

const IMGBB_API_KEY = '6d089538da6eb1289765237667240753';

const SSRPGenerator = () => {
  const canvasRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const [textInput, setTextInput] = useState('');
  const [fontSize, setFontSize] = useState(20);
  const [fontFamily, setFontFamily] = useState('Arial');
  const [fontWeight, setFontWeight] = useState('bold');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [activeObject, setActiveObject] = useState(null);
  const [canvasEmpty, setCanvasEmpty] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem('ssrp-theme') || 'light');
  const [uploadStatus, setUploadStatus] = useState('idle');
  const [uploadedUrl, setUploadedUrl] = useState('');
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ssrp-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'light' ? 'dark' : 'light');
  const [textColor, setTextColor] = useState('#ffffff');

  useEffect(() => {
    const canvas = new fabric.Canvas(canvasRef.current, {
      backgroundColor: '#1a1b2e',
      width: 800,
      height: 450,
      selection: true,
    });
    fabricCanvasRef.current = canvas;

    const updateActiveObjectState = () => {
      const active = canvas.getActiveObject();
      if (active && (active.type === 'text' || active.type === 'i-text')) {
        setActiveObject(active);
        setTextInput(active.text);
        setFontSize(active.fontSize);
        setFontFamily(active.fontFamily);
        setFontWeight(active.fontWeight);
        setStrokeWidth(active.strokeWidth || 0);
        setTextColor(active.fill || '#ffffff');
      } else {
        setActiveObject(null);
      }
    };

    canvas.on('selection:created', updateActiveObjectState);
    canvas.on('selection:updated', updateActiveObjectState);
    canvas.on('selection:cleared', () => setActiveObject(null));
    canvas.on('object:added', () => setCanvasEmpty(false));
    canvas.on('object:removed', () => {
      setCanvasEmpty(canvas.getObjects().length === 0);
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const active = canvas.getActiveObject();
        if (active && !active.isEditing) {
          canvas.remove(active);
          canvas.discardActiveObject();
          canvas.renderAll();
          setActiveObject(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      canvas.dispose();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (f) => {
        fabric.Image.fromURL(f.target.result, (img) => {
          const canvas = fabricCanvasRef.current;
          const maxWidth = 960;
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = (maxWidth / width) * height;
            width = maxWidth;
          }
          canvas.setWidth(width);
          canvas.setHeight(height);
          img.set({
            scaleX: width / img.width,
            scaleY: height / img.height,
            originX: 'left',
            originY: 'top',
          });
          canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas));
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const addTextToCanvas = () => {
    if (!textInput.trim()) return;
    const isPurple = textInput.startsWith('*');
    const displayColor = isPurple ? '#c2a2da' : textColor;
    const actualText = isPurple ? textInput.substring(1).trim() : textInput;
    const text = new fabric.IText(actualText, {
      left: 50, top: 50,
      fontSize: fontSize,
      fontFamily: fontFamily,
      fontWeight: fontWeight,
      fill: displayColor,
      stroke: '#000000',
      strokeWidth: strokeWidth,
      paintFirst: 'stroke',
      editable: true,
      hasControls: true,
      hasBorders: true,
      cornerColor: '#00D4FF',
      cornerSize: 8,
      transparentCorners: false,
    });
    fabricCanvasRef.current.add(text);
    fabricCanvasRef.current.setActiveObject(text);
    fabricCanvasRef.current.renderAll();
    setActiveObject(text);
    setTextColor(displayColor);
    setTextInput('');
  };

  const handleApplyColor = (color) => {
    setTextColor(color);
    const canvas = fabricCanvasRef.current;
    const active = canvas.getActiveObject();
    if (!active || active.type !== 'i-text') return;
    if (active.isEditing && active.selectionStart !== active.selectionEnd) {
      active.setSelectionStyles({ fill: color });
    } else {
      active.set('fill', color);
    }
    canvas.renderAll();
  };

  const updateActiveText = (prop, value) => {
    const active = fabricCanvasRef.current.getActiveObject();
    if (active) {
      active.set(prop, value);
      fabricCanvasRef.current.renderAll();
    }
  };

  const handleTextInputChange = (e) => {
    const val = e.target.value;
    setTextInput(val);
  };

  const handleFontSizeChange = (e) => {
    const size = parseInt(e.target.value);
    setFontSize(size);
    updateActiveText('fontSize', size);
  };
  const handleStrokeWidthChange = (e) => {
    const stroke = parseFloat(e.target.value);
    setStrokeWidth(stroke);
    updateActiveText('strokeWidth', stroke);
  };
  const handleFontFamilyChange = (e) => {
    const font = e.target.value;
    setFontFamily(font);
    updateActiveText('fontFamily', font);
  };
  const handleFontWeightChange = (e) => {
    const weight = e.target.checked ? 'bold' : 'normal';
    setFontWeight(weight);
    updateActiveText('fontWeight', weight);
  };

  const deleteActiveObject = () => {
    const active = fabricCanvasRef.current.getActiveObject();
    if (active) {
      fabricCanvasRef.current.remove(active);
      fabricCanvasRef.current.discardActiveObject();
      fabricCanvasRef.current.renderAll();
      setActiveObject(null);
    }
  };

  const downloadImage = () => {
    if (fabricCanvasRef.current) {
      const dataURL = fabricCanvasRef.current.toDataURL({ format: 'png', quality: 1 });
      const link = document.createElement('a');
      link.href = dataURL;
      link.download = 'ssrp-screenshot.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const uploadToImgbb = async () => {
    if (!fabricCanvasRef.current) return;
    setUploadStatus('uploading');
    setUploadedUrl('');
    setUploadError('');
    try {
      const dataURL = fabricCanvasRef.current.toDataURL({ format: 'png', quality: 1 });
      const base64 = dataURL.split(',')[1];
      const formData = new FormData();
      formData.append('key', IMGBB_API_KEY);
      formData.append('image', base64);
      const res = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success) {
        const link = data.data.url;
        setUploadedUrl(link);
        setUploadStatus('success');
        try { await navigator.clipboard.writeText(link); } catch {}
      } else {
        setUploadStatus('error');
        setUploadError(data.error?.message || 'Gagal upload ke ImgBB');
      }
    } catch (err) {
      setUploadStatus('error');
      setUploadError(err.message || 'Gagal upload ke ImgBB');
    }
  };

  const copyUrl = async () => {
    if (uploadedUrl) {
      try {
        await navigator.clipboard.writeText(uploadedUrl);
      } catch {}
    }
  };

  return (
    <div className="app-container">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <header className="app-header animate-fade-in-up">
        <div className="app-logo">
          <div className="logo-icon">SR</div>
          <span className="logo-text">VitalWounds <span className="logo-text-accent">SSRP</span></span>
        </div>
        <div className="header-actions">
          <button onClick={toggleTheme} className="theme-toggle" title={theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}>
            {theme === 'light' ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>
            )}
          </button>
          <button onClick={downloadImage} className="btn-download" title="Download PNG">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
            <span>Download</span>
          </button>
          <button onClick={uploadToImgbb} disabled={uploadStatus === 'uploading'} className={'btn-upload' + (uploadStatus === 'uploading' ? ' btn-loading' : '')}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              {uploadStatus === 'uploading' ? (
                <circle cx="12" cy="12" r="10" strokeDasharray="31.4 31.4" strokeLinecap="round" style={{animation: 'spin 1s linear infinite', transformOrigin: 'center'}} />
              ) : (
                <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></>
              )}
            </svg>
            <span>{uploadStatus === 'uploading' ? 'Uploading...' : 'Upload'}</span>
          </button>
        </div>
      </header>

      {uploadStatus === 'success' && (
        <div className="upload-toast upload-toast-success">
          <span className="upload-toast-label">Tersimpan di ImgBB!</span>
          <div className="upload-toast-row">
            <input type="text" readOnly value={uploadedUrl} className="upload-url-input" onClick={(e) => e.target.select()} />
            <button onClick={copyUrl} className="btn-copy" title="Copy URL">Copy</button>
            <button onClick={() => { setUploadStatus('idle'); setUploadedUrl(''); }} className="btn-close-toast">&times;</button>
          </div>
        </div>
      )}
      {uploadStatus === 'error' && (
        <div className="upload-toast upload-toast-error">
          <span className="upload-toast-label">Gagal Upload: {uploadError}</span>
          <div className="upload-toast-row">
            <button onClick={() => setUploadStatus('idle')} className="btn-copy">Tutup</button>
          </div>
        </div>
      )}

      <main id="main-content" className="main-layout">
        <div className="glass-panel animate-fade-in-up delay-2">
          <div className="panel-section">
            <span className="panel-label">Upload Screenshot</span>
            <div className="upload-zone">
              <input type="file" accept="image/*" onChange={handleImageUpload} />
              <div className="upload-zone-text">
                <svg className="upload-zone-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
                <span>Klik untuk pilih gambar game</span>
                <span style={{fontSize:'0.675rem',color:'var(--text-dim)'}}>PNG, JPG, WEBP</span>
              </div>
            </div>
          </div>

          <div className="panel-section">
            <span className="panel-label">Input Teks SSRP</span>
            <textarea rows="3" value={textInput} onChange={handleTextInputChange} placeholder={"Gunakan * untuk teks ungu.\nContoh: *Lorenzo Marino says: Hello"} className="text-input-area" />
            <div className="btn-group">
              <button onClick={addTextToCanvas} className="btn-primary">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                Tambah Teks
              </button>
              <button onClick={deleteActiveObject} disabled={!activeObject} className="btn-danger">Hapus</button>
            </div>
          </div>

          <hr className="section-divider" />

          <div className="panel-section">
            <span className="panel-label">Warna Teks</span>
            <div className="color-picker-row">
              <button onClick={() => handleApplyColor('#ffffff')} className="color-btn" style={{background:'#ffffff'}} title="Putih (default)">
                {textColor === '#ffffff' && <span className="color-check">{'\u2713'}</span>}
              </button>
              <button onClick={() => handleApplyColor('#c2a2da')} className="color-btn" style={{background:'#c2a2da'}} title="Ungu (RP)">
                {textColor === '#c2a2da' && <span className="color-check" style={{color:'#000'}}>{'\u2713'}</span>}
              </button>
              <button onClick={() => handleApplyColor('#ffff00')} className="color-btn" style={{background:'#ffff00'}} title="Kuning SAMP">
                {textColor === '#ffff00' && <span className="color-check" style={{color:'#000'}}>{'\u2713'}</span>}
              </button>
              <div className="color-picker-wrap" title="Custom color">
                <input type="color" value={textColor} onChange={(e) => handleApplyColor(e.target.value)} className="color-input-native" />
              </div>
            </div>
            {activeObject && (
              <span style={{fontSize:'0.675rem',color:'var(--text-dim)'}}>
                {activeObject.isEditing ? 'Select teks di canvas lalu pilih warna untuk character tertentu' : 'Pilih teks di canvas untuk ganti warna'}
              </span>
            )}
          </div>

          <hr className="section-divider" />
          <div className="panel-section">
            <span className="panel-label">Pengaturan Teks</span>
            <div className="settings-grid">
              <div style={{gridColumn:'1 / -1'}}>
                <select value={fontFamily} onChange={handleFontFamilyChange} className="select-input">
                  <option value="Arial">Arial (SAMP Default)</option>
                  <option value="Impact">Impact (Classic GTA)</option>
                  <option value="Courier New">Courier New</option>
                  <option value="Georgia">Georgia</option>
                </select>
              </div>
              <div className="range-group">
                <div className="range-header"><span className="panel-label" style={{textTransform:'none',letterSpacing:0}}>Ukuran</span><span className="range-value">{fontSize}px</span></div>
                <input type="range" min="12" max="60" value={fontSize} onChange={handleFontSizeChange} />
              </div>
              <div className="range-group">
                <div className="range-header"><span className="panel-label" style={{textTransform:'none',letterSpacing:0}}>Outline</span><span className="range-value">{strokeWidth}px</span></div>
                <input type="range" min="0" max="5" step="0.5" value={strokeWidth} onChange={handleStrokeWidthChange} />
              </div>
            </div>
            <label className="toggle-label">
              <input type="checkbox" checked={fontWeight === 'bold'} onChange={handleFontWeightChange} />
              <span>Teks Bold (Tebal)</span>
            </label>
          </div>

          <div className="tips-footer">
            <strong>Tips:</strong> Klik teks pada kanvas untuk edit/seret. Tekan <kbd>Del</kbd> untuk hapus. Gunakan <kbd>*</kbd> di awal teks untuk warna ungu (RP).
          </div>
        </div>

        <div className="canvas-wrapper animate-fade-in-up delay-3">
          <div className="grid-overlay" aria-hidden="true" />
          <div className="canvas-inner">
            <canvas ref={canvasRef} />
          </div>
          {canvasEmpty && (
            <div className="empty-state">
              <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" /></svg>
              <p className="empty-state-text">Upload screenshot game, lalu tambah teks untuk memulai.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SSRPGenerator;
