import React, { useRef, useEffect } from 'react';

const MAX_POINTS = 120; // 60 seconds of data at 2 samples/sec

export default function SystemChart({ stats, tabCount }) {
  const canvasRef = useRef(null);
  const dataRef = useRef({
    cpu: [],
    ram: [],
    temp: [],
    timestamps: [],
  });

  useEffect(() => {
    const data = dataRef.current;
    const now = Date.now();

    data.cpu.push(stats.cpuUsage);
    data.ram.push(stats.ramUsage);
    data.temp.push(stats.temperature);
    data.timestamps.push(now);

    if (data.cpu.length > MAX_POINTS) {
      data.cpu.shift();
      data.ram.shift();
      data.temp.shift();
      data.timestamps.shift();
    }

    const canvas = canvasRef.current;
    if (!canvas || data.cpu.length < 2) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear
    ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
    ctx.beginPath(); ctx.roundRect(0, 0, w, h, 6); ctx.fill();

    // Border
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(0, 0, w, h, 6); ctx.stroke();

    // Title
    ctx.fillStyle = '#94a3b8';
    ctx.font = '8px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('SYSTEM METRICS (60s history)', 8, 6);

    const chartTop = 20;
    const chartBottom = h - 20;
    const chartLeft = 35;
    const chartRight = w - 10;
    const chartW = chartRight - chartLeft;
    const chartH = chartBottom - chartTop;

    // Grid lines
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.3)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = chartTop + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(chartLeft, y); ctx.lineTo(chartRight, y); ctx.stroke();
      const val = 100 - (100 / 4) * i;
      ctx.fillStyle = '#64748b';
      ctx.font = '7px monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${val}%`, chartLeft - 4, y);
    }

    // Draw Event Horizon collapse line at 85%
    const crashY = chartTop + chartH * 0.15;
    const pulse = Math.sin(Date.now() / 500) * 0.3 + 0.7;
    ctx.strokeStyle = `rgba(168, 85, 247, ${0.3 + pulse * 0.2})`;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.moveTo(chartLeft, crashY); ctx.lineTo(chartRight, crashY); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.setLineDash([]);
    ctx.fillStyle = `rgba(168, 85, 247, ${0.4 + pulse * 0.3})`;
    ctx.font = '6px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('💀 EVENT HORIZON', chartLeft + 2, crashY - 1);

    // Legend
    const legendY = h - 8;
    ctx.font = '7px monospace';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ef4444'; ctx.fillRect(chartLeft, legendY - 2, 8, 2);
    ctx.fillStyle = '#94a3b8'; ctx.fillText('CPU', chartLeft + 11, legendY);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(chartLeft + 36, legendY - 2, 8, 2);
    ctx.fillStyle = '#94a3b8'; ctx.fillText('RAM', chartLeft + 47, legendY);
    ctx.fillStyle = '#8b5cf6'; ctx.fillRect(chartLeft + 74, legendY - 2, 8, 2);
    ctx.fillStyle = '#94a3b8'; ctx.fillText('TEMP', chartLeft + 85, legendY);

    // Helper to draw a line
    function drawLine(data, color) {
      if (data.length < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < data.length; i++) {
        const x = chartLeft + (i / (MAX_POINTS - 1)) * chartW;
        const y = chartTop + chartH * (1 - Math.min(data[i], 100) / 100);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Draw glow
      ctx.strokeStyle = color + '30';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < data.length; i++) {
        const x = chartLeft + (i / (MAX_POINTS - 1)) * chartW;
        const y = chartTop + chartH * (1 - Math.min(data[i], 100) / 100);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Last value dot
      const lastX = chartLeft + ((data.length - 1) / (MAX_POINTS - 1)) * chartW;
      const lastY = chartTop + chartH * (1 - Math.min(data[data.length - 1], 100) / 100);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(lastX, lastY, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(lastX, lastY, 1.5, 0, Math.PI * 2); ctx.fill();
    }

    drawLine(data.cpu, '#ef4444');
    drawLine(data.ram, '#f59e0b');
    drawLine(data.temp.map(t => Math.min(100, Math.max(0, (t - 35) * 2.5))), '#8b5cf6');
  }, [stats]);

  return (
    <div className="bg-slate-800 rounded-lg p-3 mb-4 border border-slate-700/50">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          <span className="mr-1">📊</span> Live Metrics
        </h2>
        <span className="text-[10px] text-slate-500 font-mono">
          Tabs: {tabCount}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        className="w-full h-[140px] rounded"
      />
    </div>
  );
}