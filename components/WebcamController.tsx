import React, { useEffect, useRef, useState } from 'react';
import { useFlight } from '../context/FlightContext';
import { processLandmarks } from '../utils/gestureUtils';
import { PoseResults } from '../types';
import { Camera, RefreshCw, AlertTriangle } from 'lucide-react';

const WebcamController: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { flightStateRef, poseLandmarksRef, poseMaskRef, isFlightActive } = useFlight();
  const [cameraReady, setCameraReady] = useState(false);
  const [permissionError, setPermissionError] = useState(false);
  const [retryTrigger, setRetryTrigger] = useState(0);

  useEffect(() => {
    if (!isFlightActive) return;

    let camera: any = null;
    let pose: any = null;
    let isMounted = true;

    setPermissionError(false);
    setCameraReady(false);

    const onResults = (results: PoseResults) => {
      // 1. Process flight mechanics
      if (results.poseLandmarks) {
        const updates = processLandmarks(results.poseLandmarks, flightStateRef.current);
        Object.assign(flightStateRef.current, updates);

        // 2. Store raw data for the visualizer
        poseLandmarksRef.current = results.poseLandmarks;
      }
      
      // 3. Store Segmentation Mask for "Spirit" visualization
      if (results.segmentationMask) {
        poseMaskRef.current = results.segmentationMask;
      }
    };

    const initMediaPipe = async () => {
      if (!window.Pose || !window.Camera) {
        console.error("MediaPipe scripts not loaded");
        return;
      }

      pose = new window.Pose({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
        },
      });

      pose.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: true, // Enable silhouette generation
        smoothSegmentation: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      pose.onResults(onResults);

      if (videoRef.current) {
        camera = new window.Camera(videoRef.current, {
          onFrame: async () => {
            if (videoRef.current && pose) {
              await pose.send({ image: videoRef.current });
            }
          },
          width: 640,
          height: 480,
        });
        
        try {
          await camera.start();
          if (isMounted) setCameraReady(true);
        } catch (e) {
            console.error(e);
            if (isMounted) setPermissionError(true);
        }
      }
    };

    initMediaPipe();

    return () => {
      isMounted = false;
      if (camera) camera.stop();
      if (pose) pose.close();
    };
  }, [isFlightActive, flightStateRef, poseLandmarksRef, poseMaskRef, retryTrigger]);

  if (!isFlightActive) return null;

  return (
    <>
      <video
        ref={videoRef}
        className="hidden" // Hide the raw feed
        playsInline
        muted
      />
      {/* Debug View / Permission Request if needed */}
      {!cameraReady && !permissionError && (
         <div className="absolute top-4 left-4 z-50 bg-black/50 text-sky-cyan px-4 py-2 rounded-full border border-sky-cyan/30 flex items-center gap-2 backdrop-blur-md animate-pulse">
            <Camera size={16} />
            <span className="text-sm">正在初始化体感传感器...</span>
         </div>
      )}
      {permissionError && (
          <div className="absolute top-0 left-0 w-full h-full z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center">
             <div className="bg-red-950/50 border border-red-500/50 p-8 rounded-2xl max-w-md w-full shadow-2xl">
               <AlertTriangle size={48} className="mx-auto mb-4 text-red-500" />
               <h3 className="text-2xl font-bold mb-2 text-white">摄像头错误</h3>
               <p className="text-white/70 mb-6">
                 无法访问您的摄像头。这通常是由于权限被拒绝或摄像头被其他应用占用导致的。
               </p>
               
               <button 
                 onClick={() => setRetryTrigger(prev => prev + 1)}
                 className="flex items-center justify-center gap-2 w-full py-3 bg-white text-black font-bold rounded-lg hover:bg-gray-200 transition-colors"
               >
                 <RefreshCw size={18} />
                 重试
               </button>
             </div>
          </div>
      )}
    </>
  );
};

export default WebcamController;