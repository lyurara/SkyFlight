import React, { createContext, useContext, useRef, useState, useCallback } from 'react';
import { FlightState, Landmark } from '../types';

interface FlightContextType {
  flightStateRef: React.MutableRefObject<FlightState>;
  poseLandmarksRef: React.MutableRefObject<Landmark[] | null>; // Store raw landmarks
  poseMaskRef: React.MutableRefObject<any>; // Store segmentation mask
  setFlightActive: (active: boolean) => void;
  isFlightActive: boolean;
  isGuideOpen: boolean; 
  setGuideOpen: (open: boolean) => void; 
}

const defaultState: FlightState = {
  speed: 0,
  speedKmh: 0,
  altitude: 0,
  yaw: 0,
  heading: 0, // 累积航向（度）
  isBoosting: false,
  isFlying: false,
  altitudeLocked: false,
  isGrounded: true,
};

const FlightContext = createContext<FlightContextType | null>(null);

export const FlightProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const flightStateRef = useRef<FlightState>({ ...defaultState });
  const poseLandmarksRef = useRef<Landmark[] | null>(null); 
  const poseMaskRef = useRef<any>(null); 
  const [isFlightActive, setFlightActiveState] = useState(false);
  const [isGuideOpen, setGuideOpen] = useState(false); 

  const setFlightActive = useCallback((active: boolean) => {
    setFlightActiveState(active);
    flightStateRef.current.isFlying = active;
  }, []);

  return (
    <FlightContext.Provider value={{ 
      flightStateRef, 
      poseLandmarksRef, 
      poseMaskRef, 
      setFlightActive, 
      isFlightActive,
      isGuideOpen,
      setGuideOpen
    }}>
      {children}
    </FlightContext.Provider>
  );
};

export const useFlight = () => {
  const context = useContext(FlightContext);
  if (!context) throw new Error("useFlight must be used within FlightProvider");
  return context;
};