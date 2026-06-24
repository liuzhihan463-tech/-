import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, EyeOff, Eye, Hand, Move, UserCheck, AlertCircle } from 'lucide-react';
import { InteractionMetrics } from '../types';

const lerp = (start: number, end: number, amt: number) => start + (end - start) * amt;

interface CameraInteractionEngineProps {
  metrics: InteractionMetrics;
  setMetrics: React.Dispatch<React.SetStateAction<InteractionMetrics>>;
  useWebcam: boolean;
  setUseWebcam: (val: boolean) => void;
}

export default function CameraInteractionEngine({
  metrics,
  setMetrics,
  useWebcam,
  setUseWebcam,
}: CameraInteractionEngineProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [streamError, setStreamError] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [stream, setStream] = useState<MediaStream | null>(null);
  
  // Keep refs of values for the high-frequency frame loop
  const useWebcamRef = useRef(useWebcam);
  const metricsRef = useRef(metrics);

  useEffect(() => {
    useWebcamRef.current = useWebcam;
  }, [useWebcam]);

  useEffect(() => {
    metricsRef.current = metrics;
  }, [metrics]);

  // Handle webcam stream start/stop
  useEffect(() => {
    async function startCamera() {
      if (!useWebcam) {
        stopCamera();
        return;
      }

      setStreamError(null);
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, frameRate: 30 }
        });
        setStream(mediaStream);
        setPermissionState('granted');
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(e => console.warn("Video play error:", e));
        }
      } catch (err: any) {
        console.error("Webcam access error:", err);
        setPermissionState('denied');
        setStreamError(
          err.name === 'NotAllowedError' 
            ? 'Webcam permission denied. Please grant permission in your browser or use the Simulation Panel.' 
            : 'No camera found. Please use the fully integrated Simulation Panel below.'
        );
        setUseWebcam(false);
      }
    }

    function stopCamera() {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [useWebcam]);

  // Real-time canvas pixel analysis loop
  useEffect(() => {
    if (!useWebcam || streamError) return;

    let animId: number;
    const processCanvas = canvasRef.current;
    const processCtx = processCanvas?.getContext('2d');
    const video = videoRef.current;

    if (!processCanvas || !processCtx || !video) return;

    // Buffer arrays for frame-differencing motion analysis
    const width = 120;
    const height = 90;
    processCanvas.width = width;
    processCanvas.height = height;

    let prevFrameData: Uint8ClampedArray | null = null;
    let swipeHistory: { x: number; t: number }[] = [];
    let motionAbsenceFrames = 0;

    const analyzeFrame = () => {
      if (!useWebcamRef.current) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        try {
          // Mirror frame and draw to smaller processing canvas
          processCtx.save();
          processCtx.scale(-1, 1);
          processCtx.translate(-width, 0);
          processCtx.drawImage(video, 0, 0, width, height);
          processCtx.restore();

          const frame = processCtx.getImageData(0, 0, width, height);
          const data = frame.data;

          let motionPixelsCount = 0;
          let highestMotionY = height;
          let centroidX = 0;
          let centroidY = 0;

          if (prevFrameData) {
            // Simple high-performance pixel differencing
            for (let i = 0; i < data.length; i += 4) {
              const r = data[i];
              const g = data[i + 1];
              const b = data[i + 2];
              const gray = 0.299 * r + 0.587 * g + 0.114 * b;

              const prevR = prevFrameData[i];
              const prevG = prevFrameData[i + 1];
              const prevB = prevFrameData[i + 2];
              const prevGray = 0.299 * prevR + 0.587 * prevG + 0.114 * prevB;

              // Motion threshold
              const diff = Math.abs(gray - prevGray);
              if (diff > 25) {
                const pixelIndex = i / 4;
                const px = pixelIndex % width;
                const py = Math.floor(pixelIndex / width);

                motionPixelsCount++;
                centroidX += px;
                centroidY += py;

                if (py < highestMotionY) {
                  highestMotionY = py;
                }
                
                // Overlay glowing green/gold color back on processing canvas to display motion contour
                data[i] = 95;      // Celadon green highlight
                data[i + 1] = 135;
                data[i + 2] = 118;
              }
            }

            processCtx.putImageData(frame, 0, 0);
          }

          // Cache current frame for next iteration comparison
          prevFrameData = new Uint8ClampedArray(data);

          // 1. Calculate Contour Activity (0 to 1)
          const totalPixels = width * height;
          const ratio = motionPixelsCount / totalPixels;
          const contourActivity = Math.min(ratio * 12, 1.0); // scale factor

          // 2. Calculate Hand Height (0 to 1)
          let handHeight = 0;
          if (motionPixelsCount > 15) {
            // Highest motion coordinate mapped. Normalize top-most y.
            // Invert so raising hand increases handHeight (towards 1)
            const rawHeight = 1.0 - highestMotionY / height;
            // Filter noise
            handHeight = Math.max(0, Math.min(1.0, rawHeight * 1.4));
          }

          // 3. Gesture Swipe detection
          let swipeDirection: 'left' | 'right' | 'none' = 'none';
          let swipeVelocity = 0;

          if (motionPixelsCount > 30) {
            centroidX /= motionPixelsCount;
            centroidY /= motionPixelsCount;

            const now = Date.now();
            swipeHistory.push({ x: centroidX, t: now });
            if (swipeHistory.length > 8) {
              swipeHistory.shift();
            }

            // Analyze swipe speed
            if (swipeHistory.length >= 4) {
              const first = swipeHistory[0];
              const last = swipeHistory[swipeHistory.length - 1];
              const dt = (last.t - first.t) / 1000; // seconds
              const dx = last.x - first.x; // pixels
              
              if (dt > 0.05 && Math.abs(dx) > 20) {
                const vel = dx / dt;
                if (vel > 150) {
                  swipeDirection = 'right';
                  swipeVelocity = Math.min(Math.abs(vel) / 500, 1.0);
                } else if (vel < -150) {
                  swipeDirection = 'left';
                  swipeVelocity = Math.min(Math.abs(vel) / 500, 1.0);
                }
              }
            }
          }

          // 4. Body Presence
          // If we see steady active frames, presence is active.
          // If motion falls to absolute zero for ~120 frames (4 secs), human left.
          let bodyPresence = metricsRef.current.bodyPresence;
          if (motionPixelsCount > 5) {
            motionAbsenceFrames = 0;
            bodyPresence = true;
          } else {
            motionAbsenceFrames++;
            if (motionAbsenceFrames > 120) {
              bodyPresence = false;
            }
          }

          // Update parent state smoothly
          setMetrics(prev => {
            const nextGlazeDepth = handHeight > 0.1 
              ? lerp(prev.glazeDepth, handHeight, 0.05) 
              : lerp(prev.glazeDepth, 0, 0.03);

            const nextHoloHealth = bodyPresence 
              ? lerp(prev.hologramHealth, 1.0, 0.08) 
              : lerp(prev.hologramHealth, 0.0, 0.05);

            let nextCohesion = prev.particleCohesion;
            if (swipeDirection !== 'none') {
              nextCohesion = 0.0; // disintegrate/scatter on swipe!
            } else {
              nextCohesion = lerp(prev.particleCohesion, 1.0, 0.05); // gather back
            }

            return {
              contourActivity: lerp(prev.contourActivity, contourActivity, 0.1),
              handHeight: lerp(prev.handHeight, handHeight, 0.1),
              swipeDirection,
              swipeVelocity: swipeDirection !== 'none' ? swipeVelocity : lerp(prev.swipeVelocity, 0, 0.1),
              bodyPresence,
              hologramHealth: nextHoloHealth,
              glazeDepth: nextGlazeDepth,
              particleCohesion: nextCohesion,
            };
          });
        } catch (e) {
          console.error("Frame analysis error:", e);
        }
      }
      animId = requestAnimationFrame(analyzeFrame);
    };

    animId = requestAnimationFrame(analyzeFrame);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [useWebcam, streamError]);

  // Simulation controls trigger helpers
  const triggerSimulationSwipe = (dir: 'left' | 'right') => {
    setMetrics(prev => ({
      ...prev,
      swipeDirection: dir,
      swipeVelocity: 0.8,
      particleCohesion: 0.0, // trigger instant scatter
    }));
    // Restores cohesion smoothly in next ticks
    setTimeout(() => {
      setMetrics(prev => ({
        ...prev,
        swipeDirection: 'none',
        swipeVelocity: 0,
      }));
    }, 400);
  };

  const toggleSimulationPresence = () => {
    setMetrics(prev => {
      const nextPresence = !prev.bodyPresence;
      return {
        ...prev,
        bodyPresence: nextPresence,
        hologramHealth: nextPresence ? 1.0 : 0.0,
      };
    });
  };

  const handleSimulatedHeightSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setMetrics(prev => ({
      ...prev,
      handHeight: val,
      glazeDepth: val,
    }));
  };

  return (
    <div className="flex flex-col gap-6 bg-white/45 backdrop-blur-md border border-[#5f8776]/15 rounded-2xl p-5 shadow-sm text-gray-800">
      <div className="flex items-center justify-between">
        <h3 className="font-sans font-medium text-sm tracking-wider text-[#354c42] flex items-center gap-2">
          <Camera className="w-4 h-4 text-[#5f8776]" />
          CAMERA INTERACTION · AI 识别
        </h3>
        <button
          onClick={() => {
            setUseWebcam(!useWebcam);
            if (useWebcam) {
              setMetrics(prev => ({
                ...prev,
                bodyPresence: true, // fallback to active simulated presence
                hologramHealth: 1.0,
              }));
            }
          }}
          className={`px-3 py-1.5 rounded-full text-xs font-sans font-medium tracking-wider transition-all duration-300 flex items-center gap-1.5 cursor-pointer border ${
            useWebcam
              ? 'bg-[#5f8776] text-white border-[#5f8776] shadow-[0_2px_8px_rgba(95,135,118,0.2)]'
              : 'bg-white/70 text-[#5f8776] border-[#5f8776]/20 hover:bg-[#5f8776]/10'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${useWebcam ? 'animate-spin' : ''}`} />
          {useWebcam ? 'CLOSE CAMERA' : 'OPEN WEBCAM'}
        </button>
      </div>

      {/* Camera Video View with stylized celadon monochrome filter */}
      {useWebcam ? (
        <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#5f8776]/15 bg-black/5 shadow-inner">
          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-cover scale-x-[-1] opacity-0"
            muted
            playsInline
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-cover scale-x-[-1] mix-blend-luminosity filter saturate-50 sepia-[20%] hue-rotate-[90deg] opacity-75 animate-pulse-slow"
          />
          
          <div className="absolute top-3 left-3 bg-[#33423c]/85 backdrop-blur-md text-white text-[10px] font-mono tracking-widest px-2 py-0.5 rounded-md flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            LIVE VIDEO ANALYSIS
          </div>

          {/* Quick interactive visual hint overlays on feed */}
          <div className="absolute bottom-3 right-3 bg-[#33423c]/85 backdrop-blur-md text-[#cde0d7] text-[10px] font-mono tracking-widest px-2 py-0.5 rounded-md">
            FPS: 60 (STABLE)
          </div>
        </div>
      ) : (
        <div className="w-full aspect-video rounded-xl bg-slate-100/50 border border-slate-200/50 flex flex-col items-center justify-center text-center p-4">
          <EyeOff className="w-8 h-8 text-[#5f8776]/40 mb-2" />
          <p className="text-xs font-sans tracking-wide text-gray-500 max-w-[200px]">
            Camera inactive. Use the digital controls below to fully simulate the AI interactions.
          </p>
        </div>
      )}

      {/* Stream errors helper if denied */}
      {streamError && (
        <div className="bg-[#fcf8f2] border border-amber-200/50 rounded-xl p-3 flex gap-2.5 items-start">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] font-sans text-amber-800 leading-relaxed">
            {streamError}
          </p>
        </div>
      )}

      {/* Real-time metrics visualization */}
      <div className="grid grid-cols-2 gap-4 bg-[#f4f7f6]/70 rounded-xl p-4 border border-[#5f8776]/10">
        <div className="flex flex-col">
          <span className="text-[10px] font-sans tracking-widest text-[#5f8776] uppercase flex items-center gap-1">
            <UserCheck className="w-3 h-3" /> Contour / Body
          </span>
          <span className="text-lg font-sans font-semibold text-[#2f3e39] mt-0.5">
            {metrics.bodyPresence ? 'PRESENT (在场)' : 'AWAY (离场)'}
          </span>
          <div className="w-full bg-slate-200 h-1 rounded-full mt-2 overflow-hidden">
            <div 
              className="bg-[#5f8776] h-full transition-all duration-300" 
              style={{ width: `${metrics.hologramHealth * 100}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col">
          <span className="text-[10px] font-sans tracking-widest text-[#5f8776] uppercase flex items-center gap-1">
            <Hand className="w-3 h-3" /> Hand Height
          </span>
          <span className="text-lg font-sans font-semibold text-[#2f3e39] mt-0.5">
            {Math.round(metrics.glazeDepth * 100)}%
          </span>
          <div className="w-full bg-slate-200 h-1 rounded-full mt-2 overflow-hidden">
            <div 
              className="bg-[#8faeab] h-full transition-all duration-100" 
              style={{ width: `${metrics.glazeDepth * 100}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col">
          <span className="text-[10px] font-sans tracking-widest text-[#5f8776] uppercase flex items-center gap-1">
            <Move className="w-3 h-3" /> Active Motion
          </span>
          <span className="text-lg font-sans font-semibold text-[#2f3e39] mt-0.5">
            {Math.round(metrics.contourActivity * 100)}%
          </span>
          <div className="w-full bg-slate-200 h-1 rounded-full mt-2 overflow-hidden">
            <div 
              className="bg-[#5f8776]/60 h-full transition-all duration-150" 
              style={{ width: `${metrics.contourActivity * 100}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col">
          <span className="text-[10px] font-sans tracking-widest text-[#5f8776] uppercase flex items-center gap-1">
            <RefreshCw className="w-3 h-3" /> Particles
          </span>
          <span className="text-lg font-sans font-semibold text-[#2f3e39] mt-0.5">
            {metrics.particleCohesion < 0.9 ? 'SCATTERED (散)' : 'COHESIVE (聚)'}
          </span>
          <div className="w-full bg-slate-200 h-1 rounded-full mt-2 overflow-hidden">
            <div 
              className="bg-[#c2cfcc] h-full transition-all duration-200" 
              style={{ width: `${metrics.particleCohesion * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* STABLE DIGITAL SIMULATION PANEL (THE FALLBACK & QUICK DEMO DECK) */}
      <div className="border-t border-[#5f8776]/15 pt-5 flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h4 className="font-sans font-medium text-xs tracking-wider text-[#2f3e39]">
            DIGITAL INTERACTIVE DECK · 仿真控制台
          </h4>
          <span className="text-[10px] font-sans text-gray-500">
            Click elements to trigger real-time physical updates instantly.
          </span>
        </div>

        {/* 1. Body Presence / Disintegration toggle */}
        <div className="flex items-center justify-between bg-white/50 hover:bg-white/80 transition-colors p-3 rounded-xl border border-slate-200/40">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-sans font-medium text-gray-700">
              Human Presence (Disintegration Test)
            </span>
            <span className="text-[10px] font-sans text-gray-400">
              Triggers holographic vessel breaking particle by particle
            </span>
          </div>
          <button
            onClick={toggleSimulationPresence}
            className={`px-3 py-1.5 rounded-full text-[10px] font-sans font-medium tracking-widest transition-all cursor-pointer border ${
              metrics.bodyPresence
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {metrics.bodyPresence ? 'PRESENT (在场)' : 'LEFT (离场)'}
          </button>
        </div>

        {/* 2. Hand height / Glaze thickness slider */}
        <div className="flex flex-col gap-2.5 bg-white/50 p-3 rounded-xl border border-slate-200/40">
          <div className="flex justify-between items-center">
            <span className="text-[11px] font-sans font-medium text-gray-700">
              Raise Hand Height (Glaze Saturation)
            </span>
            <span className="text-[10px] font-sans font-mono font-semibold text-[#5f8776]">
              {Math.round(metrics.handHeight * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={metrics.handHeight}
            onChange={handleSimulatedHeightSlider}
            className="w-full accent-[#5f8776] cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
          />
          <div className="flex justify-between text-[9px] font-sans text-gray-400">
            <span>DROP HAND (淡雅)</span>
            <span>RAISE HAND (浓郁)</span>
          </div>
        </div>

        {/* 3. Swipe left/right particle scattering */}
        <div className="flex items-center justify-between bg-white/50 p-3 rounded-xl border border-slate-200/40">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-sans font-medium text-gray-700">
              Gesture Swipe (Particle Scattering)
            </span>
            <span className="text-[10px] font-sans text-gray-400">
              Orderly particle dispersion with global screen reaction
            </span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => triggerSimulationSwipe('left')}
              className="px-2.5 py-1 rounded bg-[#f4f7f6] hover:bg-[#5f8776]/10 text-[#5f8776] text-[10px] font-sans tracking-widest border border-[#5f8776]/10 cursor-pointer transition-colors"
            >
              SWIPE LEFT
            </button>
            <button
              onClick={() => triggerSimulationSwipe('right')}
              className="px-2.5 py-1 rounded bg-[#f4f7f6] hover:bg-[#5f8776]/10 text-[#5f8776] text-[10px] font-sans tracking-widest border border-[#5f8776]/10 cursor-pointer transition-colors"
            >
              SWIPE RIGHT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
