import React, { useRef, useEffect, useState } from 'react';
import { FourierTerm, WaveType } from '../types';
import { getFourierData, getIdealWaveform, COLORS } from '../constants';

interface FourierCanvasProps {
  waveType: WaveType;
  numberOfTerms: number;
  speed: number;
  cameraAngleX: number;
  cameraAngleY: number;
  showIdeal: boolean;
}

interface TracePoint {
  x: number;
  y: number;
  z: number;
  idealY: number;
}

const FourierCanvas: React.FC<FourierCanvasProps> = ({ 
  waveType, 
  numberOfTerms, 
  speed,
  cameraAngleX,
  cameraAngleY,
  showIdeal
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // History of the wave trace points
  const traceRef = useRef<TracePoint[]>([]);
  const timeRef = useRef<number>(0);

  // Helper to project 3D point to 2D canvas coordinates
  const project = (x: number, y: number, z: number, width: number, height: number): { u: number, v: number, scale: number, zDepth: number } => {
    // 1. Rotate around Y axis (horizontal rotation)
    const cosY = Math.cos(cameraAngleY);
    const sinY = Math.sin(cameraAngleY);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;

    // 2. Rotate around X axis (vertical tilt)
    const cosX = Math.cos(cameraAngleX);
    const sinX = Math.sin(cameraAngleX);
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    // 3. Perspective projection
    const fov = 400; 
    const scale = fov / (fov + z2 + 300); 
    
    const u = x1 * scale + width / 2;
    const v = y2 * scale + height / 2;
    
    return { u, v, scale, zDepth: z2 };
  };

  useEffect(() => {
    // Reset trace when wave type changes drastically
    traceRef.current = [];
    timeRef.current = 0;
  }, [waveType]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    const terms = getFourierData(waveType, numberOfTerms);

    const render = () => {
      // Update dimensions
      const width = canvas.width;
      const height = canvas.height;

      // Clear Screen
      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, width, height);

      // --- Simulation Step ---
      timeRef.current += speed * 0.02;
      
      let currentX = 0;
      let currentY = 0;
      
      // Calculate circles (Phasors)
      const circles = terms.map((term) => {
        const prevX = currentX;
        const prevY = currentY;
        
        const angle = term.frequency * timeRef.current + term.phase;
        currentX += term.amplitude * Math.cos(angle);
        currentY += term.amplitude * Math.sin(angle);
        
        return { prevX, prevY, currX: currentX, currY: currentY, radius: term.amplitude };
      });

      // Calculate Ideal Y at this moment
      const currentIdealY = getIdealWaveform(waveType, timeRef.current);

      // Add new point to trace history
      traceRef.current.unshift({ x: currentX, y: currentY, z: 0, idealY: currentIdealY });
      
      // Limit trace length
      if (traceRef.current.length > 800) {
        traceRef.current.pop();
      }
      
      // Move existing points deeper into Z
      // We move them by a fixed amount per frame to simulate wave propagation speed
      // The wave speed visually depends on this z-increment vs simulation time step
      const zSpeed = 2;
      for(let i = 0; i < traceRef.current.length; i++) {
        traceRef.current[i].z += zSpeed; 
      }

      // --- Drawing Step ---
      
      // 0. Pre-calculate projections for the trace to optimize
      // We only project points that are roughly visible
      const projectedTrace = [];
      for(let i=0; i<traceRef.current.length; i++) {
          const pt = traceRef.current[i];
          if (pt.z > 2000) break; // Clip far
          const p = project(pt.x, pt.y, pt.z, width, height);
          const pIdeal = project(pt.x, pt.idealY, pt.z, width, height);
          projectedTrace.push({ ...p, pIdeal, original: pt });
      }

      // 1. Draw Grid / Axes
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const pStart = project(0, 0, 0, width, height);
      const pEnd = project(0, 0, 1000, width, height);
      ctx.moveTo(pStart.u, pStart.v);
      ctx.lineTo(pEnd.u, pEnd.v);
      ctx.stroke();

      // 2. Draw Ideal Waveform (Ghost)
      if (showIdeal && projectedTrace.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = COLORS.ideal;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]); // Dashed line for ideal
        
        for (let i = 0; i < projectedTrace.length - 1; i++) {
            const p1 = projectedTrace[i].pIdeal;
            const p2 = projectedTrace[i+1].pIdeal;
            
            if (i === 0) ctx.moveTo(p1.u, p1.v);
            else ctx.lineTo(p1.u, p1.v);
            
            // Just draw continuous, we handle discontinuity visuals by the math function
            // (Standard math functions will jump, canvas `lineTo` will draw a vertical line which is fine for viz)
        }
        ctx.stroke();
        ctx.setLineDash([]); // Reset
      }

      // 3. Draw the Real Trace (Fourier Sum)
      if (projectedTrace.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = COLORS.primary;
        ctx.lineWidth = 3;
        
        for (let i = 0; i < projectedTrace.length - 1; i++) {
            const pt1 = projectedTrace[i];
            
            if (i === 0) ctx.moveTo(pt1.u, pt1.v);
            else ctx.lineTo(pt1.u, pt1.v);
            
            // Apply simple depth fog
            // We can't change strokeStyle mid-path easily without performance hit or breaking joins
            // So we draw segments if we want perfect fog, or just one path for performance.
            // Let's do batch drawing but maybe fade the whole line end? 
            // For now, solid line looks cleaner.
        }
        ctx.stroke();

        // 3b. Highlight Gibbs Phenomenon?
        // If we are showing ideal, and it's a square wave, and terms are sufficient
        if (showIdeal && waveType === WaveType.SQUARE && numberOfTerms >= 5) {
             // Find the first peak/overshoot near z=0 (newest points)
             // The overshoot happens right after the jump.
             // We can heuristically find the max deviation point in the first few frames.
             let maxDiff = 0;
             let maxDiffIndex = -1;
             
             // Look at the first 50 points (recent history)
             for(let i=0; i<Math.min(50, projectedTrace.length); i++) {
                 const pt = projectedTrace[i];
                 const diff = Math.abs(pt.original.y - pt.original.idealY);
                 if (diff > maxDiff) {
                     maxDiff = diff;
                     maxDiffIndex = i;
                 }
             }

             // If the deviation is significant (approx 18% of amplitude for Gibbs is expected, but here we just check for peak)
             if (maxDiff > 10 && maxDiffIndex !== -1) {
                 const pt = projectedTrace[maxDiffIndex];
                 
                 // Draw a little marker
                 ctx.fillStyle = COLORS.gibbs;
                 ctx.beginPath();
                 ctx.arc(pt.u, pt.v, 4 * pt.scale, 0, 2 * Math.PI);
                 ctx.fill();

                 // Add label if it's the first render or periodically? No, just draw it.
                 if (pt.original.z < 200) { // Only show label if close to camera
                    ctx.fillStyle = COLORS.gibbs;
                    ctx.font = '10px sans-serif';
                    ctx.fillText("Gibbs Overshoot", pt.u + 10, pt.v);
                 }
             }
        }
      }

      // 4. Draw the Circles (Epicycles)
      const circleZ = 0;

      // We want to sort drawing order if we want true 3D, but for this viz,
      // Circles are "in front" usually.
      
      for (const circle of circles) {
        const center = project(circle.prevX, circle.prevY, circleZ, width, height);
        const scaledRadius = circle.radius * center.scale;
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(center.u, center.v, Math.abs(scaledRadius), 0, 2 * Math.PI);
        ctx.stroke();

        const tip = project(circle.currX, circle.currY, circleZ, width, height);
        
        ctx.strokeStyle = COLORS.secondary;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(center.u, center.v);
        ctx.lineTo(tip.u, tip.v);
        ctx.stroke();
        
        ctx.fillStyle = COLORS.accent;
        ctx.beginPath();
        ctx.arc(tip.u, tip.v, 2 * tip.scale, 0, 2 * Math.PI);
        ctx.fill();
      }

      // 5. Connecting line
      if (traceRef.current.length > 0) {
        const lastCircle = circles[circles.length - 1];
        const tip = project(lastCircle.currX, lastCircle.currY, circleZ, width, height);
        const waveStart = project(traceRef.current[0].x, traceRef.current[0].y, traceRef.current[0].z, width, height);
        
        ctx.strokeStyle = COLORS.accent;
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tip.u, tip.v);
        ctx.lineTo(waveStart.u, waveStart.v);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      animationId = requestAnimationFrame(render);
    };

    const handleResize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 800;
      canvas.height = canvas.parentElement?.clientHeight || 600;
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
    };
  }, [waveType, numberOfTerms, speed, cameraAngleX, cameraAngleY, showIdeal]);

  return (
    <div className="w-full h-full relative bg-slate-900 rounded-xl overflow-hidden shadow-2xl border border-slate-700 cursor-grab active:cursor-grabbing">
      <canvas 
        ref={canvasRef} 
        className="w-full h-full block"
      />
      <div className="absolute top-4 left-4 pointer-events-none text-slate-500 text-xs select-none">
         <span className="bg-slate-800/80 px-2 py-1 rounded text-slate-300 border border-slate-700">
           {showIdeal ? "Comparing with Ideal Wave" : "Standard View"}
         </span>
      </div>
    </div>
  );
};

export default FourierCanvas;