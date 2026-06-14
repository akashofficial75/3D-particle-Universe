/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HelpCircle } from 'lucide-react';
import { HandData, HandGesture } from '../types';

interface InteractiveGuideProps {
  activeHand: HandData;
  onSimulateGesture?: (gesture: HandGesture) => void;
}

export const InteractiveGuide: React.FC<InteractiveGuideProps> = ({ activeHand, onSimulateGesture }) => {
  // Compute real-time activity for micro indicators
  const isPinchActive = activeHand.tracked && (activeHand.gesture === 'PINCH' || activeHand.secondGesture === 'PINCH');
  const isOpenPalmActive = activeHand.tracked && (activeHand.gesture === 'OPEN_PALM' || activeHand.secondGesture === 'OPEN_PALM');
  const isFistActive = activeHand.tracked && (activeHand.gesture === 'FIST' || activeHand.gesture === 'HAND_CLOSED' || activeHand.secondGesture === 'FIST' || activeHand.secondGesture === 'HAND_CLOSED');
  const isPeaceActive = activeHand.tracked && (activeHand.gesture === 'PEACE' || activeHand.secondGesture === 'PEACE');
  const isThumbsUpActive = activeHand.tracked && (activeHand.gesture === 'THUMBS_UP' || activeHand.secondGesture === 'THUMBS_UP');
  const isThumbsDownActive = activeHand.tracked && (activeHand.gesture === 'THUMBS_DOWN' || activeHand.secondGesture === 'THUMBS_DOWN');
  const isRockActive = activeHand.tracked && (activeHand.gesture === 'ROCK' || activeHand.secondGesture === 'ROCK');
  const isOneFingerActive = activeHand.tracked && (activeHand.gesture === 'ONE_FINGER' || activeHand.secondGesture === 'ONE_FINGER');
  const isFiveSpreadActive = activeHand.tracked && (activeHand.gesture === 'FIVE_SPREAD' || activeHand.secondGesture === 'FIVE_SPREAD');
  const isThreeFingersActive = activeHand.tracked && (activeHand.gesture === 'THREE_FINGERS' || activeHand.secondGesture === 'THREE_FINGERS');
  const isHandsOpenActive = activeHand.tracked && (activeHand.gesture === 'TWO_HANDS_OPEN' || activeHand.secondGesture === 'TWO_HANDS_OPEN');
  const isClapActive = activeHand.tracked && (activeHand.gesture === 'HAND_CLAP' || activeHand.secondGesture === 'HAND_CLAP');
  const isBothRaisedActive = activeHand.tracked && (activeHand.gesture === 'BOTH_RAISED' || activeHand.secondGesture === 'BOTH_RAISED');

  const guides = [
    {
      id: 'one_finger',
      gesture: 'ONE_FINGER' as HandGesture,
      icon: '☝️',
      label: 'One Finger Point',
      action: 'Laser Beam Stream',
      isActive: isOneFingerActive,
      glowStyle: 'shadow-[0_0_15px_rgba(6,182,212,0.4)] border-cyan-500 bg-cyan-950/20 text-cyan-300',
    },
    {
      id: 'five_spread',
      gesture: 'FIVE_SPREAD' as HandGesture,
      icon: '✋',
      label: 'Fingers Spread',
      action: 'Super-Scatter Particles',
      isActive: isFiveSpreadActive,
      glowStyle: 'shadow-[0_0_15px_rgba(239,68,68,0.4)] border-red-500 bg-red-950/20 text-red-300',
    },
    {
      id: 'pinch',
      gesture: 'PINCH' as HandGesture,
      icon: '👌',
      label: 'Two-Finger Pinch',
      action: 'Strong Attraction',
      isActive: isPinchActive,
      glowStyle: 'shadow-[0_0_15px_rgba(16,185,129,0.4)] border-emerald-500 bg-emerald-950/20 text-emerald-100',
    },
    {
      id: 'peace',
      gesture: 'PEACE' as HandGesture,
      icon: '✌️',
      label: 'Peace Sign',
      action: 'Change Color Theme',
      isActive: isPeaceActive,
      glowStyle: 'shadow-[0_0_15px_rgba(236,72,153,0.4)] border-pink-500 bg-pink-950/20 text-pink-300',
    },
    {
      id: 'thumbs_up',
      gesture: 'THUMBS_UP' as HandGesture,
      icon: '👍',
      label: 'Thumbs Up',
      action: 'Particle Overdrive',
      isActive: isThumbsUpActive,
      glowStyle: 'shadow-[0_0_15px_rgba(245,158,11,0.4)] border-amber-500 bg-amber-950/20 text-amber-200',
    },
    {
      id: 'thumbs_down',
      gesture: 'THUMBS_DOWN' as HandGesture,
      icon: '👎',
      label: 'Thumbs Down',
      action: 'Slow / Freeze Motion',
      isActive: isThumbsDownActive,
      glowStyle: 'shadow-[0_0_15px_rgba(99,102,241,0.4)] border-indigo-500 bg-indigo-950/20 text-indigo-300',
    },
    {
      id: 'rock',
      gesture: 'ROCK' as HandGesture,
      icon: '🤟',
      label: 'Rock Sign',
      action: 'Trigger Neon Mode',
      isActive: isRockActive,
      glowStyle: 'shadow-[0_0_15px_rgba(168,85,247,0.4)] border-purple-500 bg-purple-950/20 text-purple-200',
    },
    {
      id: 'three_fingers',
      gesture: 'THREE_FINGERS' as HandGesture,
      icon: '🖖',
      label: 'Three Fingers',
      action: 'Switch Shapes',
      isActive: isThreeFingersActive,
      glowStyle: 'shadow-[0_0_15px_rgba(14,165,233,0.4)] border-sky-500 bg-sky-950/20 text-sky-200',
    },
    {
      id: 'open_palm',
      gesture: 'OPEN_PALM' as HandGesture,
      icon: '🖐',
      label: 'Open Palm',
      action: 'Smoothly Scatter All',
      isActive: isOpenPalmActive,
      glowStyle: 'shadow-[0_0_15px_rgba(244,63,94,0.4)] border-rose-500 bg-rose-950/20 text-rose-350',
    },
    {
      id: 'fist',
      gesture: 'HAND_CLOSED' as HandGesture,
      icon: '✊',
      label: 'Hand Closed / Fist',
      action: 'Reassemble Shape',
      isActive: isFistActive,
      glowStyle: 'shadow-[0_0_15px_rgba(147,51,234,0.4)] border-violet-500 bg-violet-950/20 text-violet-300',
    },
    {
      id: 'hands_open',
      gesture: 'TWO_HANDS_OPEN' as HandGesture,
      icon: '🤲',
      label: 'Two Hands Open',
      action: 'Spiral Galaxy Vortex',
      isActive: isHandsOpenActive,
      glowStyle: 'shadow-[0_0_15px_rgba(20,184,166,0.4)] border-teal-500 bg-teal-950/20 text-teal-300',
    },
    {
      id: 'clap',
      gesture: 'HAND_CLAP' as HandGesture,
      icon: '👏',
      label: 'Hand Clap',
      action: 'Shockwave Blast',
      isActive: isClapActive,
      glowStyle: 'shadow-[0_0_15px_rgba(220,38,38,0.4)] border-red-600 bg-red-950/35 text-red-200',
    },
    {
      id: 'both_raised',
      gesture: 'BOTH_RAISED' as HandGesture,
      icon: '🙌',
      label: 'Both Hands Raised',
      action: 'Enter Cosmic Mode',
      isActive: isBothRaisedActive,
      glowStyle: 'shadow-[0_0_20px_rgba(234,179,8,0.5)] border-yellow-500 bg-yellow-950/25 text-yellow-200 font-bold',
    },
  ];

  const handleCardClick = (targetGesture: HandGesture) => {
    if (onSimulateGesture) {
      if (activeHand.tracked && activeHand.gesture === targetGesture) {
        onSimulateGesture('NONE'); // Toggle off
      } else {
        onSimulateGesture(targetGesture);
      }
    }
  };

  return (
    <div className="absolute top-[88px] left-4 z-20 w-72 select-none pointer-events-none">
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md p-4 shadow-2xl flex flex-col gap-3 pointer-events-auto border-glow">
        
        {/* Core title badge */}
        <div className="flex items-center gap-2 border-b border-zinc-800/60 pb-2.5">
          <HelpCircle className="text-cyan-400 animate-pulse" size={15} />
          <div>
            <h2 className="text-[11px] font-bold tracking-widest uppercase text-zinc-100 font-sans">
              Dynamic Gesture Guide
            </h2>
            <p className="text-[9px] text-zinc-400 font-sans leading-none mt-0.5">
              Interactive Telemetry &bull; Click card to test
            </p>
          </div>
        </div>

        {/* List of interactive guides - compact scrollable */}
        <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[320px] pr-1.5 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
          {guides.map((item) => (
            <div
              key={item.id}
              onClick={() => handleCardClick(item.gesture)}
              className={`flex items-center gap-3 p-2 rounded-xl border transition-all duration-350 cursor-pointer ${
                item.isActive
                  ? item.glowStyle + ' scale-[1.02] border-opacity-100'
                  : 'border-zinc-900 bg-zinc-900/10 hover:border-zinc-800/80 hover:bg-zinc-900/30 text-zinc-400'
              }`}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-zinc-950/80 text-base font-semibold border border-zinc-800/40 flex-shrink-0 transition-transform duration-300 hover:scale-105">
                {item.icon}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-bold leading-tight font-sans tracking-wide">
                  {item.label}
                </div>
                <div className={`text-[8.5px] font-medium leading-none mt-0.5 tracking-wider font-mono truncate uppercase ${
                  item.isActive ? 'text-zinc-100 font-bold' : 'text-zinc-500'
                }`}>
                  {item.action}
                </div>
              </div>

              {/* Glowing active indicator */}
              <div className="w-1.5 h-1.5 rounded-full flex-shrink-0 flex items-center justify-center">
                <div className={`w-1.5 h-1.5 rounded-full ${
                  item.isActive ? 'bg-cyan-400 animate-ping' : 'bg-transparent'
                }`} />
              </div>
            </div>
          ))}
        </div>

        {/* Bottom tracker feedback */}
        <div className="bg-zinc-900/35 border border-zinc-800/30 rounded-lg p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 justify-between">
            <span className="text-[8px] font-mono text-zinc-500 uppercase">Input Stream:</span>
            {activeHand.tracked ? (
              <span className="text-[8.5px] font-mono text-cyan-400 font-bold bg-cyan-950/60 border border-cyan-500/20 rounded px-1.5 py-0.5 animate-pulse">
                {activeHand.gesture !== 'NONE' ? `PRIMARY: ${activeHand.gesture}` : 'READY'}
              </span>
            ) : (
              <span className="text-[8.5px] font-mono text-zinc-500">READY</span>
            )}
          </div>
          {activeHand.hasSecondHand && (
            <div className="flex items-center gap-2 justify-between border-t border-zinc-900/60 pt-1.5">
              <span className="text-[8px] font-mono text-zinc-500 uppercase">Aux Stream:</span>
              <span className="text-[8.5px] font-mono text-fuchsia-400 font-bold bg-fuchsia-950/60 border border-fuchsia-500/20 rounded px-1.5 py-0.5">
                {activeHand.secondGesture ? `SECONDARY: ${activeHand.secondGesture}` : 'READY'}
              </span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default InteractiveGuide;
