import React, { useRef, useEffect, useState } from 'react';
import { fabric } from 'fabric';

const SSRPGenerator = () => {
  const canvasRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const [textInput, setTextInput] = useState('');
  const [fontSize, setFontSize] = useState(20);
  const [fontFamily, setFontFamily] = useState('Arial');
  const [fontWeight, setFontWeight] = useState('bold');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [activeObject, setActiveObject] = useState(null);

  useEffect(() => {
    // Initial dummy canvas
    const canvas = new fabric.Canvas(canvasRef.current, {
      backgroundColor: '#1e1e2e',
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
      } else {
        setActiveObject(null);
      }
    };

    canvas.on('selection:created', updateActiveObjectState);
    canvas.on('selection:updated', updateActiveObjectState);
    canvas.on('selection:cleared', () => setActiveObject(null));

    // Handle delete key
    const handleKeyDown = (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        // Only delete if not editing text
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
          
          // Match canvas aspect ratio and size to the uploaded image (max width 960px)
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

    // SSRP colors: * prefix is purple, otherwise standard SAMP white/yellowish.
    const isPurple = textInput.startsWith('*');
    const displayColor = isPurple ? '#c2a2da' : '#ffffff'; // SAMP standard purple & white
    const actualText = isPurple ? textInput.substring(1).trim() : textInput;

    const text = new fabric.IText(actualText, {
      left: 50,
      top: 50,
      fontSize: fontSize,
      fontFamily: fontFamily,
      fontWeight: fontWeight,
      fill: displayColor,
      stroke: '#000000',
      strokeWidth: strokeWidth,
      paintFirst: 'stroke', // Outlined stroke behind fill
      editable: true,
      hasControls: true,
      hasBorders: true,
      cornerColor: '#3b82f6',
      cornerSize: 8,
      transparentCorners: false,
    });

    fabricCanvasRef.current.add(text);
    fabricCanvasRef.current.setActiveObject(text);
    fabricCanvasRef.current.renderAll();
    setActiveObject(text);
    setTextInput(''); // Clear input for next text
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
    const active = fabricCanvasRef.current.getActiveObject();
    if (active) {
      const isPurple = val.startsWith('*');
      const displayColor = isPurple ? '#c2a2da' : '#ffffff';
      const actualText = isPurple ? val.substring(1).trim() : val;
      active.set({ text: actualText, fill: displayColor });
      fabricCanvasRef.current.renderAll();
    }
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
      const dataURL = fabricCanvasRef.current.toDataURL({
        format: 'png',
        quality: 1,
      });
      const link = document.createElement('a');
      link.href = dataURL;
      link.download = 'ssrp.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col items-center p-6">
      
      {/* Header */}
      <header className="w-full max-w-6xl flex items-center justify-between border-b border-slate-900 pb-4 mb-8">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">SR</div>
          <span className="font-bold text-lg tracking-tight">VitalWounds <span className="text-indigo-500">SSRP</span></span>
        </div>
        <button onClick={downloadImage} className="bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2">
          Download Hasil
        </button>
      </header>

      {/* Editor Layout */}
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left: Controls */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-900 rounded-2xl p-6 flex flex-col gap-6 h-fit shadow-xl">
          
          {/* Background Upload */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Upload Screenshot Game</label>
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleImageUpload} 
              className="block w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-600/10 file:text-indigo-400 hover:file:bg-indigo-600/20 cursor-pointer"
            />
          </div>

          {/* Text Input Area */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Input Teks SSRP</label>
            <textarea 
              rows="3" 
              value={textInput} 
              onChange={handleTextInputChange}
              placeholder="Lorenzo Marino says: Hello World. (Gunakan * di depan untuk teks ungu)"
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
            />
            <div className="flex gap-2 mt-3">
              <button onClick={addTextToCanvas} className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-semibold transition">
                Tambah Teks
              </button>
              <button 
                onClick={deleteActiveObject} 
                disabled={!activeObject}
                className="px-4 bg-rose-600/10 hover:bg-rose-600/20 text-rose-400 rounded-xl text-sm font-semibold transition disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Hapus Teks
              </button>
            </div>
          </div>

          {/* Typography Settings */}
          <div className="border-t border-slate-800/60 pt-4 flex flex-col gap-4">
            
            {/* Font Family */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Font Family</label>
              <select 
                value={fontFamily} 
                onChange={handleFontFamilyChange}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-indigo-500 transition"
              >
                <option value="Arial">Arial (SAMP Default)</option>
                <option value="Impact">Impact (Classic GTA)</option>
                <option value="Courier New">Courier New</option>
                <option value="Georgia">Georgia</option>
              </select>
            </div>

            {/* Font Size & Stroke */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Ukuran Font ({fontSize}px)</label>
                <input 
                  type="range" 
                  min="12" 
                  max="60" 
                  value={fontSize} 
                  onChange={handleFontSizeChange}
                  className="w-full accent-indigo-500 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Stroke Outline ({strokeWidth}px)</label>
                <input 
                  type="range" 
                  min="0" 
                  max="5" 
                  step="0.5"
                  value={strokeWidth} 
                  onChange={handleStrokeWidthChange}
                  className="w-full accent-indigo-500 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                />
              </div>
            </div>

            {/* Bold Toggle */}
            <label className="flex items-center gap-2 cursor-pointer mt-2 text-sm text-slate-300">
              <input 
                type="checkbox" 
                checked={fontWeight === 'bold'}
                onChange={handleFontWeightChange}
                className="rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              <span>Teks Bold (Tebal)</span>
            </label>

          </div>

          <div className="mt-auto text-[10px] text-slate-600 border-t border-slate-800/40 pt-4">
            Tips: Klik teks pada kanvas untuk edit/seret. Tekan tombol <kbd className="bg-slate-950 px-1 py-0.5 rounded border border-slate-800">Del</kbd> untuk menghapus.
          </div>
        </div>

        {/* Right: Canvas Viewport */}
        <div className="lg:col-span-8 flex flex-col items-center justify-center bg-slate-900 border border-slate-900 rounded-2xl p-4 shadow-xl overflow-auto min-h-[480px]">
          <div className="relative border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
            <canvas ref={canvasRef}></canvas>
          </div>
        </div>

      </div>
    </div>
  );
};

export default SSRPGenerator;
