import React, { useState, useEffect, useRef } from 'react';
import { Zap, Gauge, Battery, Thermometer, Fan, AlertTriangle } from 'lucide-react';

function AnimatedNumber({ value, duration = 400, isDecimal = false }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTimestamp = null;
    const endValue = parseFloat(value);
    
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setCount(progress * endValue);
      if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }, [value, duration]);

  return <span>{isDecimal ? count.toFixed(1) : Math.floor(count)}</span>;
}

const Tooltip = ({ content }) => (
  <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 pointer-events-none scale-95 group-hover:scale-100">
    <div className="bg-slate-900 border border-slate-700 text-slate-300 text-[10px] py-1 px-2 rounded whitespace-nowrap shadow-xl backdrop-blur-md">
      {content}
    </div>
  </div>
);

const StatusDot = ({ status }) => {
  const colorClass = status === 'critical' ? 'bg-red-500 animate-ping' : 
                     status === 'warning' ? 'bg-orange-500 animate-pulse' : 
                     'bg-emerald-500';
  const baseClass = status === 'critical' ? 'bg-red-500' : 
                    status === 'warning' ? 'bg-orange-500' : 
                    'bg-emerald-500';
  return (
    <div className="relative flex h-2 w-2">
      {(status === 'critical' || status === 'warning') && <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${colorClass}`}></span>}
      <span className={`relative inline-flex rounded-full h-2 w-2 ${baseClass}`}></span>
    </div>
  );
};

export default function LivePowerTelemetry({ motor, battery }) {
  const [power, setPower] = useState(0);
  const [rpm, setRpm] = useState(0);
  const [voltage, setVoltage] = useState(0);
  const [temp, setTemp] = useState(25);
  
  // Interactivity State
  const [driveMode, setDriveMode] = useState('Auto'); // Auto, City, Highway, Sport, Manual
  const [manualThrottle, setManualThrottle] = useState(50);
  
  const manualThrottleRef = useRef(50);
  const driveModeRef = useRef('Auto');

  useEffect(() => { manualThrottleRef.current = manualThrottle; }, [manualThrottle]);
  useEffect(() => { driveModeRef.current = driveMode; }, [driveMode]);

  if (!motor || !battery) return null;

  const batteryVoltage = battery.name === 'Lithium-ion' ? 350 : battery.name === 'Solid-State' ? 400 : 380;
  
  // Real-time telemetry simulation
  useEffect(() => {
    let currentTemp = 25;
    const interval = setInterval(() => {
      let target = 0;
      const time = Date.now() / 2000;
      const mode = driveModeRef.current;
      
      // Calculate target throttle based on scenario
      if (mode === 'Auto') {
        target = 0.4 + (Math.sin(time) * 0.4);
      } else if (mode === 'City') {
        target = 0.2 + (Math.sin(time * 2) * 0.2);
      } else if (mode === 'Highway') {
        target = 0.65 + (Math.sin(time / 2) * 0.05);
      } else if (mode === 'Sport') {
        target = 0.85 + (Math.sin(time * 3) * 0.15);
      } else if (mode === 'Manual') {
        target = manualThrottleRef.current / 100;
      }

      // Add minimal mechanical noise
      const noise = (Math.random() * 0.05); 
      let factor = target + noise; 
      if (factor > 1) factor = 1;
      if (factor < 0) factor = 0;
      
      const newPowerDraw = motor.power * factor;
      
      const rpmOscillation = (Math.random() - 0.5) * 0.02;
      let rpmFactor = factor + rpmOscillation;
      if (rpmFactor < 0) rpmFactor = 0;
      if (rpmFactor > 1) rpmFactor = 1;
      const newRPM = motor.maxRpm * rpmFactor;
      
      const voltNoise = (Math.random() - 0.5) * 0.01;
      const newVoltage = batteryVoltage * (1 - (factor * 0.03)) * (1 + voltNoise);
      
      const targetTemp = 25 + (factor * 75);
      currentTemp = currentTemp + (targetTemp - currentTemp) * 0.05; // Thermal mass lerp
      
      setPower(newPowerDraw);
      setRpm(newRPM);
      setVoltage(newVoltage);
      setTemp(currentTemp);
    }, 500);
    return () => clearInterval(interval);
  }, [motor, battery, batteryVoltage]);

  // Threshold Logic
  const getMetricPercentage = (val, max) => Math.min(Math.max((val / max) * 100, 0), 100);

  const powerPctRaw = (power / motor.power) * 100;
  const powerStatus = powerPctRaw > 90 ? 'critical' : powerPctRaw > 70 ? 'warning' : 'safe';
  
  const rpmPctRaw = (rpm / motor.maxRpm) * 100;
  const rpmStatus = rpmPctRaw > 95 ? 'critical' : rpmPctRaw > 85 ? 'warning' : 'safe';

  const voltPctRaw = (voltage / batteryVoltage) * 100;
  const voltStatus = voltPctRaw < 90 || voltPctRaw > 110 ? 'critical' : 
                    (voltPctRaw >= 90 && voltPctRaw < 95) || (voltPctRaw > 105 && voltPctRaw <= 110) ? 'warning' : 'safe';

  const tempStatus = temp > 90 ? 'critical' : temp > 70 ? 'warning' : 'safe';

  const getStatusColor = (status, type = 'text') => {
    if (status === 'critical') return type === 'text' ? 'text-red-500' : 'bg-red-500';
    if (status === 'warning') return type === 'text' ? 'text-orange-500' : 'bg-orange-500';
    return type === 'text' ? 'text-cyan-400' : 'bg-cyan-400';
  };

  const powerBarPct = getMetricPercentage(power, motor.power);
  const rpmBarPct = getMetricPercentage(rpm, motor.maxRpm);
  const voltageBarPct = getMetricPercentage(voltage - (batteryVoltage * 0.8), (batteryVoltage * 1.1) - (batteryVoltage * 0.8));
  const tempBarPct = getMetricPercentage(temp, 120);

  const isActive = powerPctRaw > 5;

  // Active Alerts Logic
  const alerts = [];
  if (tempStatus === 'critical') alerts.push("CRITICAL: Motor temperature exceeding safety limits!");
  if (voltStatus === 'critical') alerts.push("WARNING: Battery voltage unstable under load!");
  if (rpmStatus === 'critical') alerts.push("WARNING: Approaching structural RPM maximum!");

  // Cooling Fan Logic
  const fanSpeed = temp > 80 ? 100 : temp > 40 ? ((temp - 40) / 40) * 100 : 0;

  return (
    <div className="relative bg-[#0b0f19] rounded-xl border border-cyan-500/40 p-5 shadow-[0_0_20px_rgba(6,182,212,0.15)] overflow-hidden flex flex-col gap-4">
      
      {/* Title & Interactive Controls */}
      <div className="flex flex-col gap-3">
        <h2 className={`text-xs font-bold text-cyan-400 flex items-center gap-2 uppercase tracking-widest border-b border-cyan-500/20 pb-2 ${isActive ? 'animate-title-active' : ''} transition-all duration-300`}>
          <span className={`w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] ${isActive ? 'animate-ping' : ''}`}></span>
          Live Power Telemetry
        </h2>

        {/* INTERACTIVE THROTTLE CONTROL & SCENARIOS */}
        <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-700/50">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Drive Scenario</span>
            <div className="flex gap-1">
              {['Auto', 'City', 'Highway', 'Sport', 'Manual'].map(m => (
                <button 
                  key={m} 
                  onClick={() => setDriveMode(m)}
                  className={`text-[9px] px-2 py-1 rounded font-bold transition-all ${
                    driveMode === m 
                      ? 'bg-cyan-500 text-slate-900 shadow-[0_0_10px_rgba(6,182,212,0.3)]' 
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          
          <div className={`transition-all duration-300 ${driveMode === 'Manual' ? 'opacity-100' : 'opacity-50 hover:opacity-80'}`}>
            <div className="flex justify-between text-[10px] text-cyan-400 font-bold mb-1.5">
              <span>Manual Throttle</span>
              <span>{manualThrottle}%</span>
            </div>
            <input 
              type="range" min="0" max="100" 
              value={manualThrottle} 
              onChange={(e) => {
                setManualThrottle(parseInt(e.target.value));
                setDriveMode('Manual');
              }}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer 
                         [&::-webkit-slider-thumb]:appearance-none 
                         [&::-webkit-slider-thumb]:w-4 
                         [&::-webkit-slider-thumb]:h-4 
                         [&::-webkit-slider-thumb]:bg-cyan-500 
                         [&::-webkit-slider-thumb]:rounded-full
                         [&::-moz-range-thumb]:w-4 
                         [&::-moz-range-thumb]:h-4 
                         [&::-moz-range-thumb]:bg-cyan-500 
                         [&::-moz-range-thumb]:border-none 
                         [&::-moz-range-thumb]:rounded-full"
            />
          </div>
        </div>
      </div>

      {/* 2x2 Grid */}
      <div className="grid grid-cols-2 gap-4">
        
        {/* 1. POWER DRAW */}
        <div className={`relative bg-slate-900/80 backdrop-blur-sm rounded-xl p-3.5 border transition-all duration-300 group hover:scale-[1.05] hover:z-10 ${
          powerStatus === 'critical' ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 
          powerStatus === 'warning' ? 'border-orange-500/80 shadow-[0_0_15px_rgba(249,115,22,0.2)]' : 
          'border-slate-700/80 hover:border-cyan-500/50 hover:shadow-[0_0_15px_rgba(6,182,212,0.2)]'
        }`}>
          <Tooltip content="Power Draw: Energy used by motor" />
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase">
              <Zap className={`w-4 h-4 transition-transform duration-300 ${powerStatus === 'safe' ? 'text-cyan-400 group-hover:scale-125' : powerStatus === 'critical' ? 'text-red-500 animate-pulse' : 'text-orange-500'}`} /> 
              Power Draw
            </div>
            <StatusDot status={powerStatus} />
          </div>
          <div className={`text-2xl font-mono tracking-tight mb-3 transition-colors duration-300 ${powerStatus === 'safe' ? 'text-cyan-400' : getStatusColor(powerStatus)}`}>
            <AnimatedNumber value={power} isDecimal /> <span className="text-[10px] text-slate-500 font-sans tracking-normal">kW</span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden relative">
            <div className={`absolute top-0 left-0 h-full transition-all duration-[400ms] ease-out bg-flowing-dashes ${powerStatus === 'safe' ? 'bg-cyan-400' : getStatusColor(powerStatus, 'bg')}`} style={{width: `${powerBarPct}%`}}></div>
          </div>
        </div>

        {/* 2. MOTOR RPM */}
        <div className={`relative bg-slate-900/80 backdrop-blur-sm rounded-xl p-3.5 border transition-all duration-300 group hover:scale-[1.05] hover:z-10 ${
          rpmStatus === 'critical' ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 
          rpmStatus === 'warning' ? 'border-orange-500/80 shadow-[0_0_15px_rgba(249,115,22,0.2)]' : 
          'border-slate-700/80 hover:border-amber-500/50 hover:shadow-[0_0_15px_rgba(245,158,11,0.2)]'
        } ${rpmStatus !== 'safe' ? 'animate-tilt' : ''}`}>
          <Tooltip content="Motor RPM: Rotations per minute" />
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase">
              <Gauge className={`w-4 h-4 transition-transform duration-300 ${rpmStatus === 'safe' ? 'text-amber-500 group-hover:scale-125' : rpmStatus === 'critical' ? 'text-red-500 animate-pulse' : 'text-orange-500'}`} /> 
              Motor RPM
            </div>
            <StatusDot status={rpmStatus} />
          </div>
          <div className="flex justify-between items-end">
            <div className={`text-2xl font-mono tracking-tight transition-colors duration-300 ${rpmStatus === 'safe' ? 'text-amber-500' : getStatusColor(rpmStatus)}`}>
              <AnimatedNumber value={rpm} /> <span className="text-[10px] text-slate-500 font-sans tracking-normal block leading-tight">RPM</span>
            </div>
            <svg className="w-10 h-10 transform -rotate-90">
              <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="transparent" className="text-slate-800" />
              <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="transparent" strokeDasharray={100} strokeDashoffset={100 - rpmBarPct} className={`transition-all duration-[400ms] ${rpmStatus === 'safe' ? 'text-amber-500' : getStatusColor(rpmStatus)}`} />
            </svg>
          </div>
        </div>

        {/* 3. BATTERY VOLTAGE */}
        <div className={`relative bg-slate-900/80 backdrop-blur-sm rounded-xl p-3.5 border transition-all duration-300 group hover:scale-[1.05] hover:z-10 ${
          voltStatus === 'critical' ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 
          voltStatus === 'warning' ? 'border-orange-500/80 shadow-[0_0_15px_rgba(249,115,22,0.2)]' : 
          'border-slate-700/80 hover:border-emerald-500/50 hover:shadow-[0_0_15px_rgba(16,185,129,0.2)]'
        }`}>
          <Tooltip content="Battery Voltage: Current output voltage" />
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase">
              <Battery className={`w-4 h-4 transition-transform duration-300 ${voltStatus === 'safe' ? 'text-emerald-400 group-hover:scale-125' : voltStatus === 'critical' ? 'text-red-500 animate-pulse' : 'text-orange-500'}`} /> 
              Voltage
            </div>
            <StatusDot status={voltStatus} />
          </div>
          <div className={`text-2xl font-mono tracking-tight mb-3 transition-colors duration-300 ${voltStatus === 'safe' ? 'text-emerald-400' : getStatusColor(voltStatus)}`}>
            <AnimatedNumber value={voltage} isDecimal /> <span className="text-[10px] text-slate-500 font-sans tracking-normal">V</span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div className={`h-full transition-all duration-[400ms] ease-out ${voltStatus === 'safe' ? 'bg-emerald-400' : getStatusColor(voltStatus, 'bg')}`} style={{width: `${voltageBarPct}%`}}></div>
          </div>
        </div>

        {/* 4. MOTOR TEMPERATURE */}
        <div className={`relative bg-slate-900/80 backdrop-blur-sm rounded-xl p-3.5 border transition-all duration-300 group hover:scale-[1.05] hover:z-10 ${
          tempStatus === 'critical' ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-shake-critical' : 
          tempStatus === 'warning' ? 'border-orange-500/80 shadow-[0_0_15px_rgba(249,115,22,0.2)]' : 
          'border-slate-700/80 hover:border-emerald-500/50 hover:shadow-[0_0_15px_rgba(16,185,129,0.2)]'
        }`}>
          <Tooltip content="Motor Temp: Current operating temperature" />
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase">
              <Thermometer className={`w-4 h-4 transition-transform duration-300 ${tempStatus === 'safe' ? 'text-emerald-400 group-hover:scale-125' : tempStatus === 'critical' ? 'text-red-500 animate-pulse' : 'text-orange-500'}`} /> 
              Motor Temp
            </div>
            <StatusDot status={tempStatus} />
          </div>
          <div className="flex justify-between items-end h-[44px]">
            <div>
              <div className={`text-2xl font-mono tracking-tight transition-colors duration-300 ${tempStatus === 'safe' ? 'text-emerald-400' : getStatusColor(tempStatus)}`}>
                <AnimatedNumber value={temp} isDecimal /> <span className="text-[10px] text-slate-500 font-sans tracking-normal block leading-tight">°C</span>
              </div>
              <div className="flex items-center gap-1 mt-1">
                <Fan className={`w-3 h-3 ${fanSpeed > 0 ? 'text-cyan-400 animate-[spin_linear_infinite]' : 'text-slate-600'}`} style={{ animationDuration: fanSpeed > 0 ? `${100 / fanSpeed}s` : '0s' }} />
                <span className="text-[9px] text-slate-400">Fan: {Math.round(fanSpeed)}%</span>
              </div>
            </div>
            <div className="w-2.5 h-full bg-slate-800 rounded-full overflow-hidden flex flex-col justify-end">
              <div className={`w-full transition-all duration-[400ms] ease-out ${tempStatus === 'safe' ? 'bg-emerald-400' : getStatusColor(tempStatus, 'bg')}`} style={{height: `${tempBarPct}%`}}></div>
            </div>
          </div>
        </div>

      </div>

      {/* ACTIVE ALERTS / TOASTS */}
      {alerts.length > 0 && (
        <div className="mt-2 space-y-1">
          {alerts.map((alert, idx) => (
            <div key={idx} className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 p-2 rounded text-[10px] text-red-400 font-bold animate-pulse">
              <AlertTriangle className="w-3 h-3 flex-shrink-0" />
              <span>{alert}</span>
            </div>
          ))}
        </div>
      )}
      
    </div>
  );
}
