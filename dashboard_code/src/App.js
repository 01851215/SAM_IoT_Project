import React, { useState, useEffect } from 'react';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Thermometer, Droplets, Sun, Volume2, Download, Wifi, WifiOff, AlertTriangle, CheckCircle, Brain } from 'lucide-react';

const MQTT_BROKER_URL = 'ws://localhost:9001'; 
const MQTT_TOPIC = 'sam/sensors/data';

const TrafficLight = ({ status }) => {
  const getOpacity = (color) => (status === color ? 'opacity-100 ring-4 ring-white/30 scale-110' : 'opacity-30 blur-[1px]');
  return (
    <div className="flex flex-col items-center justify-between bg-slate-800 p-4 rounded-full border border-slate-700 h-48 w-16 shadow-lg shadow-black/50">
      <div className={`w-10 h-10 rounded-full bg-red-500 transition-all duration-300 shadow-[0_0_20px_rgba(239,68,68,0.6)] ${getOpacity('RED')}`} />
      <div className={`w-10 h-10 rounded-full bg-amber-400 transition-all duration-300 shadow-[0_0_20px_rgba(251,191,36,0.6)] ${getOpacity('AMBER')}`} />
      <div className={`w-10 h-10 rounded-full bg-emerald-500 transition-all duration-300 shadow-[0_0_20px_rgba(16,185,129,0.6)] ${getOpacity('GREEN')}`} />
    </div>
  );
};

const SensorCard = ({ title, value, unit, icon: Icon, color, trend }) => (
  <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start mb-2">
      <span className="text-slate-400 text-sm font-medium">{title}</span>
      <Icon className={`w-5 h-5 ${color}`} />
    </div>
    <div className="flex items-baseline gap-1">
      <span className="text-2xl font-bold text-white">{value}</span>
      <span className="text-slate-500 text-sm">{unit}</span>
    </div>
    <div className="mt-2 text-xs flex items-center gap-1 text-slate-400">Range: {trend}</div>
  </div>
);

const FocusGauge = ({ score, status }) => {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  let colorClass = status === 'AMBER' ? 'text-amber-400' : (status === 'RED' ? 'text-red-500' : 'text-emerald-500');

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg className="transform -rotate-90 w-40 h-40">
        <circle cx="80" cy="80" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" className="text-slate-700"/>
        <circle cx="80" cy="80" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" 
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" 
          className={`${colorClass} transition-all duration-1000 ease-out`}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-4xl font-bold text-white">{score}</span>
        <span className="text-xs text-slate-400 uppercase tracking-wider">Score</span>
      </div>
    </div>
  );
};

export default function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [dataLog, setDataLog] = useState([]);
  const [currentReadings, setCurrentReadings] = useState({ noise: 0, light: 0, temp: 0, humidity: 0, score: 0, status: 'RED', reasons: ['Waiting...'] });

  useEffect(() => {
    if (!window.mqtt) return;
    const client = window.mqtt.connect(MQTT_BROKER_URL, { clientId: 'sam_sub_' + Math.random().toString(16).substr(2, 8) });
    client.on('connect', () => { setIsConnected(true); client.subscribe(MQTT_TOPIC); });
    client.on('message', (topic, message) => {
      try {
        const payload = JSON.parse(message.toString());
        const newData = {
          time: new Date().toLocaleTimeString(),
          noise: parseFloat(payload.noise).toFixed(1),
          light: Math.round(payload.light),
          temp: parseFloat(payload.temp).toFixed(1),
          humidity: Math.round(payload.humidity),
          score: payload.score,
          status: payload.status,
          reasons: payload.score < 100 ? ["Conditions Suboptimal"] : ["Optimal"]
        };
        setCurrentReadings(newData);
        setDataLog(prev => { const n = [...prev, newData]; if(n.length>30) n.shift(); return n; });
      } catch (e) {}
    });
    return () => client.end();
  }, []);

  const handleDownloadCSV = () => {
    if (dataLog.length === 0) return;
    const headers = "Time,Noise,Light,Temp,Hum,Score\n";
    const rows = dataLog.map(d => `${d.time},${d.noise},${d.light},${d.temp},${d.humidity},${d.score}`).join("\n");
    const a = document.createElement('a'); a.href = window.URL.createObjectURL(new Blob([headers+rows],{type:'text/csv'}));
    a.download = `SAM_Data.csv`; a.click();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-4 md:p-8">
      <header className="flex justify-between items-center mb-8 border-b border-slate-800 pb-6">
        <div className="flex items-center gap-3"><div className="bg-emerald-500 p-2 rounded-lg"><Brain className="w-8 h-8 text-white" /></div><h1 className="text-2xl font-bold">SAM Dashboard</h1></div>
        <div className={`px-3 py-1.5 rounded-full text-sm border ${isConnected ? 'text-emerald-400 border-emerald-500/20' : 'text-red-400 border-red-500/20'}`}>{isConnected ? 'Connected' : 'Connecting...'}</div>
      </header>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 flex flex-col gap-6"><div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-xl"><FocusGauge score={currentReadings.score} status={currentReadings.status} /><TrafficLight status={currentReadings.status} /></div></div>
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4"><SensorCard title="Noise" value={currentReadings.noise} unit="dB" icon={Volume2} color="text-pink-400" trend="<50" /><SensorCard title="Light" value={currentReadings.light} unit="lx" icon={Sun} color="text-yellow-400" trend="Opt" /><SensorCard title="Temp" value={currentReadings.temp} unit="C" icon={Thermometer} color="text-orange-400" trend="22" /><SensorCard title="Hum" value={currentReadings.humidity} unit="%" icon={Droplets} color="text-blue-400" trend="50" /></div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex-grow min-h-[400px]"><div className="flex justify-between mb-4"><h3>Live Data</h3><button onClick={handleDownloadCSV} className="text-xs bg-slate-800 px-3 py-1 rounded">Export CSV</button></div><div className="flex-grow w-full h-full"><ResponsiveContainer width="100%" height="100%"><AreaChart data={dataLog}><CartesianGrid strokeDasharray="3 3" stroke="#334155" /><XAxis dataKey="time" stroke="#94a3b8"/><YAxis stroke="#94a3b8" domain={[0,100]}/><Tooltip contentStyle={{backgroundColor:'#1e293b'}}/><Area type="monotone" dataKey="score" stroke="#10b981" fill="#10b981" fillOpacity={0.3}/><Area type="monotone" dataKey="noise" stroke="#ec4899" fillOpacity={0}/></AreaChart></ResponsiveContainer></div></div>
        </div>
      </div>
    </div>
  );
}
