import React, { useState, useEffect } from 'react';
import { 
  Zap, Battery, Gauge, Clock, DollarSign, Activity,
  Cpu, Settings, Workflow, Info, Leaf, TrendingUp, AlertCircle,
  Car, ShieldCheck, Thermometer
} from 'lucide-react';
import LivePowerTelemetry from './components/LivePowerTelemetry';

// --- CUSTOM HOOK: Animated Counter ---
function AnimatedNumber({ value, duration = 600, suffix = "", prefix = "", isDecimal = false }) {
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

  return <span>{prefix}{isDecimal ? count.toFixed(1) : Math.floor(count)}{suffix}</span>;
}

// --- DATA STRUCTURES ---
const MOTORS = {
  'AC Induction': {
    name: 'AC Induction', power: 150, torque: 250, maxRpm: 12000, efficiency: 95, cost: 8000,
    working: "Uses rotating magnetic field to induce current.",
    env: "Moderate - Copper/Aluminum", heat: "Medium",
    maintenance: "Low - Few moving parts"
  },
  'BLDC': {
    name: 'BLDC', power: 180, torque: 280, maxRpm: 14000, efficiency: 97, cost: 12000,
    working: "Electronic commutation controls current direction.",
    env: "High - Rare Earth Magnets", heat: "Low",
    maintenance: "Very Low - No brushes to wear"
  },
  'Switched Reluctance': {
    name: 'Switched Reluctance', power: 160, torque: 240, maxRpm: 10000, efficiency: 93, cost: 6500,
    working: "Magnetic field pulls rotor to lowest reluctance position.",
    env: "Low - No Magnets Used", heat: "High",
    maintenance: "Low - Simple rugged rotor"
  }
};

const BATTERIES = {
  'Lithium-ion': {
    name: 'Lithium-ion', capacity: 75, chargeTime: 8, cost: 15000, energyDensity: 250, lifespan: '8-10 years',
    working: "Chemical reactions between cathode and anode.",
    safety: "Requires complex active cooling",
    temp: "-20°C to 60°C"
  },
  'Solid-State': {
    name: 'Solid-State', capacity: 100, chargeTime: 4, cost: 22000, energyDensity: 400, lifespan: '10-15 years',
    working: "Solid electrolyte replaces liquid for higher energy density.",
    safety: "High thermal stability, non-flammable",
    temp: "-30°C to 100°C"
  },
  'NMC LFP': {
    name: 'NMC LFP', capacity: 85, chargeTime: 6, cost: 18000, energyDensity: 300, lifespan: '10-12 years',
    working: "Iron phosphate cathode offers excellent chemical stability.",
    safety: "Very stable, low fire risk",
    temp: "-20°C to 70°C"
  }
};

const PRESETS = [
  { id: 'budget', name: 'Budget EV', motor: 'AC Induction', battery: 'Lithium-ion', icon: Car, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  { id: 'economy', name: 'Economy EV', motor: 'Switched Reluctance', battery: 'NMC LFP', icon: Activity, color: 'text-cyan-400', bg: 'bg-cyan-400/10' },
  { id: 'performance', name: 'Performance EV', motor: 'BLDC', battery: 'Solid-State', icon: Zap, color: 'text-rose-400', bg: 'bg-rose-400/10' }
];

export default function App() {
  const [selectedMotorId, setSelectedMotorId] = useState('BLDC');
  const [selectedBatteryId, setSelectedBatteryId] = useState('Solid-State');

  const motor = MOTORS[selectedMotorId];
  const battery = BATTERIES[selectedBatteryId];

  // Calculations
  const calcRange = Math.round((battery.capacity / 0.15) * (motor.efficiency / 100));
  const totalCost = motor.cost + battery.cost + 5000;
  const chargeTimeHrs = battery.chargeTime * 0.7; // 10-80% 
  
  // Baseline for comparison (AC Induction + Li-ion)
  const baseRange = Math.round((75 / 0.15) * 0.95);
  const rangeDiff = Math.round(((calcRange - baseRange) / baseRange) * 100);

  // Cost Analysis (5 years TCO)
  const avgGas5Year = 35000 + (5 * 2500); // 35k base + $2.5k gas/yr
  const evTotalOwnership = totalCost + (5 * 400); // totalCost + $400 electricity/yr
  const fiveYearSavings = avgGas5Year - evTotalOwnership;

  const formatCurrency = (num) => (num / 1000).toFixed(1) + 'k';

  // --- SVG DIAGRAMS ---
  const MotorSVG = () => (
    <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_15px_rgba(14,165,233,0.4)]">
      <circle cx="50" cy="50" r="40" fill="none" stroke="#0ea5e9" strokeWidth="2" strokeDasharray="5,5" className="animate-[spin_6s_linear_infinite]" />
      <circle cx="50" cy="50" r="25" fill="#0ea5e9" opacity="0.2" />
      {motor.name === 'AC Induction' && (
        <>
          <rect x="45" y="20" width="10" height="60" fill="#0ea5e9" opacity="0.6" className="animate-[spin_2s_linear_infinite]" style={{transformOrigin: '50% 50%'}}/>
          <path d="M 20 50 Q 50 10 80 50" fill="none" stroke="#fff" opacity="0.3" strokeWidth="1" />
        </>
      )}
      {motor.name === 'BLDC' && (
        <polygon points="50,15 85,75 15,75" fill="none" stroke="#0ea5e9" strokeWidth="3" className="animate-[spin_3s_linear_infinite]" style={{transformOrigin: '50% 50%'}} />
      )}
      {motor.name === 'Switched Reluctance' && (
        <rect x="35" y="35" width="30" height="30" fill="none" stroke="#0ea5e9" strokeWidth="4" className="animate-[spin_4s_linear_infinite]" style={{transformOrigin: '50% 50%'}}/>
      )}
      <circle cx="50" cy="50" r="10" fill="#fff" opacity="0.9" />
    </svg>
  );

  const BatterySVG = () => (
    <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_15px_rgba(249,115,22,0.4)]">
      <rect x="10" y="20" width="80" height="60" rx="5" fill="none" stroke="#f97316" strokeWidth="3" />
      <rect x="90" y="40" width="6" height="20" fill="#f97316" />
      
      {battery.name === 'Lithium-ion' && (
        <g opacity="0.8">
          {[...Array(6)].map((_, i) => (
             <circle key={i} cx={25 + (i%3)*25} cy={35 + Math.floor(i/3)*30} r="8" fill="#f97316" className="animate-pulse" style={{animationDelay: `${i*0.2}s`}}/>
          ))}
        </g>
      )}
      {battery.name === 'Solid-State' && (
        <g opacity="0.8">
           <rect x="15" y="25" width="70" height="12" fill="#f97316" className="animate-pulse" />
           <rect x="15" y="44" width="70" height="12" fill="#f97316" className="animate-pulse" style={{animationDelay: '0.3s'}}/>
           <rect x="15" y="63" width="70" height="12" fill="#f97316" className="animate-pulse" style={{animationDelay: '0.6s'}}/>
        </g>
      )}
      {battery.name === 'NMC LFP' && (
        <g opacity="0.8">
          {[...Array(4)].map((_, i) => (
             <rect key={i} x={15 + i*18} y="25" width="14" height="50" fill="#f97316" className="animate-pulse" style={{animationDelay: `${i*0.15}s`}}/>
          ))}
        </g>
      )}
    </svg>
  );

  return (
    <div className="min-h-screen bg-tech-dark text-slate-200 p-4 font-sans overflow-x-hidden">
      
      {/* HEADER */}
      <header className="mb-6 pb-4 border-b border-panel-border flex flex-wrap items-center justify-between gap-4 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-electric-blue/10 rounded-lg border border-electric-blue/30 shadow-[0_0_15px_rgba(14,165,233,0.3)]">
            <Zap className="text-electric-blue w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-wider text-white">EV SIMULATOR</h1>
            <p className="text-xs text-electric-blue/80 tracking-widest uppercase">Advanced Telemetry Interface</p>
          </div>
        </div>
        
        {/* Quick Summary Card */}
        <div className="flex gap-6 bg-slate-900/50 px-6 py-2 rounded-full border border-slate-700/50 shadow-inner">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span className="text-sm text-slate-300">Efficiency: <strong className="text-emerald-400"><AnimatedNumber value={motor.efficiency}/>%</strong></span>
          </div>
          <div className="w-px h-5 bg-slate-700"></div>
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-emerald-400" />
            <span className="text-sm text-slate-300">Emissions: <strong className="text-emerald-400">0g/km</strong></span>
          </div>
        </div>
      </header>

      {/* MAIN GRID LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-auto lg:h-[calc(100vh-140px)]">
        
        {/* 1. SELECTION COMPONENTS PANEL */}
        <div className="lg:col-span-3 flex flex-col gap-5 overflow-y-auto pr-2 pb-4">
          <div className="glass-panel rounded-xl border border-panel-border p-5 shadow-lg animate-slide-up" style={{ animationDelay: '100ms' }}>
            
            {/* Quick Presets */}
            <div className="mb-5 border-b border-slate-700/50 pb-5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Quick Presets
              </label>
              <div className="grid grid-cols-3 gap-2">
                {PRESETS.map(preset => {
                  const isActive = selectedMotorId === preset.motor && selectedBatteryId === preset.battery;
                  return (
                  <button 
                    key={preset.id}
                    onClick={() => { setSelectedMotorId(preset.motor); setSelectedBatteryId(preset.battery); }}
                    className={`flex flex-col items-center justify-center p-2 border rounded-lg transition-colors group ${
                      isActive ? 'bg-slate-800 border-white/20' : 'bg-slate-800/40 border-slate-700/50 hover:bg-slate-800'
                    }`}
                  >
                    <div className={`p-1.5 rounded-md ${preset.bg} ${preset.color} mb-1 group-hover:scale-110 transition-transform ${isActive ? 'shadow-[0_0_10px_currentColor]' : ''}`}>
                       <preset.icon className="w-4 h-4" />
                    </div>
                    <span className="text-[9px] text-center text-slate-300 font-bold leading-tight">{preset.name}</span>
                  </button>
                )})}
              </div>
            </div>
            
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2 uppercase tracking-wide">
              <Cpu className="w-5 h-5 text-electric-blue" />
              Custom Config
            </h2>
            
            {/* Motor Selection */}
            <div className="mb-5 relative group">
              <label className="block text-xs font-bold text-electric-blue uppercase tracking-wider mb-3">
                Motor Technology
              </label>
              <div className="flex flex-col gap-2">
                {Object.keys(MOTORS).map((motorKey) => (
                  <button 
                    key={motorKey}
                    onClick={() => setSelectedMotorId(motorKey)}
                    className={`relative overflow-hidden px-4 py-2.5 text-left rounded-lg text-sm font-medium transition-all duration-300 border ${
                      selectedMotorId === motorKey 
                        ? 'bg-electric-blue/10 border-electric-blue text-electric-blue shadow-[0_0_20px_rgba(14,165,233,0.2)] transform scale-[1.02]' 
                        : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:bg-slate-800 hover:border-electric-blue/30'
                    }`}
                  >
                    <div className="flex justify-between items-center relative z-10">
                      <span>{motorKey}</span>
                      {selectedMotorId === motorKey && <div className="w-2 h-2 rounded-full bg-electric-blue shadow-[0_0_8px_#0ea5e9]"></div>}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Battery Selection */}
            <div>
              <label className="block text-xs font-bold text-orange-400 uppercase tracking-wider mb-3">
                Energy Storage
              </label>
              <div className="flex flex-col gap-2">
                {Object.keys(BATTERIES).map((batteryKey) => (
                  <button 
                    key={batteryKey}
                    onClick={() => setSelectedBatteryId(batteryKey)}
                    className={`relative overflow-hidden px-4 py-2.5 text-left rounded-lg text-sm font-medium transition-all duration-300 border ${
                      selectedBatteryId === batteryKey 
                        ? 'bg-orange-500/10 border-orange-500 text-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.2)] transform scale-[1.02]' 
                        : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:bg-slate-800 hover:border-orange-500/30'
                    }`}
                  >
                    <div className="flex justify-between items-center relative z-10">
                      <span>{batteryKey}</span>
                      {selectedBatteryId === batteryKey && <div className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_#f97316]"></div>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
          
        </div>

        {/* 2. SPECIFICATIONS CARDS PANEL */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          <div className="glass-panel rounded-xl border border-panel-border p-6 shadow-lg h-full flex flex-col relative overflow-hidden">
            {/* Subtle background glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-emerald-500/5 blur-[100px] rounded-full pointer-events-none"></div>

            <div className="flex justify-between items-end border-b border-slate-700/50 pb-4 mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2 uppercase tracking-wide">
                <Activity className="w-6 h-6 text-emerald-400" />
                Performance Metrics
              </h2>
              {rangeDiff !== 0 && (
                <div className={`px-3 py-1 rounded-full text-xs font-bold border ${rangeDiff > 0 ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-rose-500/10 border-rose-500/50 text-rose-400'}`}>
                  {rangeDiff > 0 ? '+' : ''}{rangeDiff}% vs Base Range
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-4 flex-grow">
              
              {/* Range Card */}
              <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-5 flex flex-col justify-between group hover:border-emerald-500/50 hover:shadow-[0_0_20px_rgba(16,185,129,0.1)] transition-all animate-slide-up" style={{ animationDelay: '150ms' }}>
                <div className="flex justify-between items-start mb-2">
                  <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 group-hover:scale-110 transition-transform">
                    <Gauge className="w-5 h-5" />
                  </div>
                  {/* Progress bar visual */}
                  <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
                    <div className="h-full bg-emerald-500 transition-all duration-1000" style={{width: `${(calcRange/800)*100}%`}}></div>
                  </div>
                </div>
                <div>
                  <div className="text-4xl font-light text-white mb-1">
                    <AnimatedNumber value={calcRange} duration={800}/> <span className="text-lg text-slate-400 font-medium">km</span>
                  </div>
                  <div className="text-sm text-slate-400 font-bold uppercase tracking-wider">Estimated Range</div>
                </div>
              </div>

              {/* Charge Time Card */}
              <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-5 flex flex-col justify-between group hover:border-orange-500/50 hover:shadow-[0_0_20px_rgba(249,115,22,0.1)] transition-all animate-slide-up" style={{ animationDelay: '200ms' }}>
                <div className="flex justify-between items-start mb-2">
                  <div className="p-2.5 bg-orange-500/10 rounded-xl text-orange-400 group-hover:scale-110 transition-transform">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
                    <div className="h-full bg-orange-500 transition-all duration-1000" style={{width: `${(chargeTimeHrs/10)*100}%`}}></div>
                  </div>
                </div>
                <div>
                  <div className="text-4xl font-light text-white mb-1">
                    <AnimatedNumber value={chargeTimeHrs} isDecimal duration={800}/> <span className="text-lg text-slate-400 font-medium">h</span>
                  </div>
                  <div className="text-sm text-slate-400 font-bold uppercase tracking-wider">Charge (10-80%)</div>
                </div>
              </div>

              {/* Power Card */}
              <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-5 flex flex-col justify-between group hover:border-electric-blue/50 hover:shadow-[0_0_20px_rgba(14,165,233,0.1)] transition-all animate-slide-up" style={{ animationDelay: '250ms' }}>
                <div className="flex justify-between items-start mb-2">
                  <div className="p-2.5 bg-electric-blue/10 rounded-xl text-electric-blue group-hover:scale-110 transition-transform">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
                    <div className="h-full bg-electric-blue transition-all duration-1000" style={{width: `${(motor.power/200)*100}%`}}></div>
                  </div>
                </div>
                <div>
                  <div className="text-4xl font-light text-white mb-1">
                    <AnimatedNumber value={motor.power} duration={800}/> <span className="text-lg text-slate-400 font-medium">kW</span>
                  </div>
                  <div className="text-sm text-slate-400 font-bold uppercase tracking-wider">Peak Power</div>
                </div>
              </div>

              {/* Torque Card */}
              <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-5 flex flex-col justify-between group hover:border-purple-500/50 hover:shadow-[0_0_20px_rgba(168,85,247,0.1)] transition-all animate-slide-up" style={{ animationDelay: '300ms' }}>
                <div className="flex justify-between items-start mb-2">
                  <div className="p-2.5 bg-purple-500/10 rounded-xl text-purple-400 group-hover:scale-110 transition-transform">
                    <Settings className="w-5 h-5" />
                  </div>
                </div>
                <div>
                  <div className="text-4xl font-light text-white mb-1">
                    <AnimatedNumber value={motor.torque} duration={800}/> <span className="text-lg text-slate-400 font-medium">Nm</span>
                  </div>
                  <div className="text-sm text-slate-400 font-bold uppercase tracking-wider">Max Torque</div>
                </div>
              </div>

              {/* Cost & TCO Card */}
              <div className="col-span-2 bg-slate-900/60 border border-slate-700/50 rounded-xl p-5 flex items-center justify-between group hover:border-rose-500/50 hover:shadow-[0_0_20px_rgba(243,33,101,0.1)] transition-all animate-slide-up" style={{ animationDelay: '350ms' }}>
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-rose-500/10 rounded-lg text-rose-400">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div className="text-sm text-slate-400 font-bold uppercase tracking-wider">5-Year TCO Analysis</div>
                  </div>
                  <div className="text-3xl font-light text-white mb-2 flex items-end gap-2">
                    $<AnimatedNumber value={evTotalOwnership} duration={800}/>
                    <span className="text-xs text-emerald-400 font-bold mb-1.5 flex items-center bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                       Saves ${formatCurrency(fiveYearSavings)} vs Gas
                    </span>
                  </div>
                  <div className="flex gap-4 text-xs font-medium bg-slate-950 p-2 rounded-lg border border-slate-800">
                    <div className="flex items-center gap-1 text-slate-400">Total Purchase: <span className="text-white">${formatCurrency(totalCost)}</span></div>
                    <div className="w-px h-4 bg-slate-700"></div>
                    <div className="flex items-center gap-1 text-slate-400">5yr Energy: <span className="text-white">$2.0k</span></div>
                  </div>
                </div>
                
                {/* Pure CSS Pie Chart */}
                <div className="hidden sm:block mr-6 relative w-24 h-24 rounded-full border border-slate-700/50 shadow-lg transition-all duration-1000"
                     style={{
                       background: `conic-gradient(
                         #0ea5e9 0% ${(motor.cost/totalCost)*100}%, 
                         #f97316 ${(motor.cost/totalCost)*100}% ${((motor.cost+battery.cost)/totalCost)*100}%, 
                         #64748b ${((motor.cost+battery.cost)/totalCost)*100}% 100%
                       )`
                     }}>
                  <div className="absolute inset-[15%] bg-panel-dark rounded-full flex items-center justify-center border border-slate-700/50">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Split</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* 3 & 4. VISUAL WORKFLOWS & DETAILED SPECS */}
        <div className="lg:col-span-3 flex flex-col gap-6 overflow-y-auto pr-2 pb-4">
          <div className="glass-panel rounded-xl border border-panel-border p-5 shadow-lg h-full animate-slide-up" style={{ animationDelay: '300ms' }}>
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2 uppercase tracking-wide border-b border-slate-700/50 pb-2">
              <ShieldCheck className="w-5 h-5 text-purple-400" />
              Technical Data
            </h2>
            
            <div className="space-y-4">
              
              {/* Detailed Specs Panel: Battery */}
              <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/50 relative overflow-hidden group hover:border-orange-500/50 transition-colors">
                 <h3 className="text-[10px] text-orange-400 uppercase font-bold mb-3 flex items-center gap-1"><Battery className="w-3 h-3"/> Cell Thermal Profiling</h3>
                 <div className="grid grid-cols-2 gap-3">
                   <div>
                     <div className="text-xs text-slate-500">Operating Temp</div>
                     <div className="text-sm text-slate-300 font-medium flex items-center gap-1"><Thermometer className="w-3 h-3 text-rose-400"/> {battery.temp}</div>
                   </div>
                   <div>
                     <div className="text-xs text-slate-500">Density (Wh/kg)</div>
                     <div className="text-sm text-slate-300 font-medium">{battery.energyDensity}</div>
                   </div>
                   <div className="col-span-2 mt-1">
                     <div className="text-xs text-slate-500">Safety System</div>
                     <div className="text-xs text-slate-300 bg-slate-950 p-1.5 rounded mt-1 border border-slate-800">{battery.safety}</div>
                   </div>
                 </div>
              </div>

              {/* Detailed Specs Panel: Motor */}
              <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/50 relative overflow-hidden group hover:border-electric-blue/50 transition-colors">
                 <h3 className="text-[10px] text-electric-blue uppercase font-bold mb-3 flex items-center gap-1"><Cpu className="w-3 h-3"/> Motor Mechanics</h3>
                 <div className="grid grid-cols-2 gap-3">
                   <div>
                     <div className="text-xs text-slate-500">Max RPM</div>
                     <div className="text-sm text-slate-300 font-medium">{motor.maxRpm.toLocaleString()}</div>
                   </div>
                   <div>
                     <div className="text-xs text-slate-500">Maintenance</div>
                     <div className="text-sm text-slate-300 font-medium">{motor.maintenance}</div>
                   </div>
                   <div className="col-span-2 mt-1">
                     <div className="text-xs text-slate-500">Working Principle</div>
                     <div className="text-xs text-slate-300 bg-slate-950 p-1.5 rounded mt-1 border border-slate-800">{motor.working}</div>
                   </div>
                 </div>
              </div>

              {/* New Live Power Telemetry Component */}
              <div className="mt-2">
                <LivePowerTelemetry motor={motor} battery={battery} />
              </div>
              
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
