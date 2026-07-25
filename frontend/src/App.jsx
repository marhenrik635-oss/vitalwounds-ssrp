import React, { useRef, useEffect, useState } from 'react';
import { fabric } from 'fabric';
import * as _ from 'lodash-es';

const SSRPGenerator = () => {
  const canvasRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const [textInput, setTextInput] = useState('');
  const [fontSize, setFontSize] = useState(24);
  const [fontFamily, setFontFamily] = useState('Impact'); // SSRP-like font
  const [strokeWidth, setStrokeWidth] = useState(1); // Default stroke width
  const [activeObject, setActiveObject] = useState(null);

  useEffect(() => {
    const canvas = new fabric.Canvas(canvasRef.current, {
      backgroundColor: '#333',
      width: 800,
      height: 450,
      selection: true,
    });
    fabricCanvasRef.current = canvas;

    const updateActiveObjectState = (target) => {
      if (target && (target.type === 'text' || target.type === 'i-text')) {
        setActiveObject(target);
        setTextInput(target.text);
        setFontSize(target.fontSize);
        setFontFamily(target.fontFamily);
        setStrokeWidth(target.strokeWidth || 0);
      } else {
        setActiveObject(null);
      }
    };

    // Force render selection state
    canvas.on('selection:created', (e) => {
      updateActiveObjectState(e.target);
      canvas.renderAll();
    });
    canvas.on('selection:updated', (e) => {
      updateActiveObjectState(e.target);
      canvas.renderAll();
    });
    canvas.on('selection:cleared', () => setActiveObject(null));

    return () => {
      canvas.dispose();
    };
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      fabric.Image.fromURL(URL.createObjectURL(file), (img) => {
        img.set({
          scaleX: fabricCanvasRef.current.width / img.width,
          scaleY: fabricCanvasRef.current.height / img.height,
        });
        fabricCanvasRef.current.setBackgroundImage(img, fabricCanvasRef.current.renderAll.bind(fabricCanvasRef.current));
      });
    }
  };

  const addTextToCanvas = _.debounce(() => {
    if (!textInput.trim()) return;

    const displayColor = textInput.startsWith('*') ? '#a78bfa' : '#ffffff';
    const actualText = textInput.startsWith('*') ? textInput.substring(1) : textInput;

    const text = new fabric.IText(actualText, {
      left: 50,
      top: 50,
      fontSize: fontSize,
      fontFamily: fontFamily,
      fill: displayColor,
      stroke: '#000000', // Black stroke
      strokeWidth: strokeWidth,
      paintFirst: 'stroke', // Render stroke behind fill
      editable: true,
      hasControls: true,
      hasBorders: true,
    });
    fabricCanvasRef.current.add(text);
    fabricCanvasRef.current.setActiveObject(text);
    fabricCanvasRef.current.renderAll();
  }, 300);

  const updateActiveText = (prop, value) => {
    if (activeObject) {
      activeObject.set(prop, value);
      fabricCanvasRef.current.renderAll();
    }
  };

  const handleTextInputChange = (e) => {
    setTextInput(e.target.value);
    if (activeObject) {
      const displayColor = e.target.value.startsWith('*') ? '#a78bfa' : '#ffffff';
      const actualText = e.target.value.startsWith('*') ? e.target.value.substring(1) : e.target.value;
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
  
  const handleStrokeWidthChange = (e) => {
    const newStrokeWidth = parseInt(e.target.value);
    setStrokeWidth(newStrokeWidth);
    updateActiveText('strokeWidth', newStrokeWidth);
  };

  const downloadImage = () => {
    if (fabricCanvasRef.current) {
      const dataURL = fabricCanvasRef.current.toDataURL({ format: 'png', quality: 1 });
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
      setActiveObject(null);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-neutral-100 p-8 flex flex-col items-center">
      <h1 className="text-3xl font-bold mb-8 text-blue-400">VitalWounds SSRP Builder</h1>

      <div className="flex flex-col md:flex-row gap-8 w-full max-w-5xl">
        {/* Controls Panel */}
        <div className="md:w-1/3 bg-neutral-800 p-6 rounded-lg shadow-lg flex flex-col gap-4">
          <h2 className="text-xl font-semibold border-b border-neutral-700 pb-2 mb-2">Controls</h2>
          
          <label className="block text-sm font-medium">Upload Background:</label>
          <input type="file" accept="image/*" onChange={handleImageUpload} className="block w-full text-sm text-neutral-300 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-500 file:text-white hover:file:bg-blue-600 cursor-pointer"/>

          <label className="block mt-2 text-sm font-medium">Text:</label>
          <textarea className="w-full p-2 rounded-md bg-neutral-700 border border-neutral-600 focus:ring-blue-500 focus:border-blue-500" rows="3" value={textInput} onChange={handleTextInputChange} placeholder="Type text. Use * for purple."/>
          
          <div className="flex gap-2">
            <button onClick={addTextToCanvas} className="flex-1 py-2 px-4 bg-emerald-600 hover:bg-emerald-700 rounded-md font-semibold transition">Add</button>
            <button onClick={deleteActiveObject} disabled={!activeObject} className="py-2 px-4 bg-red-600 hover:bg-red-700 rounded-md font-semibold transition disabled:opacity-50">Delete</button>
          </div>

          <label className="block mt-2 text-sm font-medium">Font Size: {fontSize}px</label>
          <input type="range" min="10" max="100" value={fontSize} onChange={handleFontSizeChange} className="w-full h-2 bg-neutral-700 rounded-lg appearance-none cursor-pointer range-sm accent-blue-500"/>

          <label className="block mt-2 text-sm font-medium">Stroke Width: {strokeWidth}px</label>
          <input type="range" min="0" max="10" value={strokeWidth} onChange={handleStrokeWidthChange} className="w-full h-2 bg-neutral-700 rounded-lg appearance-none cursor-pointer range-sm accent-blue-500"/>

          <label className="block mt-2 text-sm font-medium">Font Family:</label>
          <select value={fontFamily} onChange={handleFontFamilyChange} className="w-full p-2 rounded-md bg-neutral-700 border border-neutral-600 focus:ring-blue-500 focus:border-blue-500">
            <option value="Impact">Impact</option>
            <option value="Arial Black">Arial Black</option>
            <option value="Verdana">Verdana</option>
          </select>

          <button onClick={downloadImage} className="w-full mt-auto py-3 px-4 bg-blue-600 hover:bg-blue-700 rounded-md font-semibold transition">Download Image</button>
        </div>

        {/* Canvas Area */}
        <div className="md:w-2/3 bg-neutral-800 rounded-lg shadow-lg flex items-center justify-center p-2">
          <canvas ref={canvasRef} className="border-2 border-dashed border-neutral-600 rounded-md"></canvas>
        </div>
      </div>
    </div>
  );
};

export default SSRPGenerator;
