import React, { useState, useEffect } from 'react';
import { Play, Pause, RefreshCw, Info, MessageCircle, Rotate3d, Settings2, Zap, Eye, EyeOff } from 'lucide-react';
import FourierCanvas from './components/FourierCanvas';
import { WaveType, TeacherState } from './types';
import { explainWave } from './services/geminiService';

const App: React.FC = () => {
  // --- State ---
  const [waveType, setWaveType] = useState<WaveType>(WaveType.SQUARE);
  const [nTerms, setNTerms] = useState<number>(3);
  const [speed, setSpeed] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  
  // New State for Gibbs Visualization
  const [showIdeal, setShowIdeal] = useState<boolean>(false);
  
  // Camera State
  const [camX, setCamX] = useState<number>(0.4); // Tilt
  const [camY, setCamY] = useState<number>(0.6); // Rotation

  // AI Teacher State
  const [teacher, setTeacher] = useState<TeacherState>({
    loading: false,
    content: "Welcome to Fourier Fun! Change the sliders to see magic happen. ✨"
  });

  // --- Handlers ---

  const handleWaveChange = (type: WaveType) => {
    setWaveType(type);
    // Reset meaningful defaults
    if (type === WaveType.SINE) setNTerms(1);
    else if (nTerms === 1) setNTerms(3);
    
    // Automatically turn off ideal overlay when switching if not relevant, 
    // but users might like it on. We'll leave it.
    askTeacher(type, nTerms);
  };

  const handleTermChange = (val: number) => {
    setNTerms(val);
  };
  
  // Debounced teacher ask when sliding stops
  useEffect(() => {
    const timer = setTimeout(() => {
        // Only ask if user paused or set a specific interesting number
        if (!isPlaying || nTerms === 1 || nTerms === 5 || nTerms === 20) {
           // We could auto-fetch here, but let's save API calls for user interaction
        }
    }, 1000);
    return () => clearTimeout(timer);
  }, [nTerms, isPlaying]);

  const askTeacher = async (w: WaveType, n: number, context?: string) => {
    setTeacher(prev => ({ ...prev, loading: true }));
    const explanation = await explainWave(w, n, context);
    setTeacher({ loading: false, content: explanation });
  };

  const triggerGibbsDemo = () => {
    setWaveType(WaveType.SQUARE);
    setNTerms(25); // Enough to show sharp corners but clear overshoot
    setShowIdeal(true);
    setSpeed(0.5); // Slow down to see the "wiggle"
    setIsPlaying(true);
    // Adjust camera for better view of the jump
    setCamX(0.3);
    setCamY(0.5);
    
    askTeacher(WaveType.SQUARE, 25, 'GIBBS');
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      
      {/* Header */}
      <header className="flex-none p-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md flex justify-between items-center z-10">
        <div className="flex items-center gap-3">
          <div className="bg-cyan-500 p-2 rounded-lg">
             <Rotate3d className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-pink-400 bg-clip-text text-transparent">
            Fourier Fun 3D
          </h1>
        </div>
        <div className="flex items-center gap-4 text-sm text-slate-400">
          <span className="hidden md:inline">Drag sliders to build waves from circles!</span>
          <a href="#" className="hover:text-cyan-400 transition-colors">
            <Info className="w-5 h-5" />
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        
        {/* Left Control Panel */}
        <aside className="w-full md:w-80 flex-none bg-slate-900 border-r border-slate-800 p-6 flex flex-col gap-6 overflow-y-auto z-20 shadow-xl">
          
          {/* Wave Selector */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Settings2 className="w-4 h-4" /> Wave Shape
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(WaveType).map((type) => (
                <button
                  key={type}
                  onClick={() => handleWaveChange(type)}
                  className={`p-3 rounded-lg text-sm font-medium transition-all duration-200 border ${
                    waveType === type
                      ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.3)]'
                      : 'bg-slate-800 border-transparent hover:bg-slate-700 text-slate-400'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-6">
            
            {/* Number of Circles */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-slate-300">Circles (Terms): <span className="text-cyan-400 text-lg font-bold">{nTerms}</span></label>
              </div>
              <input
                type="range"
                min="1"
                max="50"
                value={nTerms}
                onChange={(e) => handleTermChange(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <p className="text-xs text-slate-500">More circles = sharper corners!</p>
            </div>

            {/* Speed */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-slate-300">Speed</label>
                <span className="text-xs text-slate-500">{speed.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0"
                max="3"
                step="0.1"
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-400"
              />
            </div>

            {/* Special Controls */}
            <div className="space-y-3 pt-4 border-t border-slate-800">
               <h3 className="text-xs font-semibold text-slate-500 uppercase">Analysis Tools</h3>
               
               {/* Show Ideal Toggle */}
               <button 
                 onClick={() => setShowIdeal(!showIdeal)}
                 className="flex items-center gap-2 w-full p-2 rounded hover:bg-slate-800 text-sm text-slate-300 transition-colors"
               >
                  {showIdeal ? <EyeOff className="w-4 h-4 text-pink-400" /> : <Eye className="w-4 h-4" />}
                  {showIdeal ? "Hide Target Wave" : "Show Target Wave"}
               </button>

               {/* Gibbs Demo Button */}
               <button 
                 onClick={triggerGibbsDemo}
                 className="flex items-center justify-center gap-2 w-full p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg shadow-lg shadow-indigo-500/20 transition-all active:scale-95"
               >
                 <Zap className="w-4 h-4 fill-current" />
                 Explain Gibbs Phenomenon
               </button>
            </div>
            
            {/* 3D Controls */}
            <div className="space-y-2 pt-4 border-t border-slate-800">
               <label className="text-sm font-medium text-slate-300">Camera View</label>
               <div className="flex gap-2">
                 <div className="flex-1">
                   <span className="text-xs text-slate-500 block mb-1">Rotate</span>
                   <input 
                      type="range" min="-1.5" max="1.5" step="0.1" 
                      value={camY} onChange={(e) => setCamY(parseFloat(e.target.value))}
                      className="w-full h-1 bg-slate-700 rounded cursor-pointer accent-amber-400"
                   />
                 </div>
                 <div className="flex-1">
                    <span className="text-xs text-slate-500 block mb-1">Tilt</span>
                   <input 
                      type="range" min="-0.5" max="1.5" step="0.1" 
                      value={camX} onChange={(e) => setCamX(parseFloat(e.target.value))}
                      className="w-full h-1 bg-slate-700 rounded cursor-pointer accent-amber-400"
                   />
                 </div>
               </div>
            </div>

          </div>

          {/* AI Teacher Card */}
          <div className="mt-auto bg-gradient-to-br from-indigo-900/50 to-purple-900/50 p-4 rounded-xl border border-indigo-500/30 relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 w-20 h-20 bg-indigo-500/20 rounded-full blur-xl group-hover:bg-indigo-500/30 transition-all"></div>
            
            <div className="flex justify-between items-start mb-2 relative z-10">
              <h3 className="font-bold text-indigo-200 flex items-center gap-2">
                <MessageCircle className="w-4 h-4" /> Math Teacher AI
              </h3>
              <button 
                onClick={() => askTeacher(waveType, nTerms)}
                className="p-1 hover:bg-white/10 rounded-full transition-colors"
                title="Ask for new explanation"
              >
                <RefreshCw className={`w-4 h-4 text-indigo-300 ${teacher.loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            
            <p className="text-sm text-indigo-100/90 leading-relaxed min-h-[60px] relative z-10">
              {teacher.loading ? (
                <span className="animate-pulse">Thinking about math... 🧮</span>
              ) : (
                teacher.content
              )}
            </p>
          </div>

        </aside>

        {/* Visualization Area */}
        <div className="flex-1 relative bg-slate-950 flex items-center justify-center p-4">
          
          <div className="w-full h-full max-w-5xl max-h-[800px] relative group">
            <FourierCanvas 
              waveType={waveType} 
              numberOfTerms={nTerms} 
              speed={isPlaying ? speed : 0} 
              cameraAngleX={camX}
              cameraAngleY={camY}
              showIdeal={showIdeal}
            />

            {/* Play/Pause Overlay Button */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4 transition-opacity opacity-50 group-hover:opacity-100">
               <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white p-4 rounded-full shadow-lg transition-all active:scale-95"
               >
                 {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
               </button>
            </div>
            
            {/* Tutorial Overlay for Gibbs */}
            {showIdeal && waveType === WaveType.SQUARE && nTerms > 10 && (
              <div className="absolute top-8 right-8 bg-black/60 backdrop-blur border border-red-500/50 p-3 rounded-lg max-w-xs animate-in fade-in slide-in-from-right-4 duration-700">
                <div className="flex items-start gap-3">
                  <div className="bg-red-500/20 p-2 rounded-full mt-1">
                    <Zap className="w-4 h-4 text-red-400" />
                  </div>
                  <div>
                    <h4 className="text-red-200 font-bold text-sm">Gibbs Phenomenon</h4>
                    <p className="text-xs text-slate-300 mt-1">
                      See that little spike at the corners? That's the "overshoot". Even with infinite circles, it never fully goes away!
                    </p>
                  </div>
                </div>
              </div>
            )}
            
          </div>
          
        </div>

      </main>
    </div>
  );
};

export default App;