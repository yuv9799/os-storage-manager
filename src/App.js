import React, { useRef, useEffect, useState, useCallback } from 'react';
import { PhysicsEngine } from './physicsEngine';
import { TAB_TYPES, TAB_TYPE_ORDER } from './tabTypes';
import SystemChart from './SystemChart';

let idCounter = 0;
function generateId() {
  return `tab_${Date.now()}_${++idCounter}`;
}

// Random glitch triggers
function useGlitchEffect() {
  const [glitchIdx, setGlitchIdx] = useState(-1);
  const [showTear, setShowTear] = useState(false);

  useEffect(() => {
    const t = setInterval(() => {
      // Randomly trigger visual corruption
      if (Math.random() > 0.6) {
        setGlitchIdx(Math.floor(Math.random() * 1000));
        setTimeout(() => setGlitchIdx(-1), 150 + Math.random() * 200);
      }
      if (Math.random() > 0.7) {
        setShowTear(true);
        setTimeout(() => setShowTear(false), 300 + Math.random() * 400);
      }
    }, 800 + Math.random() * 1200);
    return () => clearInterval(t);
  }, []);

  return { glitchIdx, showTear };
}

function App() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [tabs, setTabs] = useState([]);
  const [selectedTab, setSelectedTab] = useState(null);
  const [tabName, setTabName] = useState('');
  const [tabType, setTabType] = useState('article');
  const [gameOver, setGameOver] = useState(false);
  const [corrupt, setCorrupt] = useState(0); // corruption severity 0-3
  const { glitchIdx, showTear } = useGlitchEffect();
  const [stats, setStats] = useState({
    clutterMass: 0,
    cognitiveLoad: 0,
    tabCount: 0,
    fps: 60,
    cpuUsage: 0,
    ramUsage: 0,
    fanSpeed: 0,
    temperature: 35,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new PhysicsEngine(canvas);
    engineRef.current = engine;

    engine.onSelectionChange = (entry) => {
      setSelectedTab(entry ? entry.tabData : null);
    };

    engine.onTabRemoved = (tabId) => {
      setTabs(prev => prev.filter(t => t.id !== tabId));
    };

    engine.onGameOver = () => {
      setGameOver(true);
    };

    engine.start(canvas);

    const handleResize = () => engine.onResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      engine.destroy();
    };
  }, []);

  const updateStats = useCallback(() => {
    if (!engineRef.current) return;
    setStats(engineRef.current.getSystemStats());
  }, []);

  useEffect(() => {
    const interval = setInterval(updateStats, 200);
    return () => clearInterval(interval);
  }, [updateStats]);

  const handleAddTab = useCallback(() => {
    const name = tabName.trim() || `${TAB_TYPES[tabType.toUpperCase()]?.label || 'Tab'} ${tabs.length + 1}`;
    const type = tabType.toLowerCase();
    const newTab = { id: generateId(), name, type };

    setTabs(prev => [...prev, newTab]);
    if (engineRef.current) engineRef.current.addTab(newTab);
    setTabName('');
  }, [tabName, tabType, tabs.length]);

  const handlePurge = useCallback(() => {
    if (!engineRef.current || !selectedTab) return;
    const body = engineRef.current.getSelectedBody();
    if (body) engineRef.current.removeBody(body);
    setSelectedTab(null);
  }, [selectedTab]);

  const handleRemoveTab = useCallback((tabId) => {
    if (engineRef.current) engineRef.current.removeTabById(tabId);
    setTabs(prev => prev.filter(t => t.id !== tabId));
  }, []);

  const handleRestart = useCallback(() => {
    if (engineRef.current) engineRef.current.reset();
    setTabs([]);
    setSelectedTab(null);
    setGameOver(false);
    setStats({ clutterMass: 0, cognitiveLoad: 0, tabCount: 0, fps: 60, cpuUsage: 0, ramUsage: 0, fanSpeed: 0, temperature: 35 });
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') handleAddTab();
  }, [handleAddTab]);

  // Helper to get status color/text based on value
  const getStatusInfo = (value, thresholds) => {
    if (value < thresholds.low) return { color: 'text-green-400', bg: 'bg-green-500', label: 'Healthy' };
    if (value < thresholds.med) return { color: 'text-amber-400', bg: 'bg-amber-500', label: 'Warning' };
    return { color: 'text-red-400', bg: 'bg-red-500', label: 'Critical' };
  };

  const cpuStatus = getStatusInfo(stats.cpuUsage, { low: 30, med: 60 });
  const ramStatus = getStatusInfo(stats.ramUsage, { low: 30, med: 60 });
  const tempStatus = getStatusInfo(stats.temperature, { low: 60, med: 80 });
  const loadStatus = getStatusInfo(stats.cognitiveLoad, { low: 30, med: 60 });

  // Corruption level based on cognitive load
  const corruptLevel = stats.cognitiveLoad > 80 ? 3 : stats.cognitiveLoad > 50 ? 2 : stats.cognitiveLoad > 20 ? 1 : 0;

  return (
    <div className="h-screen w-screen flex bg-slate-900 text-slate-100 overflow-hidden">
      {/* Global overlay effects - confusing noise and tear line */}
      <div className="static-noise" />
      {showTear && <div className="tear-line" />}

      {/* Left Panel - Dashboard with corruption */}
      <div className={`w-[35%] min-w-[320px] bg-slate-800/50 border-r flex flex-col p-6 overflow-y-auto ${
        corruptLevel >= 2 ? 'corrupted-border' : 'border-slate-700/50'
      } ${glitchIdx % 2 === 0 ? 'glitched' : ''}`}>

        {/* Random jitter bar */}
        {corruptLevel >= 1 && (
          <div className="absolute top-0 left-0 right-0 h-1" style={{
            background: `linear-gradient(90deg, transparent ${glitchIdx % 100}%, ${['#ef4444','#a855f7','#22c55e','#f59e0b'][glitchIdx % 4]} 50%, transparent)`,
            opacity: 0.3 + Math.sin(Date.now() / 200) * 0.2,
          }} />
        )}

        {/* Title - gets progressively messy */}
        <div className="mb-6 relative">
          <h1 className={`text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-red-500 ${
            corruptLevel >= 2 ? 'flicker' : ''
          } ${corruptLevel >= 3 ? 'rgb-glitch' : ''}`}>
            {corruptLevel >= 2 ? 'TÄBP-PØCÅLYPSË' : 'Tab-Pocalypse'}
          </h1>
          <p className={`text-slate-400 text-xs mt-1 ${corruptLevel >= 1 ? 'glitched' : ''}`}>
            {corruptLevel === 0 ? 'The Visual Memory Leak Game' :
             corruptLevel === 1 ? 'Thë Visuäl Mémory Léak Gäme' :
             corruptLevel === 2 ? 'Ţhé Vîsûäl Mémørÿ Łéâk Gämé' :
             '⸮ǝɯɐפ ʞɐǝ˥ ʎɹoɯǝW ןɐnᴉsᴉʌ ǝɥ⊥'}
          </p>

          {/* Corrupted banner */}
          {corruptLevel >= 2 && (
            <div className="mt-2 text-xs text-red-400 bg-red-500/10 border border-purple-500/30 rounded px-2 py-1 flicker">
              ⚡ Sÿśtém Ĉörrùptïøn: Lévël {corruptLevel} ⚡
            </div>
          )}

          {stats.fps < 30 && (
            <div className="mt-2 text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded px-2 py-1 animate-pulse">
              ⚠ Low FPS — Your browser is struggling!
            </div>
          )}
        </div>

        {/* Add Tab Form - shows different scrambled text */}
        <div className={`bg-slate-800 rounded-lg p-4 mb-4 border ${
          glitchIdx % 3 === 0 ? 'border-purple-500/50' : 'border-slate-700/50'
        } ${corruptLevel >= 2 && glitchIdx % 2 === 0 ? 'flicker' : ''}`}>
          <h2 className={`text-xs font-semibold text-slate-300 mb-3 uppercase tracking-wider ${corruptLevel >= 3 ? 'rgb-glitch' : ''}`}>
            {corruptLevel >= 2 ? 'Ädd à Ŧäþ' : 'Add a Tab'}
          </h2>
          <div className="space-y-3">
            <input
              type="text"
              value={tabName}
              onChange={(e) => setTabName(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={glitchIdx % 5 === 0 ? 'Ŧäþ näme (öptïönäl)' : 'Tab name (optional)'}
              className="w-full bg-slate-900 text-slate-100 border border-slate-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30 placeholder-slate-500"
            />
            <select
              value={tabType}
              onChange={(e) => setTabType(e.target.value)}
              className={`w-full bg-slate-900 text-slate-100 border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 ${
                glitchIdx % 4 === 0 ? 'border-purple-500' : 'border-slate-600'
              } focus:border-amber-500 focus:ring-amber-500/30`}
            >
              {TAB_TYPE_ORDER.map(typeId => {
                const type = TAB_TYPES[typeId.toUpperCase()];
                return (
                  <option key={typeId} value={typeId}>
                    {type.icon} {type.label} ({type.mass}MB)
                  </option>
                );
              })}
            </select>
            <button
              onClick={handleAddTab}
              disabled={stats.cognitiveLoad >= 100}
              className={`w-full py-2 px-4 rounded-md text-sm font-semibold transition-all duration-200 ${
                stats.cognitiveLoad >= 100
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-900 hover:from-amber-400 hover:to-orange-400'
              } ${corruptLevel >= 3 ? 'flicker' : ''}`}
            >
              {stats.cognitiveLoad >= 100 ? '⚠ MËMÖRY FÜLL' : corruptLevel >= 2 ? 'Öpén Ŧäþ' : 'Open Tab'}
            </button>
          </div>
        </div>

        {/* Computer Impact Dashboard */}
        <div className={`bg-slate-800 rounded-lg p-4 mb-4 border ${corruptLevel >= 2 ? 'corrupted-border' : 'border-slate-700/50'}`}>
          <h2 className={`text-xs font-semibold text-slate-300 mb-3 uppercase tracking-wider ${corruptLevel >= 2 ? 'rgb-glitch' : ''}`}>
            <span className="mr-1">🖥</span> {corruptLevel >= 3 ? 'Sÿśtém Ímpäçt' : 'System Impact'}
          </h2>

          {/* CPU Usage */}
          <div className="mb-3">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-slate-400">{corruptLevel >= 2 ? 'ČPÜ Ũsägë' : 'CPU Usage'}</span>
              <span className={`text-xs font-mono font-bold ${cpuStatus.color}`}>{stats.cpuUsage}%</span>
            </div>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-300 ${cpuStatus.bg}`}
                   style={{ width: `${stats.cpuUsage}%` }} />
            </div>
          </div>

          {/* RAM Usage */}
          <div className="mb-3">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-slate-400">{corruptLevel >= 2 ? 'ŘÄM Ũsägë' : 'RAM Usage'}</span>
              <span className={`text-xs font-mono font-bold ${ramStatus.color}`}>{stats.ramUsage}%</span>
            </div>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-300 ${ramStatus.bg}`}
                   style={{ width: `${stats.ramUsage}%` }} />
            </div>
          </div>

          {/* Temperature */}
          <div className="mb-3">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-slate-400">
                <span className="mr-1">🌡</span> {corruptLevel >= 2 ? 'Ŧëmpërätürë' : 'Temperature'}
              </span>
              <span className={`text-xs font-mono font-bold ${tempStatus.color}`}>{stats.temperature}°C</span>
            </div>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-300 ${tempStatus.bg}`}
                   style={{ width: `${Math.min(100, (stats.temperature - 35) * 2.5)}%` }} />
            </div>
            {stats.temperature > 80 && (
              <div className="mt-1 text-[10px] text-red-400 animate-pulse">⚠ Overheating! Fan speed: {stats.fanSpeed}%</div>
            )}
          </div>

          {/* Cognitive Load */}
          <div className="mb-2">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-slate-400">🧠 {corruptLevel >= 2 ? 'Čögníŧïvé Łöäd' : 'Cognitive Load'}</span>
              <span className={`text-xs font-mono font-bold ${loadStatus.color}`}>{stats.cognitiveLoad}%</span>
            </div>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-300 ${loadStatus.bg}`}
                   style={{ width: `${stats.cognitiveLoad}%` }} />
            </div>
          </div>

          {/* Status summary */}
          <div className="mt-3 pt-3 border-t border-slate-700/50">
            <div className="flex items-start gap-2">
              <span className="text-sm">{stats.cognitiveLoad > 80 ? '🔴' : stats.cognitiveLoad > 50 ? '🟡' : '🟢'}</span>
              <div>
                <p className="text-xs text-slate-400">
                  {corruptLevel >= 3
                    ? '⸮lɐuᴉbɐʇuǝɥos ʇnoɥʇᴉʍ ɹǝɥʇoɹq ǝɥʇ ǝsoןɔ ǝsnoɥʇ ǝɹoɟǝq sbɐʇ ǝɯos ǝsolƆ ¡pǝpɐoןɹǝʌo ʎןןɐɔᴉʇᴉɹɔ sᴉ ɯǝʇsʎS'
                    : stats.cognitiveLoad > 80
                    ? 'System is critically overloaded! Close some tabs before the browser crashes.'
                    : stats.cognitiveLoad > 50
                    ? 'System is under significant strain. Consider closing unused tabs.'
                    : 'System is running smoothly. But tabs are still consuming memory!'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Live Metrics Chart */}
        <SystemChart stats={stats} tabCount={tabs.length} />

        {/* Laptop Lifespan Killers */}
        <div className="bg-slate-800 rounded-lg p-4 mb-4 border border-red-500/20">
          <h2 className="text-xs font-semibold text-slate-300 mb-3 uppercase tracking-wider">
            <span className="mr-1">☠</span> Laptop Lifespan Killers
          </h2>
          <div className="space-y-2 text-xs">
            {[
              {icon: '🔌', name: 'Plugged at 100% constantly', stars: '⭐⭐⭐⭐☆', desc: 'Battery stays under high voltage, accelerating wear (unless charge limiting is enabled).'},
              {icon: '🔋', name: 'Letting battery reach 0%', stars: '⭐⭐⭐⭐⭐', desc: 'Deep discharge stresses lithium-ion cells and reduces cycle life.'},
              {icon: '🌡', name: 'Constant overheating (85-100°C)', stars: '⭐⭐⭐⭐⭐', desc: 'Heat degrades CPU, GPU, VRMs, SSD, motherboard, and battery.'},
              {icon: '🔇', name: 'Blocking air vents', stars: '⭐⭐⭐⭐⭐', desc: 'Restricts airflow, causing thermal throttling and long-term heat damage.'},
              {icon: '💨', name: 'Never cleaning cooling system', stars: '⭐⭐⭐⭐☆', desc: 'Dust reduces cooling efficiency, increasing operating temperatures.'},
              {icon: '⚡', name: 'Low-quality chargers', stars: '⭐⭐⭐⭐⭐', desc: 'Unstable power delivery can damage charging circuits and battery.'},
              {icon: '🔴', name: 'Frequent hard shutdowns', stars: '⭐⭐⭐☆☆', desc: 'Can corrupt the OS and stress storage devices.'},
              {icon: '💾', name: 'Improper BIOS/firmware updates', stars: '⭐⭐⭐⭐⭐', desc: 'Power loss during an update can brick the motherboard.'},
              {icon: '💿', name: 'SSD nearly full (95-100%)', stars: '⭐⭐⭐☆☆', desc: 'Reduces performance and increases write amplification.'},
              {icon: '📥', name: 'Excessive write operations', stars: '⭐⭐⭐☆☆', desc: 'Heavy downloading reduces SSD endurance over time.'},
              {icon: '⚡', name: 'No surge protection', stars: '⭐⭐⭐⭐☆', desc: 'Power fluctuations can damage charger, battery, or motherboard.'},
              {icon: '🚨', name: 'Ignoring overheating warnings', stars: '⭐⭐⭐⭐⭐', desc: 'Sustained thermal stress shortens lifespan of every internal component.'},
            ].map((item, i) => (
              <div key={i} className={`flex items-start gap-2 p-2 rounded border ${
                parseInt(item.stars) >= 4 ? 'bg-red-500/5 border-red-500/10' : 'bg-amber-500/5 border-amber-500/10'
              } ${corruptLevel >= 3 && i === glitchIdx % 12 ? 'flicker' : ''}`}>
                <span className="text-base flex-shrink-0">{item.icon}</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className={`text-slate-200 font-medium ${corruptLevel >= 3 && i === glitchIdx % 12 ? 'rgb-glitch' : ''}`}>
                      {corruptLevel >= 3 && i === glitchIdx % 12
                        ? item.name.split('').reverse().join('') + ' ⸮'
                        : item.name
                      }
                    </span>
                    <span className={`font-mono text-[10px] ${
                      parseInt(item.stars) >= 4 ? 'text-red-400' : 'text-amber-400'
                    }`}>{item.stars}</span>
                  </div>
                  <p className="text-slate-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* How Tabs Impact Your Computer */}
        {stats.tabCount > 0 && (
          <div className="bg-slate-800 rounded-lg p-4 mb-4 border border-slate-700/50">
            <h2 className="text-xs font-semibold text-slate-300 mb-3 uppercase tracking-wider">
              <span className="mr-1">💡</span> Why This Matters
            </h2>
            <div className="space-y-2 text-xs text-slate-400">
              <p>
                <span className="text-amber-400">Each open tab</span> allocates RAM for JavaScript heap, DOM tree,
                rendered pixels, and background processes.
              </p>
              <p>
                Your session has <span className="text-cyan-400 font-bold">{stats.tabCount} tabs</span> consuming{' '}
                <span className="text-amber-400 font-bold">{stats.clutterMass.toFixed(1)}MB</span> of estimated memory.
              </p>
              <p>
                Physical RAM in your slot: <span className="text-purple-400">32GB</span> · {' '}
                Estimated used by tabs: <span className="text-red-400">{Math.min(100, Math.round(stats.clutterMass / 80 * 100))}%</span>
              </p>
              {stats.tabCount > 5 && (
                <p className="text-red-400/80">
                  ⚠ Background tabs still consume CPU cycles — re-running timers, animation frames,
                  and network requests even when hidden.
                </p>
              )}
              {stats.tabCount > 15 && (
                <p className="text-red-400 animate-pulse">
                  🚨 This matches real browser crash scenarios. Chrome/Firefox typically crash
                  at 50-100 heavy tabs depending on available RAM.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Purge Button */}
        {selectedTab && !gameOver && (
          <div className={`bg-slate-800 rounded-lg p-4 mb-4 border border-red-500/30 ${
            corruptLevel >= 2 ? 'flicker' : 'animate-flash'
          }`}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">{TAB_TYPES[selectedTab.type.toUpperCase()]?.icon || '📄'}</span>
              <div>
                <p className="text-sm text-slate-300">Selected: <span className="text-amber-400 font-semibold">{selectedTab.name}</span></p>
                <p className="text-xs text-slate-500">{TAB_TYPES[selectedTab.type.toUpperCase()]?.label || selectedTab.type}</p>
              </div>
            </div>
            <button
              onClick={handlePurge}
              className={`w-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold py-3 px-4 rounded-md text-sm hover:from-red-500 hover:to-rose-500 transition-all duration-200 shadow-lg shadow-red-600/30 animate-pulse ${
                corruptLevel >= 3 ? 'rgb-glitch' : ''
              }`}
            >
              🗑 {corruptLevel >= 2 ? 'I ÄM ŃÉVËR GÖÏŃG ŦÖ RÉÄÐ ŦHÏŠ' : 'I AM NEVER GOING TO READ THIS'}
            </button>
          </div>
        )}

        {/* Currently Open Tabs */}
        <div className="bg-slate-800 rounded-lg p-4 flex-1 border border-slate-700/50">
          <h2 className="text-xs font-semibold text-slate-300 mb-3 uppercase tracking-wider">
            {corruptLevel >= 2 ? 'Čürréñŧlÿ Öpén Ŧäþš' : 'Currently Open Tabs'}
            <span className="ml-2 text-xs text-slate-500">({tabs.length})</span>
          </h2>
          <div className="space-y-1 max-h-[250px] overflow-y-auto">
            {tabs.length === 0 && (
              <p className="text-slate-500 text-xs italic">No tabs open. Start adding some!</p>
            )}
            {tabs.map((tab, idx) => {
              const type = TAB_TYPES[tab.type.toUpperCase()] || TAB_TYPES.ARTICLE;
              const isCorrupted = corruptLevel >= 3 && idx === glitchIdx % Math.max(tabs.length, 1);
              return (
                <div
                  key={tab.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-md text-xs group transition-colors ${
                    selectedTab?.id === tab.id
                      ? 'bg-slate-700 border border-amber-500/30'
                      : 'bg-slate-900/50 hover:bg-slate-700/50'
                  } ${isCorrupted ? 'flicker' : ''}`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className={`text-base flex-shrink-0 ${isCorrupted ? 'rgb-glitch' : ''}`}>
                      {isCorrupted ? ['📄','🎬','📚','📱'][idx % 4] : type.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className={`truncate block text-slate-300 ${isCorrupted ? 'glitched' : ''}`}>
                        {isCorrupted ? tab.name.split('').reverse().join('') : tab.name}
                      </span>
                      <span className="text-[10px] text-slate-500">{type.mass}MB · {type.label}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveTab(tab.id)}
                    className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0 ml-2"
                    title="Close tab"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Panel - Canvas */}
      <div className="flex-1 relative bg-slate-900">
        <canvas
          ref={canvasRef}
          className="w-full h-full cursor-pointer"
        />

        {/* Top bar - memory pressure indicator */}
        <div className="absolute top-0 left-0 right-0 p-3 pointer-events-none">
          <div className="flex items-center gap-2">
            <div className="flex-1 h-2 bg-slate-800/80 rounded-full overflow-hidden backdrop-blur-sm">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  stats.cognitiveLoad > 80 ? 'bg-red-500 shadow-lg shadow-red-500/50' :
                  stats.cognitiveLoad > 50 ? 'bg-amber-500' : 'bg-green-500'
                }`}
                style={{ width: `${stats.cognitiveLoad}%` }}
              />
            </div>
            <span className={`text-[10px] font-mono bg-slate-800/80 px-2 py-1 rounded backdrop-blur-sm ${
              stats.cognitiveLoad > 80 ? 'text-red-400' :
              stats.cognitiveLoad > 50 ? 'text-amber-400' : 'text-green-400'
            }`}>
              MEM: {stats.ramUsage}%
            </span>
            <span className={`text-[10px] font-mono bg-slate-800/80 px-2 py-1 rounded backdrop-blur-sm ${
              stats.fps < 30 ? 'text-red-400' : 'text-slate-400'
            }`}>
              FPS: {stats.fps}
            </span>
          </div>
        </div>

        {/* Tab info tooltip on hover */}
        <div className="absolute bottom-8 left-3 pointer-events-none">
          <div className={`bg-slate-800/90 backdrop-blur-sm px-3 py-2 rounded border ${
            glitchIdx % 6 === 0 ? 'border-purple-500/50 flicker' : 'border-slate-700/50'
          }`}>
            <p className="text-[10px] text-slate-400">
              <span className="text-slate-300">Click</span> a tab to select it · {' '}
              <span className="text-slate-300">Click purge</span> to destroy it
            </p>
          </div>
        </div>

        {/* Game Over Overlay — Event Horizon Singularity Collapse */}
        {gameOver && (
          <div className="absolute inset-0 z-50 flex items-center justify-center">
            <div className="glitch-overlay" />
            <div className="relative z-10 text-center px-8">
              <div className="animate-glitch">
                <h2 className="text-6xl font-black text-red-500 mb-2" style={{ textShadow: '4px 4px 0 #a855f7, -4px -4px 0 #ef4444' }}>
                  EVENTS COLLAPSED
                </h2>
                <p className="text-xl bg-gradient-to-r from-purple-400 to-red-500 bg-clip-text text-transparent mb-1 font-bold">
                  ☠ SINGULARITY REACHED ☠
                </p>
                <p className="text-slate-400 text-sm mb-2">The Event Horizon swallowed all open tabs into the void.</p>
              </div>
              <div className="bg-slate-900/80 border border-purple-500/30 rounded-lg p-4 mb-6 text-xs text-left text-slate-400 max-w-sm mx-auto">
                <p className="text-purple-300 mb-1 font-semibold">☠ Singularity Collapse Report:</p>
                <p className="mb-1">• {stats.clutterMass.toFixed(0)}MB of tab mass exceeded the Event Horizon density limit</p>
                <p className="mb-1">• CPU hit {stats.cpuUsage}% — threads torn apart by gravitational shear</p>
                <p className="mb-1">• Temperature reached {stats.temperature}°C — thermal death of the active session</p>
                <p className="mb-1">• All {stats.tabCount} tabs crushed into a single point of infinite density</p>
                <p>• The OS firewall ejected the singularity to protect your hardware from the spacetime rupture</p>
              </div>
              <button
                onClick={handleRestart}
                className="bg-gradient-to-r from-purple-600 to-red-600 text-white font-bold py-3 px-8 rounded-xl text-lg hover:from-purple-500 hover:to-red-500 transition-all duration-200 shadow-lg shadow-purple-600/30 animate-pulse"
              >
                🔄 Spacetime Restart
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;