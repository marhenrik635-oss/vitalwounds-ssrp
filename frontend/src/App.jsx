import React, { useRef, useEffect, useState } from 'react';
import { fabric } from 'fabric';
import * as _ from 'lodash-es';

const SSRPGenerator = () => {
  const canvasRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const [textInput, setTextInput] = useState('');
  const [fontSize, setFontSize] = useState(24);
  const [fontFamily, setFontFamily] = useState('Impact'); // Default font
  const [activeObject, setActiveObject] = useState(null); // Currently selected text object

  useEffect(() => {
    const canvas = new fabric.Canvas(canvasRef.current, {
      backgroundColor: '#333',
      width: 800,
      height: 450,
      selection: true, // Enable selection
    });
    fabricCanvasRef.current = canvas;

    canvas.on('selection:created', (e) => {
      if (e.target.type === 'text' || e.target.type === 'i-text') {
        setActiveObject(e.target);
        setTextInput(e.target.text);
        setFontSize(e.target.fontSize);
        setFontFamily(e.target.fontFamily);
      }
    });

    canvas.on('selection:updated', (e) => {
      if (e.target.type === 'text' || e.target.type === 'i-text') {
        setActiveObject(e.target);
        setTextInput(e.target.text);
        setFontSize(e.target.fontSize);
        setFontFamily(e.target.fontFamily);
      }
    });

    canvas.on('selection:cleared', () => {
      setActiveObject(null);
      setTextInput('');
    });

    return () => {
      canvas.dispose();
    };
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (f) => {
        fabric.Image.fromURL(f.target.result, (img) => {
          img.set({
            scaleX: fabricCanvasRef.current.width / img.width,
            scaleY: fabricCanvasRef.current.height / img.height,
            originX: 'left',
            originY: 'top',
          });
          fabricCanvasRef.current.setBackgroundImage(img, fabricCanvasRef.current.renderAll.bind(fabricCanvasRef.current));
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const addTextToCanvas = () => {
    if (!textInput.trim()) return;

    let displayColor = '#ffffff'; // Default white
    let actualText = textInput;

    if (textInput.startsWith('*')) {
      displayColor = '#a78bfa'; // Purple for *
      actualText = textInput.substring(1); // Remove * for display
    }

    const text = new fabric.IText(actualText, {
      left: 50,
      top: 50,
      fontSize: fontSize,
      fontFamily: fontFamily,
      fill: displayColor,
      editable: true,
      hasControls: true,
      hasBorders: true,
    });
    fabricCanvasRef.current.add(text);
    fabricCanvasRef.current.setActiveObject(text);
    fabricCanvasRef.current.renderAll();
    setActiveObject(text); // Set as active immediately
  };

  const updateActiveText = (prop, value) => {
    if (activeObject) {
      activeObject.set(prop, value);
      fabricCanvasRef.current.renderAll();
      fabricCanvasRef.current.requestRenderAll(); // Force render
    }
  };

  const handleTextInputChange = (e) => {
    setTextInput(e.target.value);
    if (activeObject) {
      let displayColor = '#ffffff';
      let actualText = e.target.value;
      if (e.target.value.startsWith('*')) {
        displayColor = '#a78bfa';
        actualText = e.target.value.substring(1);
      }
      activeObject.set({ text: actualText, fill: displayColor });
      fabricCanvasRef.current.renderAll();
    }
  };

  const handleFontSizeChange = (e) => {
    const newSize = parseInt(e.target.value);
    setFontSize(newSize);
    updateActiveText('fontSize', newSize);
  };

  const handleFontFamilyChange = (e) => {
    const newFont = e.target.value;
    setFontFamily(newFont);
    updateActiveText('fontFamily', newFont);
  };

  const downloadImage = () => {
    if (fabricCanvasRef.current) {
      const dataURL = fabricCanvasRef.current.toDataURL({
        format: 'png',
        quality: 1,
      });
      const link = document.createElement('a');
      link.href = dataURL;
      link.download = 'ssrp-image.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const deleteActiveObject = () => {
    if (activeObject) {
      fabricCanvasRef.current.remove(activeObject);
      fabricCanvasRef.current.renderAll();
      setActiveObject(null);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-neutral-100 p-8 flex flex-col items-center">
      <h1 className="text-3xl font-bold mb-8 text-blue-400">VitalWounds SSRP Builder</h1>

      <div className="flex flex-col md:flex-row gap-8 w-full max-w-4xl">
        {/* Controls Panel */}
        <div className="md:w-1/3 bg-neutral-800 p-6 rounded-lg shadow-lg flex flex-col gap-4">
          <label className="block mb-2 text-sm font-medium">Upload Background Image:</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="block w-full text-sm text-neutral-300
              file:mr-4 file:py-2 file:px-4
              file:rounded-md file:border-0
              file:text-sm file:font-semibold
              file:bg-blue-500 file:text-white
              hover:file:bg-blue-600 cursor-pointer"
          />

          <label className="block mt-4 mb-2 text-sm font-medium">Text Input:</label>
          <textarea
            className="w-full p-2 rounded-md bg-neutral-700 text-neutral-100 border border-neutral-600 focus:ring-blue-500 focus:border-blue-500"
            rows="4"
            value={textInput}
            onChange={handleTextInputChange}
            placeholder="Type your SSRP text here. Use * for purple text (e.g., *Teks Ungu)."
          ></textarea>
          
          <div className="flex gap-2">
            <button
                onClick={addTextToCanvas}
                className="flex-1 py-2 px-4 bg-emerald-600 hover:bg-emerald-700 rounded-md text-white font-semibold transition"
            >
                Add Text
            </button>
            <button
                onClick={deleteActiveObject}
                disabled={!activeObject}
                className="py-2 px-4 bg-red-600 hover:bg-red-700 rounded-md text-white font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
                Delete Selected
            </button>
          </div>

          <label className="block mt-4 mb-2 text-sm font-medium">Font Size:</label>
          <input
            type="range"
            min="10"
            max="100"
            value={fontSize}
            onChange={handleFontSizeChange}
            className="w-full h-2 bg-neutral-700 rounded-lg appearance-none cursor-pointer range-sm accent-blue-500"
          />
          <span className="text-sm text-neutral-400">Current size: {fontSize}px</span>

          <label className="block mt-4 mb-2 text-sm font-medium">Font Family:</label>
          <select
            value={fontFamily}
            onChange={handleFontFamilyChange}
            className="w-full p-2 rounded-md bg-neutral-700 text-neutral-100 border border-neutral-600 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="Impact">Impact</option>
            <option value="Arial">Arial</option>
            <option value="Verdana">Verdana</option>
            <option value="Georgia">Georgia</option>
            <option value="Times New Roman">Times New Roman</option>
            <option value="Courier New">Courier New</option>
          </select>

          <button
            onClick={downloadImage}
            className="w-full mt-8 py-2 px-4 bg-blue-600 hover:bg-blue-700 rounded-md text-white font-semibold transition"
          >
            Download Image
          </button>
        </div>

        {/* Canvas Area */}
        <div className="md:w-2/3 bg-neutral-800 rounded-lg shadow-lg flex items-center justify-center p-4">
          <canvas ref={canvasRef} id="ssrp-canvas" className="border-2 border-neutral-600 rounded-md"></canvas>
        </div>
      </div>
    </div>
  );
};

export default SSRPGenerator;
